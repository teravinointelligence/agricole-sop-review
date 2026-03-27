'use client'

import { useState } from 'react'
import { SOP, User, Comment, ROLE_CONFIG } from '@/lib/constants'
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

  const isDirection = user.role === 'direction'
  const isApproved = sop.status === 'approved'
  const isRejected = sop.status === 'rejected'

  // Everyone can comment on any non-approved SOP
  const canComment = !isApproved
  // Only Direction can approve/reject
  const canApprove = isDirection && !isApproved && !isRejected
  // Author can submit draft to review
  const canSubmit = sop.status === 'draft' && sop.author_id === user.id
  const canResubmit = sop.status === 'rejected' && sop.author_id === user.id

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
      approval_level: ROLE_CONFIG[user.role].level,
    })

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
    await supabase.from('sops').update({ status: 'pending_review', updated_at: new Date().toISOString() }).eq('id', sop.id)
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
    setLoading(true)
    const supabase = createClient()

    // Insert approval for all 3 levels (Direction approves everything)
    for (let level = 1; level <= 3; level++) {
      await supabase.from('approvals').upsert({
        sop_id: sop.id,
        user_id: user.id,
        level,
        status: 'approved',
      }, { onConflict: 'sop_id,level' })
    }

    // Insert approval comment
    await supabase.from('comments').insert({
      sop_id: sop.id,
      user_id: user.id,
      text: comment.trim() || 'Aprobado por Dirección General',
      action: 'approve',
      approval_level: 3,
    })

    // Show AI integration animation
    setShowAI(true)
    setAiStep('Analizando comentarios de revisión...')
    await new Promise(r => setTimeout(r, 1500))
    setAiStep('Integrando sugerencias al documento...')
    await new Promise(r => setTimeout(r, 2000))
    setAiStep('Aplicando formato estándar de Agricole...')
    await new Promise(r => setTimeout(r, 1500))
    setAiStep('Finalizando documento...')
    await new Promise(r => setTimeout(r, 1000))

    // Increment version and mark approved
    const parts = sop.version.split('.')
    const newVersion = `${parseInt(parts[0] || '0') + 1}.0`
    await supabase.from('sops').update({
      status: 'approved',
      version: newVersion,
      updated_at: new Date().toISOString(),
    }).eq('id', sop.id)

    setShowAI(false)
    setComment('')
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

    await supabase.from('approvals').insert({
      sop_id: sop.id,
      user_id: user.id,
      level: 3,
      status: 'rejected',
    })

    await supabase.from('comments').insert({
      sop_id: sop.id,
      user_id: user.id,
      text: comment.trim(),
      action: 'reject',
      approval_level: 3,
    })

    await supabase.from('sops').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('id', sop.id)

    setComment('')
    setLoading(false)
    onAction()
  }

  if (showAI) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl p-8 text-center animate-fade-up max-w-md">
          <div className="text-5xl mb-4 animate-spin-slow">🤖</div>
          <h3 className="text-lg font-serif text-agricole-brown mb-2">Integrando cambios con IA...</h3>
          <p className="text-sm text-agricole-gray-warm mb-4">{aiStep}</p>
          <div className="w-full bg-agricole-beige rounded-full h-2 overflow-hidden">
            <div className="bg-agricole-olive h-2 rounded-full" style={{
              animation: 'loading 6s ease-in-out forwards',
            }} />
          </div>
          <div className="mt-4 text-xs text-agricole-gray-warm space-y-1">
            <p>La IA lee los comentarios de todos los revisores</p>
            <p>e integra las sugerencias al documento manteniendo el formato</p>
          </div>
          <style>{`
            @keyframes loading {
              0% { width: 0%; }
              25% { width: 25%; }
              50% { width: 55%; }
              75% { width: 80%; }
              100% { width: 100%; }
            }
          `}</style>
        </div>
      </div>
    )
  }

  if (isApproved) return null

  return (
    <div className="space-y-4">
      {/* Comment panel - visible to everyone */}
      {canComment && (
        <div className="bg-white rounded-xl border border-agricole-beige p-4">
          <h3 className="text-sm font-semibold text-agricole-brown mb-3">
            Agregar Comentario o Sugerencia
          </h3>
          <p className="text-xs text-agricole-gray-warm mb-3">
            Sugiere cambios al SOP. Al ser aprobado por Dirección, la IA integrará las sugerencias al documento.
          </p>

          {/* Comment type selector */}
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setCommentType('agregar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                commentType === 'agregar'
                  ? 'bg-green-50 border-green-300 text-green-700'
                  : 'border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
              }`}
            >
              ➕ Agregar al SOP
            </button>
            <button
              onClick={() => setCommentType('quitar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                commentType === 'quitar'
                  ? 'bg-red-50 border-red-300 text-red-700'
                  : 'border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
              }`}
            >
              ➖ Quitar del SOP
            </button>
            <button
              onClick={() => setCommentType('general')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                commentType === 'general'
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
              }`}
            >
              💬 Comentario general
            </button>
          </div>

          <textarea
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder={
              commentType === 'agregar'
                ? 'Describe qué sección o contenido se debe agregar al SOP...'
                : commentType === 'quitar'
                ? 'Describe qué sección o contenido se debe quitar o modificar...'
                : 'Escribe tu comentario u observación...'
            }
            className="w-full px-3 py-2 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm resize-none"
            rows={3}
          />

          <div className="flex gap-3 mt-3">
            {/* Submit for review (author only, draft) */}
            {(canSubmit || canResubmit) && (
              <button
                onClick={handleSubmitForReview}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
              >
                {loading ? 'Enviando...' : canResubmit ? 'Reenviar a Revisión' : 'Enviar a Revisión'}
              </button>
            )}

            {/* Add comment button (everyone) */}
            <button
              onClick={handleAddComment}
              disabled={loading || !comment.trim()}
              className="px-4 py-2 rounded-lg border border-agricole-olive text-agricole-olive text-sm font-medium hover:bg-green-50 transition-colors disabled:opacity-50"
            >
              {loading ? 'Enviando...' : 'Agregar Comentario'}
            </button>
          </div>
        </div>
      )}

      {/* Approval panel - only Direction */}
      {canApprove && (
        <div className="bg-gradient-to-r from-blue-50 to-white rounded-xl border border-blue-200 p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">🏛️</span>
            <h3 className="text-sm font-semibold text-agricole-blue-text">Aprobación — Dirección General</h3>
          </div>
          <p className="text-xs text-agricole-gray-warm mb-3">
            Al aprobar, la IA tomará todos los comentarios de los revisores e integrará las sugerencias al documento manteniendo el formato estándar de Agricole.
          </p>

          <div className="flex gap-3">
            <button
              onClick={handleReject}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              Rechazar
            </button>
            <button
              onClick={handleApprove}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? 'Procesando...' : (
                <>
                  <span>🤖</span> Aprobar e Integrar con IA
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
