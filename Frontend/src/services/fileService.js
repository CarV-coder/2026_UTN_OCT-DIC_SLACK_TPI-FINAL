import { apiRequest } from './apiClient'

export const MAX_UPLOAD_FILES = 5
export const MAX_UPLOAD_FILE_SIZE_BYTES = 25 * 1024 * 1024

const ALLOWED_MIME_EXTENSIONS = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'text/plain': ['.txt'],
  'application/zip': ['.zip'],
  'application/x-zip-compressed': ['.zip'],
  'video/mp4': ['.mp4'],
  'video/webm': ['.webm'],
  'video/quicktime': ['.mov']
}

function isAllowedFile(file) {
  const allowedExtensions = ALLOWED_MIME_EXTENSIONS[file.type]
  if (!allowedExtensions) return false
  const match = /\.([^.]+)$/.exec(file.name || '')
  if (!match) return true
  return allowedExtensions.includes(`.${match[1].toLowerCase()}`)
}

async function requestUploadSignature(file, signal) {
  const response = await apiRequest('/api/files/signature', {
    method: 'POST',
    signal,
    body: {
      file_name: file.name,
      file_type: file.type
    }
  })

  return response?.data
}

async function uploadFileDirect(file, signal) {
  if (!file.type) {
    throw new Error(`No se pudo determinar el tipo de "${file.name}"`)
  }

  if (file.size > MAX_UPLOAD_FILE_SIZE_BYTES) {
    throw new Error(`"${file.name}" supera el tamaño máximo permitido (25 MB)`)
  }

  const signature = await requestUploadSignature(file, signal)
  if (!signature?.upload_url) {
    throw new Error('No se pudo preparar la subida del archivo')
  }

  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', signature.api_key)
  formData.append('timestamp', String(signature.timestamp))
  formData.append('signature', signature.signature)
  formData.append('public_id', signature.public_id)

  const uploadResponse = await fetch(signature.upload_url, {
    method: 'POST',
    body: formData,
    signal
  })

  let uploadResult = null
  try {
    uploadResult = await uploadResponse.json()
  } catch {
    uploadResult = null
  }

  if (!uploadResponse.ok || !uploadResult?.secure_url) {
    throw new Error(
      uploadResult?.error?.message ||
      'No se pudo subir el archivo a Cloudinary'
    )
  }

  return {
    url: uploadResult.secure_url,
    name: file.name,
    type: file.type,
    format: uploadResult.format,
    size: uploadResult.bytes,
    publicId: uploadResult.public_id,
    resourceType: uploadResult.resource_type
  }
}

/**
 * Sube archivos directo a Cloudinary usando una firma del backend.
 * Devuelve los metadatos de adjunto listos para enviar al crear un mensaje.
 */
export async function uploadFilesDirect(files = [], signal) {
  const fileList = Array.from(files)

  if (fileList.length === 0) {
    return []
  }

  if (fileList.length > MAX_UPLOAD_FILES) {
    throw new Error(`No puedes adjuntar más de ${MAX_UPLOAD_FILES} archivos por mensaje`)
  }

  for (const file of fileList) {
    if (!isAllowedFile(file)) {
      throw new Error(`El tipo de archivo de "${file.name}" no está permitido`)
    }
    if (file.size > MAX_UPLOAD_FILE_SIZE_BYTES) {
      throw new Error(`"${file.name}" supera el tamaño máximo permitido (25 MB)`)
    }
  }

  const results = await Promise.allSettled(
    fileList.map((file) => uploadFileDirect(file, signal))
  )

  const failed = results.find((result) => result.status === 'rejected')
  if (failed) {
    throw failed.reason
  }

  return results.map((result) => result.value)
}
