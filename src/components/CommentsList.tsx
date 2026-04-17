import { Comment, ROLE_CONFIG, UserRole } from '@/lib/constants'

export default function CommentsList({ comments }: { comments: Comment[] }) {
  if (!comments.length) {
    return <p className="text-sm text-agricole-gray-warm italic">Sin comentarios aún</p>
  }

  return (
    <div className="space-y-3">
      {comments.map(c => {
        const roleConfig = c.user ? ROLE_CONFIG[c.user.role as UserRole] : null
        return (
          <div key={c.id} className="bg-gray-50 rounded-lg p-3 border border-agricole-beige">
            <div className="flex flex-wrap items-start justify-between gap-1 mb-1">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="text-sm font-medium text-agricole-brown truncate">
                  {c.user?.avatar} {c.user?.title || 'Usuario'}
                </span>
                {roleConfig && (
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-full border shrink-0"
                    style={{ borderColor: roleConfig.color, color: roleConfig.color }}
                  >
                    N{roleConfig.level}
                  </span>
                )}
                {c.action !== 'comment' && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0 ${
                    c.action === 'approve' ? 'bg-agricole-green-bg text-agricole-green-text' : 'bg-agricole-red-bg text-agricole-red-text'
                  }`}>
                    {c.action === 'approve' ? 'Aprobó' : 'Rechazó'}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-agricole-gray-warm shrink-0 mt-0.5">
                {new Date(c.created_at).toLocaleDateString('es-MX', {
                  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                })}
              </span>
            </div>
            <p className="text-sm text-agricole-brown">{c.text}</p>
          </div>
        )
      })}
    </div>
  )
}
