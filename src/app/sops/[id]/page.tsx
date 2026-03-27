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
  const [showPreview, setShowPreview] = useState(false)

  useEffect(() => {
    if (!user) {
      router.push('/login')
      return
    }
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

  // Build Google Drive preview URL from drive_link
  function getPreviewUrl(driveLink: string): string | null {
    // Extract doc ID from various Google Drive URL formats
    const patterns = [
      /\/d\/([a-zA-Z0-9_-]+)/,
      /id=([a-zA-Z0-9_-]+)/,
      /\/file\/d\/([a-zA-Z0-9_-]+)/,
    ]
    for (const pattern of patterns) {
      const match = driveLink.match(pattern)
      if (match) {
        return `https://drive.google.com/file/d/${match[1]}/preview`
      }
    }
    // For Google Docs
    if (driveLink.includes('/document/d/')) {
      const match = driveLink.match(/\/document\/d\/([a-zA-Z0-9_-]+)/)
      if (match) return `https://docs.google.com/document/d/${match[1]}/preview`
    }
    // For Google Sheets
    if (driveLink.includes('/spreadsheets/d/')) {
      const match = driveLink.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/)
      if (match) return `https://docs.google.com/spreadsheets/d/${match[1]}/preview`
    }
    return null
  }

  if (!user) return null

  const previewUrl = sop?.drive_link ? getPreviewUrl(sop.drive_link) : null

  return (
    <div className="min-h-screen bg-agricole-cream">
      <Header />

      <main className={`mx-auto px-4 sm:px-6 py-6 ${showPreview ? 'max-w-[1600px]' : 'max-w-4xl'}`}>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sm text-agricole-gray-warm hover:text-agricole-brown flex items-center gap-1 transition-colors"
          >
            ← Volver al Dashboard
          </button>
          {sop?.drive_link && (
            <button
              onClick={() => setShowPreview(!showPreview)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all flex items-center gap-2 ${
                showPreview
                  ? 'bg-agricole-olive text-white border-agricole-olive'
                  : 'border-agricole-beige text-agricole-brown hover:border-agricole-olive'
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {showPreview ? 'Ocultar Documento' : 'Ver Documento'}
            </button>
          )}
        </div>

        {loading || !sop ? (
          <div className="text-center py-12 text-agricole-gray-warm">Cargando SOP...</div>
        ) : (
          <div className={`${showPreview ? 'flex gap-6' : ''}`}>
            {/* Document Preview Panel (left) */}
            {showPreview && (
              <div className="w-1/2 shrink-0 animate-fade-up">
                <div className="bg-white rounded-xl border border-agricole-beige overflow-hidden sticky top-20" style={{ height: 'calc(100vh - 120px)' }}>
                  <div className="bg-agricole-beige/50 px-4 py-2 flex items-center justify-between border-b border-agricole-beige">
                    <div className="flex items-center gap-2 text-xs text-agricole-brown">
                      <svg className="w-4 h-4 text-agricole-drive-blue" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7.71 3.5L1.15 15l4.58 7.5h13.54l4.58-7.5L17.29 3.5H7.71zM14.37 5.5l4.87 8H10.5l-4.87-8h8.74z"/>
                      </svg>
                      <span className="font-medium truncate">{sop.title}</span>
                    </div>
                    <a
                      href={sop.drive_link!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-agricole-drive-blue hover:underline shrink-0"
                    >
                      Abrir en Drive ↗
                    </a>
                  </div>
                  {previewUrl ? (
                    <iframe
                      src={previewUrl}
                      className="w-full border-0"
                      style={{ height: 'calc(100% - 40px)' }}
                      allow="autoplay"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-agricole-gray-warm text-sm p-8 text-center">
                      <div>
                        <div className="text-4xl mb-4">📄</div>
                        <p>No se puede previsualizar este documento.</p>
                        <a
                          href={sop.drive_link!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-lg bg-agricole-drive-blue text-white text-sm hover:bg-blue-600 transition-colors"
                        >
                          Abrir en Google Drive
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Right Panel (or full width) */}
            <div className={`${showPreview ? 'flex-1 min-w-0' : ''} space-y-6 animate-fade-up`}>
              {/* Header Card */}
              <div className="bg-white rounded-xl border border-agricole-beige p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <StatusBadge status={sop.status} />
                    <h1 className={`font-serif text-agricole-brown mt-2 ${showPreview ? 'text-lg' : 'text-2xl'}`}>{sop.title}</h1>
                    <p className="text-sm text-agricole-gray-warm mt-1">{sop.department}</p>
                  </div>
                  <div className="text-right text-sm text-agricole-gray-warm shrink-0">
                    <div>v<span className="font-medium text-agricole-brown">{sop.version}</span></div>
                    <div className="mt-1 text-xs">{author?.title || '...'}</div>
                    <div className="mt-1 text-xs">
                      {new Date(sop.updated_at).toLocaleDateString('es-MX', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </div>
                  </div>
                </div>

                {/* Drive buttons */}
                {!showPreview && sop.drive_link && (
                  <div className="flex gap-2">
                    <a
                      href={sop.drive_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-agricole-drive-blue text-white text-sm font-medium hover:bg-blue-600 transition-colors"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7.71 3.5L1.15 15l4.58 7.5h13.54l4.58-7.5L17.29 3.5H7.71zM14.37 5.5l4.87 8H10.5l-4.87-8h8.74z"/>
                      </svg>
                      Abrir en Google Drive
                    </a>
                  </div>
                )}
                {!sop.drive_link && (
                  <p className="text-sm text-agricole-gray-warm italic">Sin documento vinculado</p>
                )}
              </div>

              {/* Pipeline */}
              <div className="bg-white rounded-xl border border-agricole-beige p-5">
                <h2 className="text-xs font-semibold text-agricole-brown mb-3">Pipeline de Aprobación</h2>
                <div className="flex justify-center">
                  <ApprovalPipeline approvals={sop.approvals || []} status={sop.status} />
                </div>
              </div>

              {/* Action Panel */}
              <ActionPanel sop={sop} user={user} onAction={loadSOP} />

              {/* Comments */}
              <div className="bg-white rounded-xl border border-agricole-beige p-5">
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
