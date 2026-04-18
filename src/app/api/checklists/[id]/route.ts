import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

    const { data: checklist, error } = await supabase
      .from('checklists')
      .select('*, checklist_items(*)')
      .eq('id', id)
      .single()

    if (error || !checklist) {
      return NextResponse.json({ error: 'Checklist no encontrado' }, { status: 404 })
    }

    if (checklist.checklist_items) {
      checklist.checklist_items.sort(
        (a: { item_order: number }, b: { item_order: number }) => a.item_order - b.item_order
      )
    }

    const { data: completion } = await supabase
      .from('checklist_completions')
      .select('*, checklist_item_completions(*)')
      .eq('checklist_id', id)
      .eq('date', date)
      .single()

    return NextResponse.json({
      ...checklist,
      items: checklist.checklist_items,
      checklist_items: undefined,
      today_completion: completion ?? null,
    })
  } catch (err) {
    console.error('Checklist detail error:', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
