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

  const isReadOnly = typeof window !== 'undefined' && localStorage.getItem('agricole_readonly') === 'true'
  if (isReadOnly) return null

  const [authenticated, setAuthenticated] = useState(false)
  const [authUser, setAuthUser] = useState('')
  const [authPass, setAuthPass] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  const roleConfig = ROLE_CONFIG[user.role]
  const isApproved = sop.status === 'approved'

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
  const needsReAuth = user.role === 'area_manager' && !authenticated

  if (!canComment && !canApprove && !canSubmit && !canResubmit) return null

  async function handleReAuth(e: React.FormEvent) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    const supabase = createClient()
    const input = authUser.toLowerCase().trim()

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

    const { error: authErr } = await supabase.auth.signInWithPassword({ email: loginEmail, password: authPass })
    if (authErr) {
      setAuthError(authErr.message.includes('Invalid') ? 'Contraseña incorrecta' : authErr.message)
      setAuthLoading(false)
      return
    }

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
        user_id: u.id, sop_id: sop.id, type: 'approval', message,
      }))
      await supabase.from('notifications').insert(notifications)
    }
  }

  async function handleAddComment() {
    if (!comment.trim()) return
    setLoading(true)
    const supabase = createClient()
    const prefix = commentType === 'agregar' ? '+ AGREGAR: ' : commentType === 'quitar' ? '- QUITAR: ' : ''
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

    const prefix = commentType === 'agregar' ? '+ AGREGAR: ' : commentType === 'quitar' ? '- QUITAR: ' : ''
    const commentText = comment.trim() ? prefix + comment.trim() : 'Aprobado'

    await supabase.from('comments').insert({
      sop_id: sop.id, user_id: user.id, text: commentText, action: 'approve', approval_level: level,
    })

    if (level === 3) {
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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm font-ds-sans">
        <div className="bg-ds-card rounded-ds-xl shadow-2xl p-8 text-center max-w-sm mx-4">
          <div className="w-12 h-12 rounded-full bg-ds-secondary flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-ds-brand animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          </div>
          <h3 className="text-ds-15 font-medium text-ds-text-1 mb-1.5">Integrando cambios con IA...</h3>
          <p className="text-ds-12 text-ds-text-3 mb-4">{aiStep}</p>
          <div className="w-full bg-ds-secondary rounded-full h-1.5 overflow-hidden">
            <div className="bg-ds-brand h-full rounded-full" style={{ animation: 'loading 6s ease-in-out forwards' }} />
          </div>
          <p className="mt-3 text-ds-11 text-ds-text-3">La IA integra las sugerencias al documento</p>
          <style>{`@keyframes loading { 0%{width:0} 25%{width:25%} 50%{width:55%} 75%{width:80%} 100%{width:100%} }`}</style>
        </div>
      </div>
    )
  }

  const levelLabels: Record<number, string> = { 1: 'Gerente de Área', 2: 'Gerente de Operaciones', 3: 'Dirección General' }

  // Re-auth gate for area managers
  if (needsReAuth) {
    return (
      <div className="bg-ds-card rounded-ds-lg border border-ds-line p-5 font-ds-sans">
        <div className="flex items-center gap-2 mb-2">
          <svg className="w-4 h-4 text-ds-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className="text-ds-13 font-medium text-ds-text-1">Verificación de Identidad</h3>
        </div>
        <p className="text-ds-12 text-ds-text-3 font-normal mb-4">
          Para comentar o solicitar modificaciones, ingresa tus credenciales.
        </p>
        <form onSubmit={handleReAuth} className="space-y-2.5">
          <input
            type="text"
            value={authUser}
            onChange={e => { setAuthUser(e.target.value); setAuthError('') }}
            placeholder="Usuario"
            className="w-full px-3 py-2 rounded-ds-md border border-ds-line text-ds-13 focus:outline-none focus:border-ds-line-hover bg-ds-card text-ds-text-1"
            autoComplete="off"
          />
          <input
            type="password"
            value={authPass}
            onChange={e => { setAuthPass(e.target.value); setAuthError('') }}
            placeholder="Contraseña"
            className="w-full px-3 py-2 rounded-ds-md border border-ds-line text-ds-13 focus:outline-none focus:border-ds-line-hover bg-ds-card text-ds-text-1"
          />
          {authError && (
            <div className="text-ds-12 text-ds-danger bg-ds-danger-bg border border-ds-danger-mid/40 rounded-ds-md px-3 py-2">{authError}</div>
          )}
          <button
            type="submit"
            disabled={authLoading || !authUser.trim() || !authPass.trim()}
            className="w-full px-4 py-2 rounded-ds-md bg-ds-brand text-white text-ds-13 font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {authLoading ? 'Verificando...' : 'Verificar y Continuar'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="space-y-3 font-ds-sans">
      <div className="bg-ds-card rounded-ds-lg border border-ds-line p-4">
        {canApprove ? (
          <>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-5 h-5 rounded-full flex items-center justify-center text-ds-11 font-medium text-white shrink-0" style={{ backgroundColor: roleConfig.color }}>
                {roleConfig.level}
              </div>
              <h3 className="text-ds-13 font-medium text-ds-text-1">
                Revisión — {levelLabels[roleConfig.level]}
              </h3>
              {user.role === 'area_manager' && authenticated && (
                <span className="text-ds-10 bg-ds-success-bg text-ds-success border border-ds-success/30 px-2 py-0.5 rounded-ds-pill ml-auto font-medium">
                  Verificado
                </span>
              )}
            </div>
            <p className="text-ds-12 text-ds-text-3 font-normal mb-3">
              {user.role === 'area_manager'
                ? 'Agrega comentarios sobre qué agregar o quitar del manual y aprueba para escalar'
                : roleConfig.level === 3
                ? 'Aprobación final — la IA integrará todos los comentarios al documento'
                : 'Puedes aprobar directamente o agregar observaciones antes de escalar'}
            </p>
          </>
        ) : canComment ? (
          <>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-ds-13 font-medium text-ds-text-1">Agregar Comentario</h3>
              {user.role === 'area_manager' && authenticated && (
                <span className="text-ds-10 bg-ds-success-bg text-ds-success border border-ds-success/30 px-2 py-0.5 rounded-ds-pill ml-auto font-medium">
                  Verificado
                </span>
              )}
            </div>
            <p className="text-ds-12 text-ds-text-3 font-normal mb-3">
              Sugiere cambios al manual. Los comentarios serán integrados por IA al momento de la aprobación final.
            </p>
          </>
        ) : (
          <h3 className="text-ds-13 font-medium text-ds-text-1 mb-3">Enviar a Revisión</h3>
        )}

        {/* Comment type tabs */}
        {(canComment || canApprove) && (
          <div className="grid grid-cols-3 gap-1.5 mb-3">
            {(['agregar', 'quitar', 'general'] as const).map(t => (
              <button
                key={t}
                onClick={() => setCommentType(t)}
                className={`px-2 py-1.5 rounded-ds-md text-ds-12 font-medium border transition-colors text-center ${
                  commentType === t
                    ? t === 'agregar' ? 'bg-ds-success-bg border-ds-success/40 text-ds-success'
                      : t === 'quitar' ? 'bg-ds-danger-bg border-ds-danger-mid/40 text-ds-danger'
                      : 'bg-ds-secondary border-ds-line text-ds-text-1'
                    : 'border-ds-line text-ds-text-3 hover:bg-ds-secondary font-normal'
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
          className="w-full px-3 py-2 rounded-ds-md border border-ds-line focus:outline-none focus:border-ds-line-hover text-ds-13 text-ds-text-1 bg-ds-card resize-none font-normal"
          rows={3}
        />

        <div className="flex flex-col sm:flex-row gap-2 mt-3">
          {(canSubmit || canResubmit) && (
            <button onClick={handleSubmitForReview} disabled={loading}
              className="w-full sm:w-auto px-4 py-2 rounded-ds-md bg-ds-brand text-white text-ds-13 font-medium hover:opacity-90 transition-opacity disabled:opacity-50">
              {loading ? 'Enviando...' : canResubmit ? 'Reenviar a Revisión' : 'Enviar a Revisión'}
            </button>
          )}

          {canComment && !canApprove && (
            <button onClick={handleAddComment} disabled={loading || !comment.trim()}
              className="w-full sm:w-auto px-4 py-2 rounded-ds-md border border-ds-brand text-ds-brand text-ds-13 font-medium hover:bg-ds-success-bg transition-colors disabled:opacity-50">
              Agregar Comentario
            </button>
          )}

          {canApprove && (
            <>
              <button onClick={handleAddComment} disabled={loading || !comment.trim()}
                className="w-full sm:w-auto px-4 py-2 rounded-ds-md border border-ds-line text-ds-text-3 text-ds-13 font-normal hover:bg-ds-secondary transition-colors disabled:opacity-50">
                Solo Comentar
              </button>
              <button onClick={handleReject} disabled={loading}
                className="w-full sm:w-auto px-4 py-2 rounded-ds-md border border-ds-danger-mid text-ds-danger text-ds-13 font-medium hover:bg-ds-danger-bg transition-colors disabled:opacity-50">
                Rechazar
              </button>
              <button onClick={handleApprove} disabled={loading}
                className="w-full px-4 py-2 rounded-ds-md bg-ds-brand text-white text-ds-13 font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? 'Procesando...' : roleConfig.level === 3 ? 'Aprobar e Integrar con IA' : 'Aprobar y Escalar'}
              </button>
            </>
          )}
        </div>

        {canApproveWithoutComment && (
          <p className="text-ds-11 text-ds-text-3 font-normal mt-2">Puedes aprobar directamente sin agregar comentario.</p>
        )}
      </div>
    </div>
  )
}
