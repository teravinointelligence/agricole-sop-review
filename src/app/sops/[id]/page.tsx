'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'
import StatusBadge from '@/components/StatusBadge'
import ApprovalPipeline from '@/components/ApprovalPipeline'
import CommentsList from '@/components/CommentsList'
import ActionPanel from '@/components/ActionPanel'
import { SOP, User } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

export default function SOPDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useUser()
  const router = useRouter()
  const [sop, setSop] = useState<SOP | null>(null)
  const [author, setAuthor] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) { router.push('/login'); return }
    loadSOP()
  }, [user, id])

  async function loadSOP() {
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('sops')
      .select('*, approvals(*), comments(*, user:users(*))')
      .eq('id', id)
      .single()

    if (data) {
      data.comments = (data.comments || []).sort(
        (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
      if (data.approvals?.length) {
        const userIds = data.approvals.map((a: any) => a.user_id)
        const { data: approvalUsers } = await supabase.from('users').select('*').in('id', userIds)
        data.approvals = data.approvals.map((a: any) => ({
          ...a,
          user: approvalUsers?.find(u => u.id === a.user_id),
        }))
      }
      setSop(data)
      const { data: authorData } = await supabase.from('users').select('*').eq('id', data.author_id).single()
      setAuthor(authorData)
    }
    setLoading(false)
  }

  function getPreviewUrl(driveLink: string): string | null {
    if (driveLink.includes('/document/d/')) {
      const m = driveLink.match(/\/document\/d\/([a-zA-Z0-9_-]+)/)
      if (m) return `https://docs.google.com/document/d/${m[1]}/preview`
    }
    if (driveLink.includes('/spreadsheets/d/')) {
      const m = driveLink.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/)
      if (m) return `https://docs.google.com/spreadsheets/d/${m[1]}/preview`
    }
    const patterns = [/\/d\/([a-zA-Z0-9_-]+)/, /id=([a-zA-Z0-9_-]+)/, /\/file\/d\/([a-zA-Z0-9_-]+)/]
    for (const p of patterns) {
      const m = driveLink.match(p)
      if (m) return `https://drive.google.com/file/d/${m[1]}/preview`
    }
    return null
  }

  function getPdfUrl(driveLink: string): string | null {
    if (driveLink.includes('/document/d/')) {
      const m = driveLink.match(/\/document\/d\/([a-zA-Z0-9_-]+)/)
      if (m) return `https://docs.google.com/document/d/${m[1]}/export?format=pdf`
    }
    if (driveLink.includes('/spreadsheets/d/')) {
      const m = driveLink.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/)
      if (m) return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=pdf`
    }
    const m = driveLink.match(/\/d\/([a-zA-Z0-9_-]+)/)
    if (m) return `https://drive.google.com/uc?id=${m[1]}&export=download`
    return null
  }

  if (!user) return null

  // Determine access mode
  // Area managers: own department = full access, other departments = read-only
  const isOwnDepartment = user.role !== 'area_manager' || user.department === sop?.department
  const isReadOnly = user.role === 'area_manager' && !isOwnDepartment
  const isApproved = sop?.status === 'approved'

  const previewUrl = sop?.drive_link ? getPreviewUrl(sop.drive_link) : null
  const pdfUrl = sop?.drive_link ? getPdfUrl(sop.drive_link) : null

  return (
    <div className="min-h-screen bg-agricole-cream">
      <Header />

      <main className="max-w-[1600px] mx-auto px-3 sm:px-6 py-3 sm:py-4">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sm text-agricole-gray-warm hover:text-agricole-brown flex items-center gap-1 transition-colors"
          >
            ← Volver al Dashboard
          </button>
          {isReadOnly && (
            <span className="px-3 py-1 rounded-full bg-gray-100 text-xs text-agricole-gray-warm border border-gray-200 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Solo consulta
            </span>
          )}
        </div>

        {loading || !sop ? (
          <div className="text-center py-12 text-agricole-gray-warm">Cargando SOP...</div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-5">
            {/* LEFT: Document Preview - always visible */}
            <div className="w-full lg:w-1/2 lg:shrink-0">
              <div className="bg-white rounded-xl border border-agricole-beige overflow-hidden lg:sticky lg:top-20" style={{ height: 'min(calc(100vh - 100px), 600px)' }}>
                {/* Doc header bar */}
                <div className="bg-agricole-beige/50 px-4 py-2 flex items-center justify-between border-b border-agricole-beige">
                  <div className="flex items-center gap-2 text-xs text-agricole-brown">
                    <svg className="w-4 h-4 text-agricole-drive-blue" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M7.71 3.5L1.15 15l4.58 7.5h13.54l4.58-7.5L17.29 3.5H7.71zM14.37 5.5l4.87 8H10.5l-4.87-8h8.74z"/>
                    </svg>
                    <span className="font-medium truncate">{sop.title}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {/* PDF download - always available */}
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        PDF
                      </a>
                    )}
                    <a
                      href={sop.drive_link!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-agricole-drive-blue hover:underline"
                    >
                      Abrir en Drive ↗
                    </a>
                  </div>
                </div>

                {/* Iframe or fallback */}
                {sop.drive_link && previewUrl ? (
                  <iframe
                    src={previewUrl}
                    className="w-full border-0"
                    style={{ height: 'calc(100% - 40px)' }}
                    allow="autoplay"
                  />
                ) : (
                  <div className="flex items-center justify-center text-agricole-gray-warm text-sm p-8 text-center" style={{ height: 'calc(100% - 40px)' }}>
                    <div>
                      <div className="text-4xl mb-4">📄</div>
                      <p>Sin documento de Google Drive vinculado</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Review Panel */}
            <div className="flex-1 min-w-0 space-y-4">
              {/* Header Card */}
              <div className="bg-white rounded-xl border border-agricole-beige p-3 sm:p-4">
                <div className="flex items-start justify-between gap-2 sm:gap-3 mb-2">
                  <div className="min-w-0">
                    <StatusBadge status={sop.status} />
                    <h1 className="text-sm sm:text-lg font-serif text-agricole-brown mt-1.5 break-words">{sop.title}</h1>
                    <p className="text-[10px] sm:text-xs text-agricole-gray-warm mt-0.5">{sop.department}</p>
                  </div>
                  <div className="text-right text-[10px] sm:text-xs text-agricole-gray-warm shrink-0">
                    <div>v<span className="font-medium text-agricole-brown">{sop.version}</span></div>
                    <div className="mt-0.5">{author?.title || '...'}</div>
                    <div className="mt-0.5">
                      {new Date(sop.updated_at).toLocaleDateString('es-MX', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </div>
                  </div>
                </div>

                {/* Approved badge with download */}
                {isApproved && (
                  <div className="mt-3 flex items-center gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                    <span className="text-xl">✅</span>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-green-800">SOP Aprobado</div>
                      <div className="text-xs text-green-600">Documento integrado con IA y listo para distribución</div>
                    </div>
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors shrink-0"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Descargar PDF
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Pipeline */}
              <div className="bg-white rounded-xl border border-agricole-beige p-4">
                <h2 className="text-xs font-semibold text-agricole-brown mb-3">Pipeline de Aprobación</h2>
                <div className="flex justify-center">
                  <ApprovalPipeline approvals={sop.approvals || []} status={sop.status} />
                </div>
              </div>

              {/* Action Panel - only show if user has action access */}
              {isReadOnly ? (
                <div className="bg-white rounded-xl border border-agricole-beige p-4">
                  <div className="flex items-center gap-2 text-agricole-gray-warm text-sm">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <span>
                      Solo consulta — Este SOP pertenece al área de <strong>{sop.department}</strong>.
                      Solo puedes agregar comentarios o aprobar SOPs de tu área ({user.department}).
                    </span>
                  </div>
                </div>
              ) : (
                <ActionPanel sop={sop} user={user} onAction={loadSOP} />
              )}

              {/* Comments - always visible */}
              <div className="bg-white rounded-xl border border-agricole-beige p-4">
                <h2 className="text-xs font-semibold text-agricole-brown mb-3">
                  Historial de Comentarios ({sop.comments?.length || 0})
                </h2>
                <CommentsList comments={sop.comments || []} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
