export interface CreatedApplication {
  id: string
  uploadToken: string
  resumeUpload: 'blob' | 'direct'
}

function extension(fileName: string): '.pdf' | '.doc' | '.docx' {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.pdf')) return '.pdf'
  if (lower.endsWith('.docx')) return '.docx'
  return '.doc'
}

export async function uploadResume(file: File, created: CreatedApplication): Promise<void> {
  const ext = extension(file.name)
  if (created.resumeUpload === 'blob') {
    const { upload } = await import('@vercel/blob/client')
    await upload(`applications/${created.id}/resume${ext}`, file, {
      access: 'private',
      handleUploadUrl: '/api/blob-upload',
      clientPayload: JSON.stringify({ id: created.id, uploadToken: created.uploadToken }),
      contentType: file.type || undefined,
    })
    return
  }

  const response = await fetch(`/api/applications/${created.id}/resume`, {
    method: 'PUT',
    headers: {
      'x-upload-token': created.uploadToken,
      'content-type': file.type || 'application/octet-stream',
    },
    body: file,
  })
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string }
    throw new Error(result.error || 'Could not upload the resume')
  }
}

export async function discardApplication(created: CreatedApplication): Promise<void> {
  await fetch(`/api/applications/${created.id}`, {
    method: 'DELETE',
    headers: { 'x-upload-token': created.uploadToken },
  }).catch(() => {})
}
