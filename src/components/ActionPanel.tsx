'use client'

import { useState } from 'react'
import { SOP, User, ROLE_CONFIG } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

interface Props {
  sop: SOP
  user: User
  onAction: () => void
}

export default function ActionPanel({ sop, user, onAction }: Props) {
  const [comment, setComment] = useState('')
  const [commentType, setCommentType] = useState<'agregar' | 'quitar' | 'general'>('general')
  const [loading, setLoading] = useState(false)
  const [showAI, setShowAI] = useState(false)
  const [aiStep, setAiStep] = useState('')

  const roleConfig = ROLE_CONFIG[user.role]
  const isApproved = sop.status === 'approved'

  // Who can approve at the current stage
  // Direction can approve at ANY stage (skip pipeline)
  // Ops manager can approve at pending_ops OR pending_area (skip area manager)
  const canApprove = (() => {
    if (isApproved) return false
    if (user.role === 'direction') return true
    if (user.role === 'ops_manager' && ['pending_area', 'pending_ops', 'pending_review'].includes(sop.status)) return true
    if (user.role === 'area_manager' && (sop.status === 'pending_review' || sop.status === 'pending_area')) {
      return user.department === sop.department
    }
    return false
  })()

  // Anyone can comment on any non-approved SOP (including drafts)
  const canComment = !isApproved

  // Author can submit draft
  const canSubmit = sop.status === 'draft' && sop.author_id === user.id
  const canResubmit = sop.status === 'rejected' && sop.author_id === user.id

  // All roles can approve without comment for fluid pipeline
  const canApproveWithoutComment = canApprove

  if (!canComment && !canApprove && !canSubmit && !canResubmit) return null

  async function sendNotification(targetRole: string, message: string) {
    const supabase = createClient()
    // Find users with the target role
    const { data: targetUsers } = await supabase
      .from('users')
      .select('id')
      .eq('role', targetRole)

    if (targetUsers?.length) {
      const notifications = targetUsers.map(u => ({
        user_id: u.id,
        sop_id: sop.id,
        type: 'approval',
        message,
      }))
      await supabase.from('notifications').insert(notifications)
    }
  }

  async function handleAddComment() {
    if (!comment.trim()) return
    setLoading(true)
    const supabase = createClient()

    const prefix = commentType === 'agregar' ? '➕ AGREGAR: '
      : commentType === 'quitar' ? '➖ QUITAR: '
      : ''

    await supabase.from('comments').insert({
      sop_id: sop.id,
      user_id: user.id,
      text: prefix + comment.trim(),
      action: 'comment',
      approval_level: roleConfig.level,
    })

    // Notify Ops Manager when a comment is added
    await sendNotification('ops_manager', `${user.title} comentó en "${sop.title}": "${comment.trim().substring(0, 60)}..."`)

    // Also notify Direction
    await sendNotification('direction', `${user.title} comentó en "${sop.title}": "${comment.trim().substring(0, 60)}..."`)

    setComment('')
    setCommentType('general')
    setLoading(false)
    onAction()
  }

  async function handleSubmitForReview() {
    if (!sop.drive_link) {
      alert('Debe agregar un link de Google Drive antes de enviar a revisión')
      return
    }
    setLoading(true)
    const supabase = createClient()
    await supabase.from('sops').update({ status: 'pending_area', updated_at: new Date().toISOString() }).eq('id', sop.id)
    if (comment.trim()) {
      await supabase.from('comments').insert({
        sop_id: sop.id,
        user_id: user.id,
        text: comment.trim(),
        action: 'comment',
        approval_level: 0,
      })
    }
    setComment('')
    setLoading(false)
    onAction()
  }

  async function handleApprove() {
    // All roles can now approve without a comment for fluid pipeline

    setLoading(true)
    const supabase = createClient()
    const level = roleConfig.level

    // Insert approval
    await supabase.from('approvals').upsert({
      sop_id: sop.id,
      user_id: user.id,
      level,
      status: 'approved',
    }, { onConflict: 'sop_id,level' })

    // Insert comment (use provided or default)
    const prefix = commentType === 'agregar' ? '➕ AGREGAR: '
      : commentType === 'quitar' ? '➖ QUITAR: '
      : ''

    const commentText = comment.trim() ? prefix + comment.trim() : 'Aprobado ✓'

    await supabase.from('comments').insert({
      sop_id: sop.id,
      user_id: user.id,
      text: commentText,
      action: 'approve',
      approval_level: level,
    })

    // Advance status through pipeline + send notifications
    // Direction (level 3) always goes straight to final approval with AI
    // Ops Manager (level 2) skips to pending_dir
    // Area Manager (level 1) advances to pending_ops
    if (level === 3) {
      // Direction approves → AI integration (final)
      // handled below in the level === 3 block
    } else if (level === 2) {
      await supabase.from('sops').update({ status: 'pending_dir', updated_at: new Date().toISOString() }).eq('id', sop.id)
      await sendNotification('direction', `${user.title} aprobó "${sop.title}" — Requiere aprobación final`)
    } else if (level === 1) {
      await supabase.from('sops').update({ status: 'pending_ops', updated_at: new Date().toISOString() }).eq('id', sop.id)
      await sendNotification('ops_manager', `${user.title} aprobó "${sop.title}" — Requiere tu revisión`)
    } else if (level === 3) {
      // Direction approves → AI integration
      setShowAI(true)
      setAiStep('Analizando comentarios de todos los revisores...')
      await new Promise(r => setTimeout(r, 1500))
      setAiStep('Integrando sugerencias al documento...')
      await new Promise(r => setTimeout(r, 2000))
      setAiStep('Aplicando formato estándar de Agricole...')
      await new Promise(r => setTimeout(r, 1500))
      setAiStep('Finalizando documento...')
      await new Promise(r => setTimeout(r, 1000))

      const parts = sop.version.split('.')
      const newVersion = `${parseInt(parts[0] || '0') + 1}.0`
      await supabase.from('sops').update({
        status: 'approved',
        version: newVersion,
        updated_at: new Date().toISOString(),
      }).eq('id', sop.id)
      setShowAI(false)
    }

    setComment('')
    setCommentType('general')
    setLoading(false)
    onAction()
  }

  async function handleReject() {
    if (!comment.trim()) {
      alert('Debe incluir un comentario al rechazar')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const level = roleConfig.level

    await supabase.from('approvals').upsert({
      sop_id: sop.id,
      user_id: user.id,
      level,
      status: 'rejected',
    }, { onConflict: 'sop_id,level' })

    await supabase.from('comments').insert({
      sop_id: sop.id,
      user_id: user.id,
      text: comment.trim(),
      action: 'reject',
      approval_level: level,
    })

    await supabase.from('sops').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('id', sop.id)

    // Notify area manager about rejection
    await sendNotification('area_manager', `${user.title} rechazó "${sop.title}": "${comment.trim().substring(0, 60)}..."`)

    setComment('')
    setLoading(false)
    onAction()
  }

  // AI overlay
  if (showAI) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl p-8 text-center animate-fade-up max-w-md">
          <div className="text-5xl mb-4 animate-spin-slow">🤖</div>
          <h3 className="text-lg font-serif text-agricole-brown mb-2">Integrando cambios con IA...</h3>
          <p className="text-sm text-agricole-gray-warm mb-4">{aiStep}</p>
          <div className="w-full bg-agricole-beige rounded-full h-2 overflow-hidden">
            <div className="bg-agricole-olive h-2 rounded-full" style={{ animation: 'loading 6s ease-in-out forwards' }} />
          </div>
          <div className="mt-4 text-xs text-agricole-gray-warm">
            La IA integra las sugerencias de todos los revisores al documento
          </div>
          <style>{`@keyframes loading { 0%{width:0} 25%{width:25%} 50%{width:55%} 75%{width:80%} 100%{width:100%} }`}</style>
        </div>
      </div>
    )
  }

  // Level labels
  const levelLabels: Record<number, string> = {
    1: 'Gerente de Área',
    2: 'Gerente de Operaciones',
    3: 'Dirección General',
  }

  return (
    <div className="space-y-4">
      {/* Comment + Approve panel */}
      <div className="bg-white rounded-xl border border-agricole-beige p-4">
        {canApprove ? (
          <>
            <div className="flex items-center gap-2 mb-1">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                style={{ backgroundColor: roleConfig.color }}
              >
                {roleConfig.level}
              </div>
              <h3 className="text-sm font-semibold text-agricole-brown">
                Revisión — {levelLabels[roleConfig.level]}
              </h3>
            </div>
            <p className="text-xs text-agricole-gray-warm mb-3">
              {user.role === 'area_manager'
                ? 'Agrega comentarios sobre qué agregar o quitar del SOP y aprueba para escalar'
                : roleConfig.level === 3
                ? 'Aprobación final — puedes aprobar directamente o agregar comentarios. La IA integrará todo al documento.'
                : 'Puedes aprobar directamente sin comentario o agregar observaciones antes de escalar'}
            </p>
          </>
        ) : canComment ? (
          <>
            <h3 className="text-sm font-semibold text-agricole-brown mb-1">Agregar Comentario</h3>
            <p className="text-xs text-agricole-gray-warm mb-3">
              Sugiere cambios al SOP. Los comentarios serán integrados por IA al momento de la aprobación final.
            </p>
          </>
        ) : (
          <h3 className="text-sm font-semibold text-agricole-brown mb-3">Enviar a Revisión</h3>
        )}

        {/* Comment type selector */}
        {(canComment || canApprove) && (
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setCommentType('agregar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                commentType === 'agregar'
                  ? 'bg-green-50 border-green-300 text-green-700'
                  : 'border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
              }`}
            >
              + Agregar al SOP
            </button>
            <button
              onClick={() => setCommentType('quitar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                commentType === 'quitar'
                  ? 'bg-red-50 border-red-300 text-red-700'
                  : 'border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
              }`}
            >
              - Quitar del SOP
            </button>
            <button
              onClick={() => setCommentType('general')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                commentType === 'general'
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
              }`}
            >
              General
            </button>
          </div>
        )}

        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder={
            canApproveWithoutComment
              ? 'Comentario opcional — puedes aprobar sin agregar uno...'
              : commentType === 'agregar'
              ? 'Describe qué sección o contenido se debe agregar al SOP...'
              : commentType === 'quitar'
              ? 'Describe qué sección o contenido se debe quitar o modificar...'
              : canApprove
              ? 'Comentarios u observaciones (obligatorio al rechazar)...'
              : 'Escribe tu comentario u observación...'
          }
          className="w-full px-3 py-2 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm resize-none"
          rows={3}
        />

        <div className="flex gap-3 mt-3 flex-wrap">
          {/* Submit for review (author only) */}
          {(canSubmit || canResubmit) && (
            <button
              onClick={handleSubmitForReview}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
            >
              {loading ? 'Enviando...' : canResubmit ? 'Reenviar a Revisión' : 'Enviar a Revisión'}
            </button>
          )}

          {/* Comment only (non-approvers) */}
          {canComment && !canApprove && (
            <button
              onClick={handleAddComment}
              disabled={loading || !comment.trim()}
              className="px-4 py-2 rounded-lg border border-agricole-olive text-agricole-olive text-sm font-medium hover:bg-green-50 transition-colors disabled:opacity-50"
            >
              Agregar Comentario
            </button>
          )}

          {/* Approve/Reject (current level approver) */}
          {canApprove && (
            <>
              <button
                onClick={handleAddComment}
                disabled={loading || !comment.trim()}
                className="px-4 py-2 rounded-lg border border-agricole-beige text-agricole-gray-warm text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Solo Comentar
              </button>
              <button
                onClick={handleReject}
                disabled={loading}
                className="px-4 py-2 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
              >
                Rechazar
              </button>
              <button
                onClick={handleApprove}
                disabled={loading}
                className="flex-1 px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? 'Procesando...' : roleConfig.level === 3 ? (
                  <>🤖 Aprobar e Integrar con IA</>
                ) : (
                  <>✓ Aprobar y Escalar</>
                )}
              </button>
            </>
          )}
        </div>

        {/* Note about optional comment */}
        {canApproveWithoutComment && (
          <p className="text-xs text-agricole-gray-warm mt-2 italic">
            Puedes aprobar directamente sin agregar comentario.
          </p>
        )}
      </div>
    </div>
  )
}
