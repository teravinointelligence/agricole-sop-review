import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

async function verifyAdmin(requesterId: string): Promise<boolean> {
  const { data } = await adminClient()
    .from('users')
    .select('role')
    .eq('id', requesterId)
    .single()
  return data?.role === 'direction' || data?.role === 'ops_manager'
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json()
  const { requesterId, password } = body

  if (!requesterId || !await verifyAdmin(requesterId)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }
  if (!password || password.length < 4) {
    return NextResponse.json({ error: 'Contraseña demasiado corta (mínimo 4 caracteres)' }, { status: 400 })
  }

  const { error } = await adminClient().auth.admin.updateUserById(id, { password })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Contraseña actualizada' })
}
