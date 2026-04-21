export const DEPARTMENTS = [
  'Administración',
  'Aduana',
  'Almacén',
  'Atención al Cliente',
  'Bar Cocina del Campo',
  'Cafeteria',
  'Cajas',
  'Calidad',
  'Cocina del Campo',
  'Compras',
  'Deli',
  'Finanzas y Contabilidad',
  'Legal',
  'Logística y Almacén',
  'Mantenimiento',
  'Marketing',
  'Operaciones',
  'Otro',
  'Panaderia',
  'Producción',
  'Recursos Humanos',
  'Reposteria',
  'Seguridad e Higiene',
  'Tecnología - TI',
  'Tienda',
  'Ventas y Comercial',
  'Vitrina',
] as const

export type Department = (typeof DEPARTMENTS)[number]

// Map department names to Drive folder IDs
export const DEPARTMENT_DRIVE_FOLDERS: Record<string, string> = {
  'Administración': '1gjF3ul3nqMS4QQYrHzYwCuidqXam-aLj',
  'Aduana': '1XsoHB-_0nAKK__TVlfgd6i6zE5-sdnIr',
  'Almacén': '1uYmjLZNVjPCd3wc6IZZriZ9mZb4l8was',
  'Atención al Cliente': '1DD0aiQ_yjZC2G4FJFIR5qQLTCKSvJGl4',
  'Bar Cocina del Campo': '1J5dj1FkMWf09UwdJehtOhhCDnLlk492f',
  'Cafeteria': '1ITj6DsA_-jCJJG40zfLLzW-35SLFurOT',
  'Cajas': '1Aps5dqhS1Nsc4I6utiN6_fh4ADD-l9Xm',
  'Calidad': '1VrFFXG7Kcw92dzU15AfSOH5q45Rto3ss',
  'Cocina del Campo': '1wIdTp7dB1m8tMnbHVAGbHDp6qHnlx6GE',
  'Compras': '1XV3ePTLxiOgKEi4UGsb6CIVUc2xsWkWy',
  'Deli': '1YCLMJJenL7QO7YVD_6Xh3lBC6saEwSza',
  'Finanzas y Contabilidad': '1LJRsTtqiMdSXtYta6cbqYTKhQIpB_vPo',
  'Legal': '1VqbIky-hgHSSR9GTa0M5fVMAigjjmRWt',
  'Logística y Almacén': '1pEYBMMRR1gAVzlndDrt_ol4nsPXN3jLp',
  'Mantenimiento': '1fRgHFdeN12w2XmnogkrYPAocUe0t__j9',
  'Marketing': '1kmgk6QuxDdcVyKkbzi2tulJF1onX8Ohl',
  'Operaciones': '1_AVWzC70xL5nsbx09YPHnMNzZUez4qDN',
  'Otro': '1BN-q-5_lCNDUtfWTxAwsnlc8fUyZIoTw',
  'Panaderia': '1dPbl51sD0EVVOujjqi6eHs-sdZofWhdO',
  'Producción': '1AStPKOOpnC7ogK-o-UPKJIq1PkQdtY4F',
  'Recursos Humanos': '18Ab-S0-8e4jJ3jDi1md57vQJDeDyxKid',
  'Reposteria': '1she-chwdHOAdzpLNL6p1gMzRQJN_rjEc',
  'Seguridad e Higiene': '1sw5DA7sib3gkl9kqZzMDyGm7j3_LuoOJ',
  'Tecnología - TI': '1q_zGYLCF3qeFO5DD7674_X2Xjg_rB3mM',
  'Tienda': '1NG-KYX_PruuEdfqo6qFpN2s_RsizpXtn',
  'Ventas y Comercial': '1fvvmZlc2qce65TdLQd93VT9Ipd1JVInG',
  'Vitrina': '1ruS6gKItOcNGBa63KfKSKEQoqerQ0T5i',
}

export const DRIVE_ROOT_FOLDER = '1m058t_EDEvyoWxX0m4xJWeaVJWSr9bOS'

export const STATUS_CONFIG = {
  draft: { label: 'Borrador', color: 'bg-gray-100 text-gray-700', icon: '📝' },
  pending_review: { label: 'Por revisar', color: 'bg-agricole-amber-bg text-agricole-amber-text', icon: '🔍' },
  pending_area: { label: 'Por revisar — Gerente de Área', color: 'bg-agricole-amber-bg text-agricole-amber-text', icon: '🔍' },
  pending_ops: { label: 'Por revisar — Gerente Operaciones', color: 'bg-agricole-amber-bg text-agricole-amber-text', icon: '🔍' },
  pending_dir: { label: 'Por revisar — Dirección', color: 'bg-agricole-blue-bg text-agricole-blue-text', icon: '👁️' },
  approved: { label: 'Listo', color: 'bg-agricole-green-bg text-agricole-green-text', icon: '✅' },
  rejected: { label: 'Rechazado', color: 'bg-agricole-red-bg text-agricole-red-text', icon: '❌' },
} as const

export type SOPStatus = keyof typeof STATUS_CONFIG

// ─── Manuales DS: 4 buckets amigables ────────────────────────────────
// draft/rejected → Borrador  (necesita reedición)
// pending_*      → Por revisar
// approved       → Listo
export type StatusBucket = 'borrador' | 'por_revisar' | 'listo'

export function getStatusBucket(status: SOPStatus): StatusBucket {
  if (status === 'approved') return 'listo'
  if (status === 'draft' || status === 'rejected') return 'borrador'
  return 'por_revisar'
}

export const BUCKET_CONFIG: Record<StatusBucket, { label: string; color: string; bg: string }> = {
  listo:        { label: 'Listos',     color: '#4a6b3a', bg: '#e9eedf' },
  por_revisar:  { label: 'Por revisar',color: '#9a6d2a', bg: '#f5e9d1' },
  borrador:     { label: 'Borradores', color: '#a69e8f', bg: '#ece6d6' },
}

export const ROLE_CONFIG = {
  area_manager: { label: 'Gerente de Área', level: 1, color: '#5B7A3A' },
  ops_manager: { label: 'Gerente de Operaciones', level: 2, color: '#856404' },
  direction: { label: 'Dirección General', level: 3, color: '#004085' },
} as const

export type UserRole = keyof typeof ROLE_CONFIG

export const STATUS_BORDER_COLORS: Record<SOPStatus, string> = {
  draft: 'border-l-gray-400',
  pending_review: 'border-l-yellow-500',
  pending_area: 'border-l-yellow-500',
  pending_ops: 'border-l-yellow-500',
  pending_dir: 'border-l-blue-500',
  approved: 'border-l-green-600',
  rejected: 'border-l-red-500',
}

export interface User {
  id: string
  title: string
  email: string | null
  role: UserRole
  department: string | null
  departments: string[] | null
  avatar: string
  created_at: string
}

export interface SOP {
  id: string
  title: string
  department: Department
  status: SOPStatus
  version: string
  drive_link: string | null
  drive_doc_id: string | null
  drive_folder_id: string | null
  author_id: string
  created_at: string
  updated_at: string
  author?: User
  approvals?: Approval[]
  comments?: Comment[]
}

export interface Comment {
  id: string
  sop_id: string
  user_id: string
  text: string
  action: 'comment' | 'approve' | 'reject'
  approval_level: number
  created_at: string
  user?: User
}

export interface Approval {
  id: string
  sop_id: string
  user_id: string
  level: number
  status: 'approved' | 'rejected'
  created_at: string
  user?: User
}
