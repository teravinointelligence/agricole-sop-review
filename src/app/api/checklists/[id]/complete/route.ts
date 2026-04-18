import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface ItemCompletionInput {
  item_id: string
  checked: boolean
  observation?: string
  not_applicable?: boolean
  value?: string
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { user_id, date, notes, items }: {
      user_id: string
      date: string
      notes?: string
      items: ItemCompletionInput[]
    } = body

    if (!user_id || !date || !items) {
      return NextResponse.json({ error: 'user_id, date y items son requeridos' }, { status: 400 })
    }

    const { data: completion, error: compError } = await supabase
      .from('checklist_completions')
      .upsert(
        { checklist_id: id, date, completed_by: user_id, completed_at: new Date().toISOString(), notes: notes ?? null },
        { onConflict: 'checklist_id,date' }
      )
      .select()
      .single()

    if (compError || !completion) {
      console.error('Error upserting completion:', compError)
      return NextResponse.json({ error: 'Error al guardar completado' }, { status: 500 })
    }

    await supabase.from('checklist_item_completions').delete().eq('completion_id', completion.id)

    if (items.length > 0) {
      const itemCompletions = items.map((item) => ({
        completion_id: completion.id,
        item_id: item.item_id,
        checked: item.checked,
        checked_by: item.checked ? user_id : null,
        checked_at: item.checked ? new Date().toISOString() : null,
        observation: item.observation ?? null,
        not_applicable: item.not_applicable ?? false,
        value: item.value ?? null,
      }))

      const { error: itemsError } = await supabase
        .from('checklist_item_completions')
        .insert(itemCompletions)

      if (itemsError) {
        console.error('Error inserting item completions:', itemsError)
        return NextResponse.json({ error: 'Error al guardar items' }, { status: 500 })
      }
    }

    return NextResponse.json({ message: 'Checklist guardado exitosamente', completion })
  } catch (err) {
    console.error('Complete error:', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
