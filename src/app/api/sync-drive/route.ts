import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { listFilesInFolder } from '@/lib/google-drive'
import { DEPARTMENT_DRIVE_FOLDERS } from '@/lib/constants'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Map department to its default author user
async function getAuthorForDepartment(department: string) {
  const { data } = await supabase
    .from('users')
    .select('id')
    .eq('department', department)
    .eq('role', 'area_manager')
    .limit(1)
    .single()

  return data?.id || null
}

// Generate SOP code from filename
function generateSopCode(filename: string, department: string): string {
  // Try to extract existing code like F-OP-ALM-001
  const codeMatch = filename.match(/^[A-Z]-[A-Z]{2,}-[A-Z]{2,}-\d+/)
  if (codeMatch) return codeMatch[0]

  // Clean filename for use as title
  return filename.replace(/\.(docx?|xlsx?|pdf|gsheet|gdoc)$/i, '').trim()
}

export async function POST(req: NextRequest) {
  try {
    // Check if Google credentials are configured
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
      return NextResponse.json({
        error: 'Google Service Account no configurada',
        help: 'Configure GOOGLE_SERVICE_ACCOUNT_EMAIL y GOOGLE_PRIVATE_KEY en las variables de entorno de Vercel',
        fallback: true,
      }, { status: 400 })
    }

    const results: { department: string; added: number; updated: number; files: string[] }[] = []
    let totalAdded = 0
    let totalUpdated = 0

    // Scan each department folder
    for (const [department, folderId] of Object.entries(DEPARTMENT_DRIVE_FOLDERS)) {
      try {
        const files = await listFilesInFolder(folderId)
        const authorId = await getAuthorForDepartment(department)
        let added = 0
        let updated = 0
        const fileNames: string[] = []

        for (const file of files) {
          const title = file.name.replace(/\.(docx?|xlsx?|pdf|gsheet|gdoc)$/i, '').trim()
          const sopCode = generateSopCode(file.name, department)

          // Check if SOP already exists by drive_file_id first
          let existing: any = null
          const { data: byFileId } = await supabase
            .from('sops')
            .select('id, drive_file_id')
            .eq('drive_file_id', file.id)
            .limit(1)
            .maybeSingle()

          if (byFileId) {
            existing = byFileId
          } else {
            // Then try by title + department
            const { data: byTitle } = await supabase
              .from('sops')
              .select('id, drive_file_id')
              .eq('title', title)
              .eq('department', department)
              .limit(1)
              .maybeSingle()
            existing = byTitle
          }

          if (existing) {
            // Update existing - refresh link and modified time
            await supabase.from('sops').update({
              drive_link: file.webViewLink,
              drive_file_id: file.id,
              drive_mime_type: file.mimeType,
              updated_at: new Date().toISOString(),
            }).eq('id', existing.id)
            updated++
          } else {
            // Insert new SOP
            const { error: insertErr } = await supabase.from('sops').insert({
              title,
              department,
              status: 'pending_area',
              version: '0.1',
              author_id: authorId,
              drive_link: file.webViewLink,
              drive_file_id: file.id,
              drive_mime_type: file.mimeType,
            })
            if (insertErr) {
              fileNames.push(`⚠️ Error inserting ${file.name}: ${insertErr.message}`)
            } else {
              added++
            }
          }

          fileNames.push(file.name)
        }

        results.push({ department, added, updated, files: fileNames })
        totalAdded += added
        totalUpdated += updated
      } catch (deptErr: any) {
        results.push({ department, added: 0, updated: 0, files: [`Error: ${deptErr.message}`] })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Sincronización completada: ${totalAdded} nuevos, ${totalUpdated} actualizados`,
      totalAdded,
      totalUpdated,
      departments: results,
    })
  } catch (err: any) {
    return NextResponse.json({
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    }, { status: 500 })
  }
}
