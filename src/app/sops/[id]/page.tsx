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

  const isOwnDepartment = user.role !== 'area_manager' || user.department === sop?.department
  const isReadOnly = user.role === 'area_manager' && !isOwnDepartment
  const isApproved = sop?.status === 'approved'

  const previewUrl = sop?.drive_link ? getPreviewUrl(sop.drive_link) : null
  const pdfUrl = sop?.drive_link ? getPdfUrl(sop.drive_link) : null

  return (
    <div className="min-h-screen bg-ds-page font-ds-sans">
      <Header />

      <main className="max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-ds-13 text-ds-text-3 hover:text-ds-text-1 flex items-center gap-1.5 transition-colors font-normal"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Dashboard
          </button>
          {isReadOnly && (
            <span className="text-ds-11 px-2.5 py-1 rounded-ds-pill border border-ds-line text-ds-text-3 font-normal flex items-center gap-1.5">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Solo consulta
            </span>
          )}
        </div>

        {loading || !sop ? (
          <div className="text-center py-12 text-ds-text-3 text-ds-13">Cargando manual...</div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-5">
            {/* LEFT: Document Preview */}
            <div className="w-full lg:w-1/2 lg:shrink-0">
              <div className="bg-ds-card rounded-ds-lg border border-ds-line overflow-hidden lg:sticky lg:top-20" style={{ height: 'clamp(280px, 50vw, 600px)' }}>
                {/* Doc header bar */}
                <div className="bg-ds-secondary px-3 py-2 flex items-center justify-between gap-2 border-b border-ds-line">
                  <div className="flex items-center gap-1.5 text-ds-12 text-ds-text-2 min-w-0">
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#4A90E2">
                      <path d="M7.71 3.5L1.15 15l4.58 7.5h13.54l4.58-7.5L17.29 3.5H7.71zM14.37 5.5l4.87 8H10.5l-4.87-8h8.74z"/>
                    </svg>
                    <span className="font-medium truncate">{sop.title}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {pdfUrl && (
                      <a href={pdfUrl} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-ds-sm bg-red-600 text-white text-ds-11 font-medium hover:bg-red-700 transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        PDF
                      </a>
                    )}
                    <a href={sop.drive_link!} target="_blank" rel="noopener noreferrer"
                      className="text-ds-11 text-ds-brand hover:underline whitespace-nowrap">
                      Drive ↗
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
                  <div className="flex items-center justify-center text-ds-text-3 text-ds-13 p-8 text-center" style={{ height: 'calc(100% - 40px)' }}>
                    <div>
                      <svg className="w-10 h-10 text-ds-neutral-mid mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                      <p>Sin documento de Google Drive vinculado</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Review Panel */}
            <div className="flex-1 min-w-0 space-y-3">
              {/* Header Card */}
              <div className="bg-ds-card rounded-ds-lg border border-ds-line p-3 sm:p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <StatusBadge status={sop.status} />
                    <h1 className="text-ds-15 font-medium text-ds-text-1 mt-1.5 break-words">{sop.title}</h1>
                    <p className="text-ds-12 text-ds-text-3 font-normal mt-0.5">{sop.department}</p>
                  </div>
                  <div className="text-right text-ds-12 text-ds-text-3 shrink-0 font-normal">
                    <div>v<span className="font-ds-mono text-ds-text-2">{sop.version}</span></div>
                    <div className="mt-0.5">{author?.title || '...'}</div>
                    <div className="mt-0.5">
                      {new Date(sop.updated_at).toLocaleDateString('es-MX', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </div>
                  </div>
                </div>

                {/* Approved banner */}
                {isApproved && (
                  <div className="mt-3 flex items-center gap-3 p-3 rounded-ds-md bg-ds-success-bg border border-ds-success/30">
                    <svg className="w-4 h-4 text-ds-success shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="flex-1">
                      <div className="text-ds-13 font-medium text-ds-success">Manual listo</div>
                      <div className="text-ds-11 text-ds-success font-normal opacity-80">Documento integrado y listo para distribución</div>
                    </div>
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ds-md bg-red-600 text-white text-ds-12 font-medium hover:bg-red-700 transition-colors shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        PDF
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Pipeline */}
              <div className="bg-ds-card rounded-ds-lg border border-ds-line p-4">
                <p className="text-ds-11 font-medium text-ds-text-2 mb-3">Pipeline de Aprobación</p>
                <div className="flex justify-center">
                  <ApprovalPipeline approvals={sop.approvals || []} status={sop.status} />
                </div>
              </div>

              {/* Action Panel */}
              {isReadOnly ? (
                <div className="bg-ds-card rounded-ds-lg border border-ds-line p-4">
                  <div className="flex items-start gap-2 text-ds-text-3">
                    <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <p className="text-ds-12 font-normal">
                      Solo consulta — Este manual pertenece al área de{' '}
                      <strong className="text-ds-text-2">{sop.department}</strong>.
                      Solo puedes gestionar manuales de tu área ({user.department}).
                    </p>
                  </div>
                </div>
              ) : (
                <ActionPanel sop={sop} user={user} onAction={loadSOP} />
              )}

              {/* Comments */}
              <div className="bg-ds-card rounded-ds-lg border border-ds-line p-4">
                <p className="text-ds-11 font-medium text-ds-text-2 mb-3">
                  Historial de Comentarios ({sop.comments?.length || 0})
                </p>
                <CommentsList comments={sop.comments || []} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
