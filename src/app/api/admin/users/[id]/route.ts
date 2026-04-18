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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json()
  const { requesterId, title, email, role, department, departments, avatar, username, activo } = body

  if (!requesterId || !await verifyAdmin(requesterId)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const { error } = await adminClient()
    .from('users')
    .update({
      title,
      email,
      role,
      department: department || null,
      departments: departments?.length ? departments : null,
      avatar,
      username: username || null,
      activo: activo ?? true,
    })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Usuario actualizado' })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const requesterId = request.headers.get('x-requester-id') ?? ''

  if (!requesterId || !await verifyAdmin(requesterId)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  // Desactivar en lugar de eliminar
  const { error } = await adminClient()
    .from('users')
    .update({ activo: false })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: 'Usuario desactivado' })
}
