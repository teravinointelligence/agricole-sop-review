'use client'

import { useState, useRef, useEffect } from 'react'
import { useUser } from '@/components/UserProvider'
import { useRouter } from 'next/navigation'
import { SOP, User, ROLE_CONFIG, DEPARTMENTS } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

interface Message {
  id: string
  role: 'bot' | 'user'
  text: string
  options?: { label: string; value: string }[]
  sopLink?: string
}

type ChatStep =
  | 'idle'
  | 'greeting'
  | 'ask_email'
  | 'ask_password'
  | 'logged_in'
  | 'main_menu'
  | 'select_department'
  | 'show_sops'
  | 'select_sop'
  | 'sop_actions'
  | 'write_comment'
  | 'confirm_approve'

export default function Chatbot() {
  const { user, setUser } = useUser()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [step, setStep] = useState<ChatStep>('idle')
  const [pendingEmail, setPendingEmail] = useState('')
  const [allUsers, setAllUsers] = useState<User[]>([])
  const [sops, setSops] = useState<SOP[]>([])
  const [selectedSop, setSelectedSop] = useState<SOP | null>(null)
  const [selectedDept, setSelectedDept] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (open && messages.length === 0) {
      startConversation()
    }
  }, [open])

  function addMsg(role: 'bot' | 'user', text: string, options?: { label: string; value: string }[], sopLink?: string) {
    setMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), role, text, options, sopLink }])
  }

  async function startConversation() {
    if (user) {
      addMsg('bot', `Hola ${user.title}! Soy tu asistente de manuales. ¿En qué puedo ayudarte?`, [
        { label: 'Ver manuales de mi área', value: 'my_sops' },
        { label: 'Ver todos los manuales', value: 'all_sops' },
        { label: 'Ver pendientes de aprobación', value: 'pending' },
        { label: 'Ayuda con el proceso', value: 'help' },
      ])
      setStep('main_menu')
    } else {
      addMsg('bot', 'Hola! Soy el asistente de Manuales de Operación de Agricole. Para comenzar, necesito verificar tu identidad.')
      setTimeout(() => {
        addMsg('bot', '¿Cuál es tu usuario o correo electrónico?')
        setStep('ask_email')
      }, 800)
      // Load users for validation
      const supabase = createClient()
      const { data } = await supabase.from('users').select('*')
      setAllUsers(data || [])
    }
  }

  async function handleSend() {
    const text = input.trim()
    if (!text) return
    setInput('')
    addMsg('user', text)

    switch (step) {
      case 'ask_email': {
        const input = text.toLowerCase().trim()
        const found = allUsers.find(u =>
          (u as any).username?.toLowerCase() === input ||
          u.email?.toLowerCase() === input
        )
        if (found) {
          setPendingEmail(input)
          setTimeout(() => {
            addMsg('bot', `Encontré tu perfil: ${found.avatar} ${found.title}. Ingresa tu contraseña:`)
            setStep('ask_password')
          }, 500)
        } else {
          addMsg('bot', 'No encontré ese usuario en el sistema. Intenta con tu nombre de usuario o correo @agricole.mx')
        }
        break
      }

      case 'ask_password': {
        const input2 = pendingEmail.toLowerCase().trim()
        const found = allUsers.find(u =>
          (u as any).username?.toLowerCase() === input2 ||
          u.email?.toLowerCase() === input2
        )
        if (found && text === '1234') {
          setUser(found)
          setTimeout(() => {
            addMsg('bot', `Bienvenido, ${found.title}! Has ingresado correctamente.`)
            setTimeout(() => {
              const roleInfo = ROLE_CONFIG[found.role]
              addMsg('bot', `Tu rol: ${roleInfo.label} (Nivel ${roleInfo.level})${found.department ? ` — ${found.department}` : ' — Todos los departamentos'}`)
              setTimeout(() => {
                addMsg('bot', '¿Qué te gustaría hacer?', [
                  { label: 'Ver manuales de mi área', value: 'my_sops' },
                  { label: 'Ver todos los manuales', value: 'all_sops' },
                  { label: 'Ver pendientes de aprobación', value: 'pending' },
                  { label: 'Ayuda con el proceso', value: 'help' },
                ])
                setStep('main_menu')
              }, 600)
            }, 600)
          }, 500)
        } else {
          addMsg('bot', 'Contraseña incorrecta. Intenta de nuevo.')
        }
        break
      }

      case 'write_comment': {
        if (selectedSop && user) {
          const supabase = createClient()
          const roleConfig = ROLE_CONFIG[user.role]
          await supabase.from('comments').insert({
            sop_id: selectedSop.id,
            user_id: user.id,
            text: text,
            action: 'comment',
            approval_level: roleConfig.level,
          })

          // Send notification to ops manager
          const opsManager = allUsers.find(u => u.role === 'ops_manager')
          if (opsManager) {
            await supabase.from('notifications').insert({
              user_id: opsManager.id,
              sop_id: selectedSop.id,
              type: 'comment',
              message: `${user.title} comentó en "${selectedSop.title}": "${text.substring(0, 80)}..."`,
            })
          }

          addMsg('bot', 'Comentario agregado exitosamente. Se envió una notificación al Gerente de Operaciones.', [
            { label: 'Agregar otro comentario', value: 'comment' },
            { label: 'Aprobar manual', value: 'approve' },
            { label: 'Volver al menú', value: 'back_menu' },
          ])
          setStep('sop_actions')
        }
        break
      }

      default: {
        // Free text fallback
        const lower = text.toLowerCase()
        if (lower.includes('ayuda') || lower.includes('proceso') || lower.includes('cómo')) {
          showHelp()
        } else if (lower.includes('sop') || lower.includes('manual')) {
          handleOption('all_sops')
        } else {
          addMsg('bot', 'No entendí tu mensaje. Usa las opciones o escribe "ayuda" para ver cómo funciona el proceso.', [
            { label: 'Ver mis manuales', value: 'my_sops' },
            { label: 'Ayuda', value: 'help' },
          ])
          setStep('main_menu')
        }
      }
    }
  }

  async function handleOption(value: string) {
    addMsg('user', value.replace(/_/g, ' '))

    const supabase = createClient()

    switch (value) {
      case 'my_sops': {
        if (!user) return
        if (user.department) {
          const { data } = await supabase.from('sops').select('*').eq('department', user.department).order('updated_at', { ascending: false })
          setSops(data || [])
          if (data?.length) {
            addMsg('bot', `Manuales de ${user.department} (${data.length}):`)
            data.forEach((s, i) => {
              setTimeout(() => {
                addMsg('bot', `${i + 1}. ${s.title} — Estado: ${getStatusLabel(s.status)}`, undefined, `/sops/${s.id}`)
              }, 200 * (i + 1))
            })
            setTimeout(() => {
              addMsg('bot', '¿Quieres revisar algún manual? Haz clic en su link o selecciona una acción:', [
                { label: 'Ir al Dashboard', value: 'dashboard' },
                { label: 'Volver al menú', value: 'back_menu' },
              ])
              setStep('main_menu')
            }, 200 * (data.length + 1))
          } else {
            addMsg('bot', `No hay manuales en ${user.department}. ¿Quieres sincronizar desde Google Drive?`, [
              { label: 'Ir al Dashboard', value: 'dashboard' },
              { label: 'Volver al menú', value: 'back_menu' },
            ])
            setStep('main_menu')
          }
        } else {
          // Ops manager / direction see all
          handleOption('all_sops')
        }
        break
      }

      case 'all_sops': {
        const { data } = await supabase.from('sops').select('*').order('department').order('title')
        setSops(data || [])
        const depts = Array.from(new Set(data?.map(s => s.department) || []))
        addMsg('bot', `Hay ${data?.length || 0} manuales en ${depts.length} departamentos. Selecciona un departamento:`,
          depts.map(d => ({ label: d, value: `dept_${d}` }))
        )
        setStep('select_department')
        break
      }

      case 'pending': {
        if (!user) return
        let query = supabase.from('sops').select('*')
        if (user.role === 'area_manager') {
          query = query.eq('status', 'pending_area').eq('department', user.department!)
        } else if (user.role === 'ops_manager') {
          query = query.eq('status', 'pending_ops')
        } else if (user.role === 'direction') {
          query = query.eq('status', 'pending_dir')
        }
        const { data } = await query.order('updated_at', { ascending: false })

        if (data?.length) {
          addMsg('bot', `Tienes ${data.length} manual(es) pendientes de tu aprobación:`)
          data.forEach((s, i) => {
            setTimeout(() => {
              addMsg('bot', `${i + 1}. ${s.title} (${s.department})`, undefined, `/sops/${s.id}`)
            }, 200 * (i + 1))
          })
          setTimeout(() => {
            addMsg('bot', 'Haz clic en un manual para revisarlo, o:', [
              { label: 'Ir al Dashboard', value: 'dashboard' },
              { label: 'Volver al menú', value: 'back_menu' },
            ])
            setStep('main_menu')
          }, 200 * (data.length + 1))
        } else {
          addMsg('bot', 'No tienes manuales pendientes de aprobación en este momento.', [
            { label: 'Ver todos los manuales', value: 'all_sops' },
            { label: 'Volver al menú', value: 'back_menu' },
          ])
          setStep('main_menu')
        }
        break
      }

      case 'help':
        showHelp()
        break

      case 'back_menu':
        addMsg('bot', '¿Qué más puedo hacer por ti?', [
          { label: 'Ver manuales de mi área', value: 'my_sops' },
          { label: 'Ver todos los manuales', value: 'all_sops' },
          { label: 'Ver pendientes', value: 'pending' },
          { label: 'Ayuda', value: 'help' },
        ])
        setStep('main_menu')
        break

      case 'dashboard':
        router.push('/dashboard')
        setOpen(false)
        break

      default: {
        // Handle department selection
        if (value.startsWith('dept_')) {
          const dept = value.replace('dept_', '')
          setSelectedDept(dept)
          const deptSops = sops.filter(s => s.department === dept)
          addMsg('bot', `Manuales de ${dept} (${deptSops.length}):`)
          deptSops.forEach((s, i) => {
            setTimeout(() => {
              addMsg('bot', `${i + 1}. ${s.title} — ${getStatusLabel(s.status)}`, undefined, `/sops/${s.id}`)
            }, 200 * (i + 1))
          })
          setTimeout(() => {
            addMsg('bot', 'Haz clic para ir al detalle del manual, o:', [
              { label: 'Ver otro departamento', value: 'all_sops' },
              { label: 'Volver al menú', value: 'back_menu' },
            ])
            setStep('main_menu')
          }, 200 * (deptSops.length + 1))
        }

        // Handle SOP actions
        if (value === 'comment') {
          addMsg('bot', 'Escribe tu comentario para este manual:')
          setStep('write_comment')
        }
        if (value === 'approve') {
          if (selectedSop && user) {
            const roleConfig = ROLE_CONFIG[user.role]
            addMsg('bot', `¿Confirmas que quieres aprobar "${selectedSop.title}" como ${roleConfig.label}?`, [
              { label: 'Sí, aprobar', value: 'confirm_approve' },
              { label: 'No, cancelar', value: 'back_menu' },
            ])
            setStep('confirm_approve')
          }
        }
        if (value === 'confirm_approve' && selectedSop && user) {
          const supabase2 = createClient()
          const roleConfig = ROLE_CONFIG[user.role]
          await supabase2.from('approvals').upsert({
            sop_id: selectedSop.id,
            user_id: user.id,
            level: roleConfig.level,
            status: 'approved',
          }, { onConflict: 'sop_id,level' })

          await supabase2.from('comments').insert({
            sop_id: selectedSop.id,
            user_id: user.id,
            text: 'Aprobado vía asistente',
            action: 'approve',
            approval_level: roleConfig.level,
          })

          // Advance pipeline
          const nextStatus = roleConfig.level === 1 ? 'pending_ops' : roleConfig.level === 2 ? 'pending_dir' : 'approved'
          await supabase2.from('sops').update({ status: nextStatus, updated_at: new Date().toISOString() }).eq('id', selectedSop.id)

          addMsg('bot', `Manual aprobado exitosamente. ${roleConfig.level < 3 ? 'Escalado al siguiente nivel del pipeline.' : 'La IA integrará los comentarios al documento.'}`, [
            { label: 'Ver pendientes', value: 'pending' },
            { label: 'Volver al menú', value: 'back_menu' },
          ])
          setStep('main_menu')
        }
        break
      }
    }
  }

  function showHelp() {
    addMsg('bot', `El proceso de aprobación de manuales funciona así:

1️⃣ **Gerente de Área** revisa el manual de su departamento, agrega comentarios (agregar/quitar contenido) y aprueba para escalar.

2️⃣ **Gerente de Operaciones** recibe notificación, revisa los comentarios, puede aprobar directamente sin comentar o agregar los suyos.

3️⃣ **Dirección General** da la aprobación final. La IA integra todos los comentarios al documento automáticamente.

Tu rol actual: ${user ? ROLE_CONFIG[user.role].label : 'Sin sesión'}`, [
      { label: 'Ver mis pendientes', value: 'pending' },
      { label: 'Ver todos los manuales', value: 'all_sops' },
      { label: 'Volver al menú', value: 'back_menu' },
    ])
    setStep('main_menu')
  }

  function getStatusLabel(status: string) {
    const labels: Record<string, string> = {
      draft: 'Borrador',
      pending_area: 'Por revisar — Gerente de Área',
      pending_ops: 'Por revisar — Operaciones',
      pending_dir: 'Por revisar — Dirección',
      approved: 'Listo',
      rejected: 'Rechazado',
    }
    return labels[status] || status
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-agricole-olive text-white shadow-lg hover:bg-agricole-olive-dark transition-all flex items-center justify-center text-2xl hover:scale-110"
        title="Asistente de manuales"
      >
        {open ? '✕' : '🤖'}
      </button>

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-0 right-0 sm:bottom-24 sm:right-6 z-50 w-full sm:w-96 sm:max-w-[calc(100vw-2rem)] bg-white sm:rounded-2xl shadow-2xl border border-agricole-beige overflow-hidden flex flex-col animate-fade-up" style={{ height: 'calc(100dvh - 0px)', maxHeight: 'calc(100dvh - 0px)' }} id="chatbot-window">
          <style>{`@media (min-width: 640px) { #chatbot-window { height: 540px !important; max-height: 540px !important; } } @media (max-width: 639px) { #chatbot-window { padding-bottom: env(safe-area-inset-bottom); } }`}</style>
          {/* Header */}
          <div className="bg-agricole-olive text-white px-4 py-3 flex items-center gap-3">
            <span className="text-2xl">🤖</span>
            <div>
              <div className="font-serif font-medium text-sm">Asistente de manuales</div>
              <div className="text-xs opacity-80">Agricole — Guía de aprobación</div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] ${msg.role === 'user'
                  ? 'bg-agricole-olive text-white rounded-2xl rounded-br-md px-4 py-2'
                  : 'bg-agricole-beige/50 text-agricole-brown rounded-2xl rounded-bl-md px-4 py-2'
                }`}>
                  <p className="text-sm whitespace-pre-line">{msg.text}</p>

                  {msg.sopLink && (
                    <button
                      onClick={() => { router.push(msg.sopLink!); setOpen(false) }}
                      className="text-xs mt-1 underline opacity-80 hover:opacity-100"
                    >
                      → Ir al detalle
                    </button>
                  )}

                  {msg.options && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {msg.options.map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => handleOption(opt.value)}
                          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                            msg.role === 'user'
                              ? 'border-white/30 text-white hover:bg-white/20'
                              : 'border-agricole-olive/30 text-agricole-olive hover:bg-agricole-olive/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-agricole-beige px-3 sm:px-4 py-2.5 sm:py-3 flex gap-2">
            <input
              ref={inputRef}
              type={step === 'ask_password' ? 'password' : 'text'}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder={
                step === 'ask_email' ? 'correo@agricole.mx'
                : step === 'ask_password' ? '••••'
                : step === 'write_comment' ? 'Escribe tu comentario...'
                : 'Escribe un mensaje...'
              }
              className="flex-1 px-3 py-2 rounded-lg border border-agricole-beige text-sm focus:outline-none focus:ring-2 focus:ring-agricole-olive/30"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
            >
              Enviar
            </button>
          </div>
        </div>
      )}
    </>
  )
}
