'use client'

import { User } from '@/lib/constants'

interface DeptStats {
  total: number
  listos: number
  porRevisar: number
  borradores: number
}

interface Props {
  dept: string
  stats: DeptStats
  reviewer: User | null
  selected: boolean
  onClick: () => void
}

function initialsOf(text: string): string {
  const parts = text.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '·'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function LeafIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden fill="none">
      <path d="M8 14V7" stroke="#4a6b3a" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M8 9C8 9 3 7 2 2C2 2 7 2 8 7Z" fill="#4a6b3a"/>
      <path d="M8 7C8 7 13 5 14 2C14 2 9 1 8 6Z" fill="#6a8a48"/>
    </svg>
  )
}

export default function DeptCard({ dept, stats, reviewer, selected, onClick }: Props) {
  const { total, listos, porRevisar, borradores } = stats
  const complete = total > 0 && listos === total
  const pctListos      = total ? (listos / total) * 100 : 0
  const pctPorRevisar  = total ? (porRevisar / total) * 100 : 0
  const pctBorradores  = total ? (borradores / total) * 100 : 0

  // Left border color: dominant state (complete → leaf, has pending → wheat, else draft)
  const borderColor =
    complete ? '#4a6b3a' :
    porRevisar > 0 ? '#9a6d2a' :
    borradores > 0 ? '#a69e8f' :
    '#d9d2c5'

  return (
    <button
      onClick={onClick}
      className={`group relative bg-white text-left rounded-[3px] border border-agri-line px-3.5 py-3 transition-all hover:shadow-sm hover:-translate-y-[1px] ${
        selected ? 'ring-2 ring-agri-olive ring-offset-1 ring-offset-agri-paper' : ''
      }`}
      style={{ borderLeftWidth: 3, borderLeftColor: borderColor }}
    >
      {/* Top row: name + count */}
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <h3 className="font-agri-sans text-[13px] font-semibold text-agri-ink-1 leading-snug line-clamp-2 flex items-center gap-1.5">
          {dept}
          {complete && <LeafIcon size={11} />}
        </h3>
        <span className="font-agri-mono text-[11px] text-agri-ink-3 shrink-0 tabular-nums">
          {total}
        </span>
      </div>

      {/* Segmented bar */}
      <div className="flex h-[6px] rounded-[2px] overflow-hidden bg-agri-line-soft mb-2.5" aria-hidden>
        {listos > 0 && (
          <div style={{ width: `${pctListos}%`, backgroundColor: '#4a6b3a' }} />
        )}
        {porRevisar > 0 && (
          <div style={{ width: `${pctPorRevisar}%`, backgroundColor: '#c08a36' }} />
        )}
        {borradores > 0 && (
          <div style={{ width: `${pctBorradores}%`, backgroundColor: '#b4aa96' }} />
        )}
      </div>

      {/* Counters row */}
      <div className="flex items-center gap-2.5 text-[10.5px] text-agri-ink-2 font-medium font-agri-mono tabular-nums leading-tight mb-2.5 flex-wrap">
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#4a6b3a' }} />
          {listos} <span className="text-agri-ink-3 font-normal">listos</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#c08a36' }} />
          {porRevisar} <span className="text-agri-ink-3 font-normal">revisar</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#b4aa96' }} />
          {borradores} <span className="text-agri-ink-3 font-normal">borrador</span>
        </span>
      </div>

      {/* Reviewer row */}
      <div className="border-t border-agri-line-soft pt-2 flex items-center gap-2 min-h-[28px]">
        {reviewer ? (
          <>
            <span
              className="flex items-center justify-center w-6 h-6 rounded-full bg-agri-paper-alt text-[10px] font-semibold text-agri-olive-dk shrink-0"
              aria-hidden
            >
              {initialsOf(reviewer.title)}
            </span>
            <span className="text-[11px] text-agri-ink-2 font-medium truncate leading-tight">
              {reviewer.title}
            </span>
          </>
        ) : (
          <span className="text-[11px] text-agri-ink-3 italic">Sin encargado</span>
        )}
      </div>
    </button>
  )
}
