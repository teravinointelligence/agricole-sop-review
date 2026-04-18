import { Comment, ROLE_CONFIG, UserRole } from '@/lib/constants'

export default function CommentsList({ comments }: { comments: Comment[] }) {
  if (!comments.length) {
    return <p className="text-ds-13 text-ds-text-3 font-normal">Sin comentarios aún</p>
  }

  return (
    <div className="space-y-2.5 font-ds-sans">
      {comments.map(c => {
        const roleConfig = c.user ? ROLE_CONFIG[c.user.role as UserRole] : null
        return (
          <div key={c.id} className="bg-ds-secondary rounded-ds-md p-3 border border-ds-line">
            <div className="flex flex-wrap items-start justify-between gap-1 mb-1.5">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="text-ds-13 font-medium text-ds-text-1 truncate">
                  {c.user?.avatar} {c.user?.title || 'Usuario'}
                </span>
                {roleConfig && (
                  <span
                    className="text-ds-10 px-1.5 py-0.5 rounded-ds-pill border shrink-0 font-medium"
                    style={{ borderColor: roleConfig.color, color: roleConfig.color }}
                  >
                    N{roleConfig.level}
                  </span>
                )}
                {c.action !== 'comment' && (
                  <span className={`text-ds-10 px-1.5 py-0.5 rounded-ds-pill font-medium shrink-0 ${
                    c.action === 'approve'
                      ? 'bg-ds-success-bg text-ds-success'
                      : 'bg-ds-danger-bg text-ds-danger'
                  }`}>
                    {c.action === 'approve' ? 'Aprobó' : 'Rechazó'}
                  </span>
                )}
              </div>
              <span className="text-ds-10 text-ds-text-3 font-normal shrink-0 mt-0.5">
                {new Date(c.created_at).toLocaleDateString('es-MX', {
                  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                })}
              </span>
            </div>
            <p className="text-ds-13 text-ds-text-1 font-normal">{c.text}</p>
          </div>
        )
      })}
    </div>
  )
}
