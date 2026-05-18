import type { PrintLayer, PrintScheme, GlobalSettings } from './types'

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}

export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function applyColorToImage(
  srcImg: HTMLImageElement,
  color: string,
  opacity: number,
  roughness: number,
  noiseSeed: number,
  width: number,
  height: number
): HTMLCanvasElement {
  const tempCanvas = document.createElement('canvas')
  tempCanvas.width = width
  tempCanvas.height = height
  const tctx = tempCanvas.getContext('2d')!
  tctx.globalAlpha = opacity
  tctx.drawImage(srcImg, 0, 0, width, height)
  tctx.globalCompositeOperation = 'source-in'
  tctx.fillStyle = color
  tctx.fillRect(0, 0, width, height)
  tctx.globalCompositeOperation = 'source-over'

  if (roughness > 0) {
    const imageData = tctx.getImageData(0, 0, width, height)
    const data = imageData.data
    const rand = mulberry32(noiseSeed)
    const rough = roughness * 255

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4
        const edge = data[idx + 3]
        if (edge > 0 && edge < 255) {
          const noise = (rand() - 0.5) * rough
          data[idx + 3] = Math.max(0, Math.min(255, edge + noise))
        } else if (edge === 0) {
          const neighbors = [
            data[((y - 1) * width + x) * 4 + 3] || 0,
            data[((y + 1) * width + x) * 4 + 3] || 0,
            data[(y * width + (x - 1)) * 4 + 3] || 0,
            data[(y * width + (x + 1)) * 4 + 3] || 0,
          ]
          const maxN = Math.max(...neighbors)
          if (maxN > 0 && rand() < roughness * 0.3) {
            const noise = (rand() - 0.5) * rough
            data[idx + 3] = Math.max(0, Math.min(255, maxN * 0.5 + noise))
          }
        } else {
          if (rand() < roughness * 0.15) {
            const noise = (rand() - 0.5) * rough * 0.5
            data[idx + 3] = Math.max(0, Math.min(255, edge + noise))
          }
        }
      }
    }

    tctx.putImageData(imageData, 0, 0)
  }

  return tempCanvas
}

export function renderLayerToCanvas(
  ctx: CanvasRenderingContext2D,
  layer: PrintLayer,
  width: number,
  height: number,
  imgEl?: HTMLImageElement
): void {
  if (!layer.visible || !layer.imageDataUrl) return

  if (!imgEl) {
    imgEl = new Image()
    imgEl.crossOrigin = 'anonymous'
    imgEl.src = layer.imageDataUrl
    return
  }

  const colored = applyColorToImage(
    imgEl,
    layer.color,
    layer.opacity,
    layer.roughness,
    layer.noiseSeed,
    width,
    height
  )

  ctx.save()
  ctx.translate(layer.offsetX, layer.offsetY)
  ctx.drawImage(colored, 0, 0)
  ctx.restore()
}

function drawLayersOntoCanvas(
  ctx: CanvasRenderingContext2D,
  layers: PrintLayer[],
  width: number,
  height: number,
  loadedImgs: Map<string, HTMLImageElement>
): void {
  const sorted = [...layers].sort((a, b) => a.order - b.order)
  for (const layer of sorted) {
    if (!layer.visible || !layer.imageDataUrl) continue
    const img = loadedImgs.get(layer.id)
    if (!img) continue
    const colored = applyColorToImage(
      img,
      layer.color,
      layer.opacity,
      layer.roughness,
      layer.noiseSeed,
      width,
      height
    )
    ctx.save()
    ctx.translate(layer.offsetX, layer.offsetY)
    ctx.drawImage(colored, 0, 0)
    ctx.restore()
  }
}

function preloadImages(
  layers: PrintLayer[]
): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>()
  const promises = layers
    .filter((l) => l.visible && l.imageDataUrl)
    .map(
      (l) =>
        new Promise<void>((resolve) => {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.onload = () => {
            map.set(l.id, img)
            resolve()
          }
          img.onerror = () => resolve()
          img.src = l.imageDataUrl
        })
    )
  return Promise.all(promises).then(() => map)
}

export async function exportToPng(
  layers: PrintLayer[],
  settings: GlobalSettings
): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = settings.canvasWidth
  canvas.height = settings.canvasHeight
  const ctx = canvas.getContext('2d')!
  const loaded = await preloadImages(layers)
  drawLayersOntoCanvas(ctx, layers, settings.canvasWidth, settings.canvasHeight, loaded)
  return canvas.toDataURL('image/png')
}

export async function exportToSvg(
  layers: PrintLayer[],
  settings: GlobalSettings
): Promise<string> {
  const sorted = [...layers].sort((a, b) => a.order - b.order)
  let defs = ''
  let content = ''
  let filterId = 0

  for (const layer of sorted) {
    if (!layer.visible || !layer.imageDataUrl) continue
    const color = layer.color
    const hex = color.replace('#', '')
    const r = parseInt(hex.substring(0, 2), 16)
    const g = parseInt(hex.substring(2, 4), 16)
    const b = parseInt(hex.substring(4, 6), 16)
    const fid = `tint-${filterId++}`
    defs += `  <filter id="${fid}"><feColorMatrix type="matrix" values="0 0 0 0 ${r / 255}  0 0 0 0 ${g / 255}  0 0 0 0 ${b / 255}  0 0 0 ${layer.opacity} 0"/></filter>\n`
    content += `  <image href="${layer.imageDataUrl}" x="${layer.offsetX}" y="${layer.offsetY}" width="${settings.canvasWidth}" height="${settings.canvasHeight}" filter="url(#${fid})" />\n`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${settings.canvasWidth}" height="${settings.canvasHeight}" viewBox="0 0 ${settings.canvasWidth} ${settings.canvasHeight}">\n<defs>\n${defs}</defs>\n${content}</svg>`
}



export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}

const STORAGE_KEY = 'relief-print-layer-studio-schemes'

export function saveSchemesToStorage(schemes: PrintScheme[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(schemes))
}

export function loadSchemesFromStorage(): PrintScheme[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as PrintScheme[]
  } catch {
    return []
  }
}
