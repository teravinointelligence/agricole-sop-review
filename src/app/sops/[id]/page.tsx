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
      // Sort comments by date
      data.comments = (data.comments || []).sort(
        (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )

      // Fetch approvals with user info
      if (data.approvals?.length) {
        const userIds = data.approvals.map((a: any) => a.user_id)
        const { data: approvalUsers } = await supabase.from('users').select('*').in('id', userIds)
        data.approvals = data.approvals.map((a: any) => ({
          ...a,
          user: approvalUsers?.find(u => u.id === a.user_id),
        }))
      }

      setSop(data)

      // Fetch author
      const { data: authorData } = await supabase.from('users').select('*').eq('id', data.author_id).single()
      setAuthor(authorData)
    }
    setLoading(false)
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-agricole-cream">
      <Header />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <button
          onClick={() => router.push('/dashboard')}
          className="text-sm text-agricole-gray-warm hover:text-agricole-brown mb-4 flex items-center gap-1 transition-colors"
        >
          ← Volver al Dashboard
        </button>

        {loading || !sop ? (
          <div className="text-center py-12 text-agricole-gray-warm">Cargando SOP...</div>
        ) : (
          <div className="space-y-6 animate-fade-up">
            {/* Header */}
            <div className="bg-white rounded-xl border border-agricole-beige p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <StatusBadge status={sop.status} />
                  <h1 className="text-2xl font-serif text-agricole-brown mt-2">{sop.title}</h1>
                  <p className="text-sm text-agricole-gray-warm mt-1">{sop.department}</p>
                </div>
                <div className="text-right text-sm text-agricole-gray-warm shrink-0">
                  <div>Versión <span className="font-medium text-agricole-brown">{sop.version}</span></div>
                  <div className="mt-1">Autor: <span className="font-medium text-agricole-brown">{author?.title || '...'}</span></div>
                  <div className="mt-1 text-xs">
                    Actualizado: {new Date(sop.updated_at).toLocaleDateString('es-MX', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </div>
                </div>
              </div>

              {/* Google Drive Link */}
              {sop.drive_link ? (
                <a
                  href={sop.drive_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-agricole-drive-blue text-white text-sm font-medium hover:bg-blue-600 transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7.71 3.5L1.15 15l4.58 7.5h13.54l4.58-7.5L17.29 3.5H7.71zM14.37 5.5l4.87 8H10.5l-4.87-8h8.74zM5.04 14.5L9.91 6.5l2.94 4.82L7.71 20H3.54l1.5-5.5zm9.32 5.5l4.87-8h2.73l-4.57 7.5-.03.5h-3z"/>
                  </svg>
                  Abrir en Google Drive
                </a>
              ) : (
                <p className="text-sm text-agricole-gray-warm italic">Sin documento de Google Drive vinculado</p>
              )}
            </div>

            {/* Approval Pipeline */}
            <div className="bg-white rounded-xl border border-agricole-beige p-6">
              <h2 className="text-sm font-semibold text-agricole-brown mb-4">Pipeline de Aprobación</h2>
              <div className="flex justify-center">
                <ApprovalPipeline approvals={sop.approvals || []} status={sop.status} />
              </div>
            </div>

            {/* Action Panel */}
            <ActionPanel sop={sop} user={user} onAction={loadSOP} />

            {/* Comments */}
            <div className="bg-white rounded-xl border border-agricole-beige p-6">
              <h2 className="text-sm font-semibold text-agricole-brown mb-4">
                Historial de Comentarios ({sop.comments?.length || 0})
              </h2>
              <CommentsList comments={sop.comments || []} />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
