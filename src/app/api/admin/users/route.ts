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

export async function GET(request: NextRequest) {
  const requesterId = request.headers.get('x-requester-id') ?? ''
  if (!requesterId || !await verifyAdmin(requesterId)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const { data, error } = await adminClient()
    .from('users')
    .select('id, title, email, role, department, departments, avatar, username, activo, created_at')
    .order('created_at', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { requesterId, title, email, password, role, department, departments, avatar, username } = body

  if (!requesterId || !await verifyAdmin(requesterId)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }
  if (!email || !password) {
    return NextResponse.json({ error: 'Email y contraseña son requeridos' }, { status: 400 })
  }

  const supabase = adminClient()

  // Crear auth user
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (authError || !authData.user) {
    return NextResponse.json({ error: authError?.message ?? 'Error creando usuario' }, { status: 500 })
  }

  // Crear perfil público
  const { error: profileError } = await supabase.from('users').insert({
    id: authData.user.id,
    title: title || email,
    email,
    role: role || 'area_manager',
    department: department || null,
    departments: departments?.length ? departments : null,
    avatar: avatar || '👤',
    username: username || null,
    activo: true,
  })

  if (profileError) {
    await supabase.auth.admin.deleteUser(authData.user.id)
    return NextResponse.json({ error: profileError.message }, { status: 500 })
  }

  return NextResponse.json({ message: 'Usuario creado', id: authData.user.id }, { status: 201 })
}
