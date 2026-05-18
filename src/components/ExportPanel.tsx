import React from 'react'
import { LayerConfig } from '../types'

interface ExportPanelProps {
  layers: LayerConfig[]
  canvasWidth: number
  canvasHeight: number
}

export default function ExportPanel({ layers, canvasWidth, canvasHeight }: ExportPanelProps) {
  function renderLayerToColoredDataUrl(layer: LayerConfig): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const offscreen = document.createElement('canvas')
        offscreen.width = img.width
        offscreen.height = img.height
        const offCtx = offscreen.getContext('2d')!
        offCtx.drawImage(img, 0, 0)
        offCtx.globalCompositeOperation = 'source-in'
        offCtx.fillStyle = layer.color
        offCtx.fillRect(0, 0, offscreen.width, offscreen.height)
        resolve(offscreen.toDataURL('image/png'))
      }
      img.onerror = reject
      img.src = layer.imageData!
    })
  }

  function exportPNG() {
    const canvas = document.createElement('canvas')
    canvas.width = canvasWidth
    canvas.height = canvasHeight
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#f5f0e8'
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    const sorted = [...layers].filter((l) => l.visible && l.imageData).sort((a, b) => a.printOrder - b.printOrder)

    if (sorted.length === 0) {
      triggerDownload(canvas.toDataURL('image/png'), 'relief-print.png')
      return
    }

    let chain: Promise<void> = Promise.resolve()
    for (const layer of sorted) {
      chain = chain.then(() => {
        return new Promise<void>((resolve) => {
          const img = new Image()
          img.onload = () => {
            ctx.save()
            ctx.globalAlpha = layer.opacity
            const offscreen = document.createElement('canvas')
            offscreen.width = img.width
            offscreen.height = img.height
            const offCtx = offscreen.getContext('2d')!
            offCtx.drawImage(img, 0, 0)
            offCtx.globalCompositeOperation = 'source-in'
            offCtx.fillStyle = layer.color
            offCtx.fillRect(0, 0, offscreen.width, offscreen.height)
            ctx.drawImage(offscreen, layer.offsetX, layer.offsetY)
            ctx.restore()
            resolve()
          }
          img.src = layer.imageData!
        })
      })
    }
    chain.then(() => {
      triggerDownload(canvas.toDataURL('image/png'), 'relief-print.png')
    })
  }

  function exportSVG() {
    const sorted = [...layers].filter((l) => l.visible && l.imageData).sort((a, b) => a.printOrder - b.printOrder)

    let chain: Promise<{ dataUrl: string; layer: LayerConfig }[]> = Promise.resolve([])
    for (const layer of sorted) {
      chain = chain.then(async (results) => {
        const dataUrl = await renderLayerToColoredDataUrl(layer)
        return [...results, { dataUrl, layer }]
      })
    }

    chain.then((results) => {
      let svgParts = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth}" height="${canvasHeight}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">`
      svgParts += `<rect width="100%" height="100%" fill="#f5f0e8"/>`

      for (const { dataUrl, layer } of results) {
        svgParts += `<image href="${dataUrl}" x="${layer.offsetX}" y="${layer.offsetY}" opacity="${layer.opacity}" width="${layer.imageWidth}" height="${layer.imageHeight}"/>`
      }

      svgParts += `</svg>`
      const blob = new Blob([svgParts], { type: 'image/svg+xml' })
      const url = URL.createObjectURL(blob)
      triggerDownload(url, 'relief-print.svg')
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    })
  }

  function exportJSON() {
    const data = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      canvasWidth,
      canvasHeight,
      layers: layers.map((l) => ({
        name: l.name,
        color: l.color,
        opacity: l.opacity,
        offsetX: l.offsetX,
        offsetY: l.offsetY,
        roughness: l.roughness,
        visible: l.visible,
        printOrder: l.printOrder,
        imageWidth: l.imageWidth,
        imageHeight: l.imageHeight,
        imageData: l.imageData,
      })),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    triggerDownload(url, 'relief-print.json')
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function triggerDownload(url: string, filename: string) {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <div className="export-panel">
      <h3>导出</h3>
      <div className="export-buttons">
        <button onClick={exportPNG} className="btn">导出 PNG</button>
        <button onClick={exportSVG} className="btn">导出 SVG</button>
        <button onClick={exportJSON} className="btn">导出 JSON</button>
      </div>
    </div>
  )
}
