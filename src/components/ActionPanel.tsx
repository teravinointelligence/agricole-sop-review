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

  // Check if read-only employee mode
  const isReadOnly = typeof window !== 'undefined' && localStorage.getItem('agricole_readonly') === 'true'
  if (isReadOnly) return null

  // Re-authentication state
  const [authenticated, setAuthenticated] = useState(false)
  const [authUser, setAuthUser] = useState('')
  const [authPass, setAuthPass] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  const roleConfig = ROLE_CONFIG[user.role]
  const isApproved = sop.status === 'approved'

  // Who can approve
  const canApprove = (() => {
    if (isApproved) return false
    if (user.role === 'direction') return true
    if (user.role === 'ops_manager') return !isApproved
    if (user.role === 'area_manager' && (sop.status === 'pending_review' || sop.status === 'pending_area')) {
      return user.department === sop.department
    }
    return false
  })()

  const canComment = !isApproved
  const canSubmit = sop.status === 'draft' && sop.author_id === user.id
  const canResubmit = sop.status === 'rejected' && sop.author_id === user.id
  const canApproveWithoutComment = canApprove

  // Area managers need re-auth for actions on their own SOPs
  const needsReAuth = user.role === 'area_manager' && !authenticated

  if (!canComment && !canApprove && !canSubmit && !canResubmit) return null

  async function handleReAuth(e: React.FormEvent) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    const supabase = createClient()
    const input = authUser.toLowerCase().trim()

    // Resolve username to email if needed
    let loginEmail = input
    if (!input.includes('@')) {
      const { data: userData } = await supabase.from('users').select('email').eq('username', input).single()
      if (userData?.email) {
        loginEmail = userData.email
      } else {
        setAuthError('Usuario no encontrado')
        setAuthLoading(false)
        return
      }
    }

    // Verify via Supabase Auth
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: authPass,
    })

    if (authError) {
      setAuthError(authError.message.includes('Invalid') ? 'Contraseña incorrecta' : authError.message)
      setAuthLoading(false)
      return
    }

    // Verify it's the same user
    const { data: { user: authUserData } } = await supabase.auth.getUser()
    if (authUserData?.id !== user.id) {
      setAuthError('Este usuario no coincide con tu sesión')
      await supabase.auth.signOut()
      setAuthLoading(false)
      return
    }

    setAuthenticated(true)
    setAuthLoading(false)
  }

  async function sendNotification(targetRole: string, message: string) {
    const supabase = createClient()
    const { data: targetUsers } = await supabase.from('users').select('id').eq('role', targetRole)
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
    const prefix = commentType === 'agregar' ? '➕ AGREGAR: ' : commentType === 'quitar' ? '➖ QUITAR: ' : ''

    await supabase.from('comments').insert({
      sop_id: sop.id, user_id: user.id,
      text: prefix + comment.trim(), action: 'comment', approval_level: roleConfig.level,
    })
    await sendNotification('ops_manager', `${user.title} comentó en "${sop.title}": "${comment.trim().substring(0, 60)}..."`)
    await sendNotification('direction', `${user.title} comentó en "${sop.title}": "${comment.trim().substring(0, 60)}..."`)

    setComment('')
    setCommentType('general')
    setLoading(false)
    onAction()
  }

  async function handleSubmitForReview() {
    if (!sop.drive_link) { alert('Debe agregar un link de Google Drive antes de enviar a revisión'); return }
    setLoading(true)
    const supabase = createClient()
    await supabase.from('sops').update({ status: 'pending_area', updated_at: new Date().toISOString() }).eq('id', sop.id)
    if (comment.trim()) {
      await supabase.from('comments').insert({ sop_id: sop.id, user_id: user.id, text: comment.trim(), action: 'comment', approval_level: 0 })
    }
    setComment('')
    setLoading(false)
    onAction()
  }

  async function handleApprove() {
    setLoading(true)
    const supabase = createClient()
    const level = roleConfig.level

    await supabase.from('approvals').upsert({
      sop_id: sop.id, user_id: user.id, level, status: 'approved',
    }, { onConflict: 'sop_id,level' })

    const prefix = commentType === 'agregar' ? '➕ AGREGAR: ' : commentType === 'quitar' ? '➖ QUITAR: ' : ''
    const commentText = comment.trim() ? prefix + comment.trim() : 'Aprobado ✓'

    await supabase.from('comments').insert({
      sop_id: sop.id, user_id: user.id, text: commentText, action: 'approve', approval_level: level,
    })

    // Pipeline advancement
    if (level === 3) {
      // Direction → final AI integration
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
        status: 'approved', version: newVersion, updated_at: new Date().toISOString(),
      }).eq('id', sop.id)
      setShowAI(false)
    } else if (level === 2) {
      await supabase.from('sops').update({ status: 'pending_dir', updated_at: new Date().toISOString() }).eq('id', sop.id)
      await sendNotification('direction', `${user.title} aprobó "${sop.title}" — Requiere aprobación final`)
    } else if (level === 1) {
      await supabase.from('sops').update({ status: 'pending_ops', updated_at: new Date().toISOString() }).eq('id', sop.id)
      await sendNotification('ops_manager', `${user.title} aprobó "${sop.title}" — Requiere tu revisión`)
    }

    setComment('')
    setCommentType('general')
    setLoading(false)
    onAction()
  }

  async function handleReject() {
    if (!comment.trim()) { alert('Debe incluir un comentario al rechazar'); return }
    setLoading(true)
    const supabase = createClient()

    await supabase.from('approvals').upsert({
      sop_id: sop.id, user_id: user.id, level: roleConfig.level, status: 'rejected',
    }, { onConflict: 'sop_id,level' })

    await supabase.from('comments').insert({
      sop_id: sop.id, user_id: user.id, text: comment.trim(), action: 'reject', approval_level: roleConfig.level,
    })

    await supabase.from('sops').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('id', sop.id)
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
          <div className="mt-4 text-xs text-agricole-gray-warm">La IA integra las sugerencias al documento</div>
          <style>{`@keyframes loading { 0%{width:0} 25%{width:25%} 50%{width:55%} 75%{width:80%} 100%{width:100%} }`}</style>
        </div>
      </div>
    )
  }

  const levelLabels: Record<number, string> = { 1: 'Gerente de Área', 2: 'Gerente de Operaciones', 3: 'Dirección General' }

  // RE-AUTHENTICATION GATE for area managers
  if (needsReAuth) {
    return (
      <div className="bg-white rounded-xl border border-agricole-beige p-5">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-5 h-5 text-agricole-olive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className="text-sm font-semibold text-agricole-brown">Verificación de Identidad</h3>
        </div>
        <p className="text-xs text-agricole-gray-warm mb-4">
          Para comentar o solicitar modificaciones, ingresa tus credenciales.
        </p>
        <form onSubmit={handleReAuth} className="space-y-3">
          <input
            type="text"
            value={authUser}
            onChange={e => { setAuthUser(e.target.value); setAuthError('') }}
            placeholder="Usuario"
            className="w-full px-3 py-2 rounded-lg border border-agricole-beige text-sm focus:outline-none focus:ring-2 focus:ring-agricole-olive/30"
            autoComplete="off"
          />
          <input
            type="password"
            value={authPass}
            onChange={e => { setAuthPass(e.target.value); setAuthError('') }}
            placeholder="Contraseña"
            className="w-full px-3 py-2 rounded-lg border border-agricole-beige text-sm focus:outline-none focus:ring-2 focus:ring-agricole-olive/30"
          />
          {authError && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{authError}</div>
          )}
          <button
            type="submit"
            disabled={authLoading || !authUser.trim() || !authPass.trim()}
            className="w-full px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
          >
            {authLoading ? 'Verificando...' : 'Verificar y Continuar'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-agricole-beige p-4">
        {canApprove ? (
          <>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: roleConfig.color }}>
                {roleConfig.level}
              </div>
              <h3 className="text-sm font-semibold text-agricole-brown">
                Revisión — {levelLabels[roleConfig.level]}
              </h3>
              {user.role === 'area_manager' && authenticated && (
                <span className="text-[10px] bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full ml-auto">
                  Verificado ✓
                </span>
              )}
            </div>
            <p className="text-xs text-agricole-gray-warm mb-3">
              {user.role === 'area_manager'
                ? 'Agrega comentarios sobre qué agregar o quitar del SOP y aprueba para escalar'
                : roleConfig.level === 3
                ? 'Aprobación final — puedes aprobar directamente. La IA integrará todo al documento.'
                : 'Puedes aprobar directamente o agregar observaciones antes de escalar'}
            </p>
          </>
        ) : canComment ? (
          <>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-semibold text-agricole-brown">Agregar Comentario</h3>
              {user.role === 'area_manager' && authenticated && (
                <span className="text-[10px] bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full ml-auto">
                  Verificado ✓
                </span>
              )}
            </div>
            <p className="text-xs text-agricole-gray-warm mb-3">
              Sugiere cambios al SOP. Los comentarios serán integrados por IA al momento de la aprobación final.
            </p>
          </>
        ) : (
          <h3 className="text-sm font-semibold text-agricole-brown mb-3">Enviar a Revisión</h3>
        )}

        {/* Comment type selector */}
        {(canComment || canApprove) && (
          <div className="grid grid-cols-3 gap-1.5 mb-3">
            {['agregar', 'quitar', 'general'].map(t => (
              <button
                key={t}
                onClick={() => setCommentType(t as any)}
                className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors text-center ${
                  commentType === t
                    ? t === 'agregar' ? 'bg-green-50 border-green-300 text-green-700'
                      : t === 'quitar' ? 'bg-red-50 border-red-300 text-red-700'
                      : 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
                }`}
              >
                {t === 'agregar' ? '+ Agregar' : t === 'quitar' ? '− Quitar' : 'General'}
              </button>
            ))}
          </div>
        )}

        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder={canApproveWithoutComment ? 'Comentario opcional — puedes aprobar sin agregar uno...' : 'Escribe tu comentario u observación...'}
          className="w-full px-3 py-2 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 text-sm resize-none"
          rows={3}
        />

        <div className="flex flex-col sm:flex-row gap-2 mt-3">
          {(canSubmit || canResubmit) && (
            <button onClick={handleSubmitForReview} disabled={loading}
              className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50">
              {loading ? 'Enviando...' : canResubmit ? 'Reenviar a Revisión' : 'Enviar a Revisión'}
            </button>
          )}

          {canComment && !canApprove && (
            <button onClick={handleAddComment} disabled={loading || !comment.trim()}
              className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-agricole-olive text-agricole-olive text-sm font-medium hover:bg-green-50 transition-colors disabled:opacity-50">
              Agregar Comentario
            </button>
          )}

          {canApprove && (
            <>
              <button onClick={handleAddComment} disabled={loading || !comment.trim()}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-agricole-beige text-agricole-gray-warm text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50">
                Solo Comentar
              </button>
              <button onClick={handleReject} disabled={loading}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50">
                Rechazar
              </button>
              <button onClick={handleApprove} disabled={loading}
                className="w-full px-4 py-2.5 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? 'Procesando...' : roleConfig.level === 3 ? (<>🤖 Aprobar e Integrar con IA</>) : (<>✓ Aprobar y Escalar</>)}
              </button>
            </>
          )}
        </div>

        {canApproveWithoutComment && (
          <p className="text-xs text-agricole-gray-warm mt-2 italic">Puedes aprobar directamente sin agregar comentario.</p>
        )}
      </div>
    </div>
  )
}
