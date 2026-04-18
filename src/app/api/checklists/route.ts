import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function GET() {
  try {
    const { data: checklists, error } = await supabase
      .from('checklists')
      .select('*, checklist_items(count)')
      .order('area', { ascending: true })
      .order('title', { ascending: true })

    if (error) {
      console.error('Error fetching checklists:', error)
      return NextResponse.json({ error: 'Error al obtener checklists' }, { status: 500 })
    }

    const today = new Date().toISOString().split('T')[0]
    const checklistIds = (checklists ?? []).map((c) => c.id)

    let completions: Record<string, unknown>[] = []
    if (checklistIds.length > 0) {
      const { data: compData } = await supabase
        .from('checklist_completions')
        .select('checklist_id, completed_by, completed_at')
        .eq('date', today)
        .in('checklist_id', checklistIds)
      completions = compData ?? []
    }

    const completionMap = new Map(completions.map((c) => [c.checklist_id as string, c]))

    const result = (checklists ?? []).map((cl) => ({
      ...cl,
      item_count: cl.checklist_items?.[0]?.count ?? 0,
      today_completion: completionMap.get(cl.id) ?? null,
      checklist_items: undefined,
    }))

    return NextResponse.json(result)
  } catch (err) {
    console.error('Checklists error:', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
