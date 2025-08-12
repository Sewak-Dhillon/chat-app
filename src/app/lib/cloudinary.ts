export const uploadToCloudinary = async (
  file: File,
): Promise<{
  url: string
  publicId: string
  resourceType: string
}> => {
  const formData = new FormData()
  formData.append("file", file)

  // Use a default upload preset name or the one from env
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "chat_app_uploads"
  formData.append("upload_preset", uploadPreset)

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

  if (!cloudName) {
    throw new Error("Cloudinary cloud name is not configured")
  }

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: "POST",
    body: formData,
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(`Failed to upload file to Cloudinary: ${errorData.error?.message || "Unknown error"}`)
  }

  const data = await response.json()

  return {
    url: data.secure_url,
    publicId: data.public_id,
    resourceType: data.resource_type,
  }
}

// Helper function to get optimized image URL
export const getOptimizedImageUrl = (
  publicId: string,
  options: {
    width?: number
    height?: number
    quality?: number
    format?: string
  } = {},
) => {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const { width, height, quality = 80, format = "auto" } = options

  const transformations = [`f_${format}`, `q_${quality}`]

  if (width) transformations.push(`w_${width}`)
  if (height) transformations.push(`h_${height}`)

  const transformString = transformations.join(",")

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformString}/${publicId}`
}

// Helper function to get video thumbnail
export const getVideoThumbnail = (
  publicId: string,
  options: {
    width?: number
    height?: number
  } = {},
) => {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const { width = 300, height = 200 } = options

  return `https://res.cloudinary.com/${cloudName}/video/upload/w_${width},h_${height},c_fill,f_jpg/${publicId}.jpg`
}
