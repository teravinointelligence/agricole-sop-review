import { google } from 'googleapis'

/**
 * Google Drive integration using Service Account
 *
 * Required env vars:
 * - GOOGLE_SERVICE_ACCOUNT_EMAIL: service account email
 * - GOOGLE_PRIVATE_KEY: private key (PEM format, with \n escaped)
 *
 * The Drive folder must be shared with the service account email
 */
export function getDriveClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!email || !key) {
    throw new Error('Google Service Account credentials not configured. Set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY env vars.')
  }

  const auth = new google.auth.JWT({
    email,
    key,
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
  })

  return google.drive({ version: 'v3', auth })
}

export interface DriveFile {
  id: string
  name: string
  mimeType: string
  webViewLink: string
  modifiedTime: string
  exportLinks?: Record<string, string>
}

/**
 * List all files (non-folder) inside a Drive folder
 */
export async function listFilesInFolder(folderId: string): Promise<DriveFile[]> {
  const drive = getDriveClient()
  const files: DriveFile[] = []
  let pageToken: string | undefined

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
      fields: 'nextPageToken, files(id, name, mimeType, webViewLink, modifiedTime, exportLinks)',
      pageSize: 100,
      pageToken,
    })

    if (res.data.files) {
      for (const f of res.data.files) {
        files.push({
          id: f.id!,
          name: f.name!,
          mimeType: f.mimeType!,
          webViewLink: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
          modifiedTime: f.modifiedTime!,
          exportLinks: f.exportLinks as Record<string, string> | undefined,
        })
      }
    }

    pageToken = res.data.nextPageToken ?? undefined
  } while (pageToken)

  return files
}

/**
 * List all subfolders inside a Drive folder
 */
export async function listSubfolders(folderId: string): Promise<{ id: string; name: string }[]> {
  const drive = getDriveClient()
  const folders: { id: string; name: string }[] = []
  let pageToken: string | undefined

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder'`,
      fields: 'nextPageToken, files(id, name)',
      pageSize: 100,
      pageToken,
    })

    if (res.data.files) {
      for (const f of res.data.files) {
        folders.push({ id: f.id!, name: f.name! })
      }
    }

    pageToken = res.data.nextPageToken ?? undefined
  } while (pageToken)

  return folders
}

/**
 * Get the PDF export URL for a Google Doc/Sheet
 */
export function getExportPdfUrl(fileId: string, mimeType: string): string | null {
  if (mimeType === 'application/vnd.google-apps.document') {
    return `https://docs.google.com/document/d/${fileId}/export?format=pdf`
  }
  if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    return `https://docs.google.com/spreadsheets/d/${fileId}/export?format=pdf`
  }
  if (mimeType === 'application/pdf') {
    return `https://drive.google.com/uc?export=download&id=${fileId}`
  }
  return null
}
