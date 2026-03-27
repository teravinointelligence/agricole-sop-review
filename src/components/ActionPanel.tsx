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
  const [loading, setLoading] = useState(false)
  const [showAI, setShowAI] = useState(false)

  const roleConfig = ROLE_CONFIG[user.role]
  const canSubmit = sop.status === 'draft' && sop.author_id === user.id
  const canResubmit = sop.status === 'rejected' && sop.author_id === user.id

  // Determine if user can approve at current level
  const canApprove = (() => {
    if (user.role === 'area_manager' && sop.status === 'pending_area') {
      return user.department === sop.department
    }
    if (user.role === 'ops_manager' && sop.status === 'pending_ops') return true
    if (user.role === 'direction' && sop.status === 'pending_dir') return true
    return false
  })()

  if (!canSubmit && !canResubmit && !canApprove) return null

  async function handleSubmitForReview() {
    if (!sop.drive_link) {
      alert('Debe agregar un link de Google Drive antes de enviar a revisión')
      return
    }
    setLoading(true)
    const supabase = createClient()
    await supabase.from('sops').update({ status: 'pending_area' }).eq('id', sop.id)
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
    const level = roleConfig.level

    // Insert approval
    await supabase.from('approvals').insert({
      sop_id: sop.id,
      user_id: user.id,
      level,
      status: 'approved',
    })

    // Insert comment
    if (comment.trim()) {
      await supabase.from('comments').insert({
        sop_id: sop.id,
        user_id: user.id,
        text: comment.trim(),
        action: 'approve',
        approval_level: level,
      })
    } else {
      await supabase.from('comments').insert({
        sop_id: sop.id,
        user_id: user.id,
        text: 'Aprobado',
        action: 'approve',
        approval_level: level,
      })
    }

    // Advance status
    if (level === 1) {
      await supabase.from('sops').update({ status: 'pending_ops', updated_at: new Date().toISOString() }).eq('id', sop.id)
    } else if (level === 2) {
      await supabase.from('sops').update({ status: 'pending_dir', updated_at: new Date().toISOString() }).eq('id', sop.id)
    } else if (level === 3) {
      // Show AI animation
      setShowAI(true)
      await new Promise(r => setTimeout(r, 4000))
      // Increment version
      const parts = sop.version.split('.')
      const newVersion = `${parts[0]}.${parseInt(parts[1] || '0') + 1}`
      await supabase.from('sops').update({
        status: 'approved',
        version: newVersion,
        updated_at: new Date().toISOString(),
      }).eq('id', sop.id)
      setShowAI(false)
    }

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
    const level = roleConfig.level

    await supabase.from('approvals').insert({
      sop_id: sop.id,
      user_id: user.id,
      level,
      status: 'rejected',
    })

    await supabase.from('comments').insert({
      sop_id: sop.id,
      user_id: user.id,
      text: comment.trim(),
      action: 'reject',
      approval_level: level,
    })

    await supabase.from('sops').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('id', sop.id)

    setComment('')
    setLoading(false)
    onAction()
  }

  if (showAI) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl p-8 text-center animate-fade-up max-w-sm">
          <div className="text-5xl mb-4 animate-spin-slow">🤖</div>
          <h3 className="text-lg font-serif text-agricole-brown mb-2">Formateando con IA...</h3>
          <p className="text-sm text-agricole-gray-warm mb-4">
            Estandarizando formato del SOP conforme al manual de estilo de Agricole
          </p>
          <div className="w-full bg-agricole-beige rounded-full h-2 overflow-hidden">
            <div className="bg-agricole-olive h-2 rounded-full animate-[loading_4s_ease-in-out]" style={{
              animation: 'loading 4s ease-in-out forwards',
            }} />
          </div>
          <style>{`
            @keyframes loading {
              0% { width: 0%; }
              30% { width: 40%; }
              60% { width: 70%; }
              90% { width: 90%; }
              100% { width: 100%; }
            }
          `}</style>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-agricole-beige p-4">
      <h3 className="text-sm font-semibold text-agricole-brown mb-3">
        {canSubmit || canResubmit ? 'Enviar a Revisión' : `Revisión — Nivel ${roleConfig.level}`}
      </h3>

      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        placeholder={canApprove ? 'Comentarios u observaciones (obligatorio al rechazar)' : 'Agregar comentario...'}
        className="w-full px-3 py-2 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm resize-none"
        rows={3}
      />

      <div className="flex gap-3 mt-3">
        {(canSubmit || canResubmit) && (
          <button
            onClick={handleSubmitForReview}
            disabled={loading}
            className="flex-1 px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
          >
            {loading ? 'Enviando...' : canResubmit ? 'Reenviar a Revisión' : 'Enviar a Revisión'}
          </button>
        )}

        {canApprove && (
          <>
            <button
              onClick={handleReject}
              disabled={loading}
              className="flex-1 px-4 py-2 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              Rechazar
            </button>
            <button
              onClick={handleApprove}
              disabled={loading}
              className="flex-1 px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
            >
              {loading ? 'Procesando...' : roleConfig.level === 3 ? 'Aprobar Final' : 'Aprobar'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
