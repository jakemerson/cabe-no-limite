export const formats = {
  jpg: { label: 'JPG', mime: 'image/jpeg' },
  png: { label: 'PNG', mime: 'image/png' },
  webp: { label: 'WebP', mime: 'image/webp' },
} as const

export type ImageFormat = keyof typeof formats
export type SizeUnit = 'KB' | 'MB'

interface Dimensions {
  width: number
  height: number
}

export type Encoder = (width: number, height: number, quality?: number) => Promise<Blob>

export interface OpenImage extends Dimensions {
  image: HTMLImageElement
  format: ImageFormat
  file: File
  url: string
}

interface Conversion extends Dimensions {
  blob: Blob
}

export function parseLimit(value: string, unit: SizeUnit): number | null {
  const input = value.trim()
  if (input === '') return null

  const invalidLimit = 'Digite um limite positivo em KB ou MB.'
  if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(input)) throw new Error(invalidLimit)

  const places = unit === 'KB' ? 3 : 6
  const [whole, fraction = ''] = input.split(/[.,]/)
  const bytes = Number(whole + fraction.slice(0, places).padEnd(places, '0'))
  if (!Number.isSafeInteger(bytes) || bytes < 1) throw new Error(invalidLimit)

  return bytes
}

export async function fitImage(
  original: Dimensions,
  format: ImageFormat,
  limit: number | null,
  encode: Encoder,
): Promise<Conversion> {
  const { mime, label } = formats[format]
  const lossy = format !== 'png'
  const longest = Math.max(original.width, original.height)
  let length = longest

  while (true) {
    const scale = length / longest
    const width = Math.max(1, Math.round(original.width * scale))
    const height = Math.max(1, Math.round(original.height * scale))

    async function encodeAt(quality?: number) {
      const blob = await encode(width, height, quality)
      if (blob.type !== mime) throw new Error(`Seu navegador não consegue gerar ${label}.`)
      return { blob, width, height }
    }

    const maximum = await encodeAt(lossy ? 1 : undefined)
    if (limit === null || maximum.blob.size <= limit) return maximum

    let smallest = maximum
    if (lossy) {
      let low = length === 1 ? 0 : 0.45
      let high = 1
      smallest = await encodeAt(low)

      if (smallest.blob.size <= limit) {
        let best = smallest
        for (let step = 0; step < 7; step++) {
          const quality = (low + high) / 2
          const candidate = await encodeAt(quality)
          if (candidate.blob.size <= limit) {
            low = quality
            best = candidate
          } else {
            high = quality
          }
        }
        return best
      }
    }

    if (length === 1) throw new Error('Aumente o limite ou escolha outro formato.')
    // Estimate the next resolution from the ratio of available bytes to encoded bytes.
    const shrink = Math.min(0.9, Math.max(0.5, Math.sqrt(limit / smallest.blob.size)))
    length = Math.max(1, Math.floor(length * shrink))
  }
}

export async function openImage(file: File): Promise<OpenImage> {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  let format: ImageFormat
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte)) {
    format = 'png'
  } else if (header[0] === 255 && header[1] === 216 && header[2] === 255) {
    format = 'jpg'
  } else if (
    String.fromCharCode(...header.subarray(0, 4)) === 'RIFF' &&
    String.fromCharCode(...header.subarray(8, 12)) === 'WEBP'
  ) {
    format = 'webp'
  } else {
    throw new Error('Escolha uma imagem JPG, PNG ou WebP.')
  }

  const url = URL.createObjectURL(file.slice(0, file.size, formats[format].mime))
  const image = new Image()
  image.src = url

  try {
    await image.decode()
    return { file, image, format, url, width: image.naturalWidth, height: image.naturalHeight }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('Não foi possível abrir a imagem. Escolha outro arquivo.')
  }
}

export async function convertImage(source: OpenImage, format: ImageFormat, limit: number | null) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { alpha: format !== 'jpg' })
  if (!context) throw new Error('Não foi possível preparar a conversão neste navegador.')

  let renderedWidth = 0
  let renderedHeight = 0
  const encode: Encoder = (width, height, quality) => {
    if (renderedWidth !== width || renderedHeight !== height) {
      canvas.width = width
      canvas.height = height
      context.imageSmoothingQuality = 'high'
      if (format === 'jpg') {
        context.fillStyle = '#fff'
        context.fillRect(0, 0, width, height)
      }
      context.drawImage(source.image, 0, 0, width, height)
      renderedWidth = width
      renderedHeight = height
    }

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob?.size) resolve(blob)
        else reject(new Error('Não foi possível gerar a imagem. Tente uma imagem menor.'))
      }, formats[format].mime, quality)
    })
  }

  try {
    return await fitImage(source, format, limit, encode)
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}
