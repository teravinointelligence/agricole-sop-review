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
    const limit = parseInt(searchParams.get('limit') ?? '30', 10)
    const offset = parseInt(searchParams.get('offset') ?? '0', 10)

    const { data: completions, error, count } = await supabase
      .from('checklist_completions')
      .select('*, checklist_item_completions(checked, not_applicable)', { count: 'exact' })
      .eq('checklist_id', id)
      .order('date', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      console.error('Error fetching history:', error)
      return NextResponse.json({ error: 'Error al obtener historial' }, { status: 500 })
    }

    const history = (completions ?? []).map((comp) => {
      const itemComps = comp.checklist_item_completions ?? []
      const totalItems = itemComps.length
      const checkedItems = itemComps.filter(
        (ic: { checked: boolean; not_applicable: boolean }) => ic.checked || ic.not_applicable
      ).length
      return {
        id: comp.id,
        date: comp.date,
        completed_at: comp.completed_at,
        notes: comp.notes,
        total_items: totalItems,
        checked_items: checkedItems,
        percentage: totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0,
      }
    })

    return NextResponse.json({ history, total: count ?? 0 })
  } catch (err) {
    console.error('History error:', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
