import React, { useRef, useEffect, useState, useCallback } from 'react'
import { LayerConfig, GuideLine } from '../types'

interface PrintCanvasProps {
  layers: LayerConfig[]
  guides: GuideLine[]
  showGuides: boolean
  zoom: number
  onLayerOffsetChange: (id: string, offsetX: number, offsetY: number) => void
  onAddGuide: (guide: GuideLine) => void
  onRemoveGuide: (id: string) => void
}

interface DragState {
  layerId: string
  startX: number
  startY: number
  startOffsetX: number
  startOffsetY: number
}

interface MagnifierState {
  visible: boolean
  x: number
  y: number
}

export default function PrintCanvas({
  layers,
  guides,
  showGuides,
  zoom,
  onLayerOffsetChange,
  onAddGuide,
  onRemoveGuide,
}: PrintCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map())
  const [magnifier, setMagnifier] = useState<MagnifierState>({ visible: false, x: 0, y: 0 })
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 })
  const animFrameRef = useRef<number>(0)
  const dirtyRef = useRef(true)

  const visibleLayers = layers.filter((l) => l.visible && l.imageData)

  useEffect(() => {
    const newMap = new Map<string, HTMLImageElement>()
    let loadCount = 0
    const totalToLoad = visibleLayers.length

    if (totalToLoad === 0) {
      imagesRef.current = newMap
      dirtyRef.current = true
      return
    }

    visibleLayers.forEach((layer) => {
      if (!layer.imageData) return
      const img = new Image()
      img.onload = () => {
        newMap.set(layer.id, img)
        loadCount++
        if (loadCount === totalToLoad) {
          imagesRef.current = newMap
          dirtyRef.current = true
        }
      }
      img.src = layer.imageData
    })
  }, [visibleLayers.map((l) => l.id).join(','), visibleLayers.map((l) => l.imageData).join('|')])

  useEffect(() => {
    const maxW = Math.max(800, ...layers.filter((l) => l.imageWidth).map((l) => l.imageWidth))
    const maxH = Math.max(600, ...layers.filter((l) => l.imageHeight).map((l) => l.imageHeight))
    setCanvasSize({ width: maxW, height: maxH })
  }, [layers])

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#f5f0e8'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.save()
    ctx.scale(zoom, zoom)

    const sorted = [...visibleLayers].sort((a, b) => a.printOrder - b.printOrder)
    for (const layer of sorted) {
      const img = imagesRef.current.get(layer.id)
      if (!img) continue

      ctx.save()
      ctx.globalAlpha = layer.opacity

      const ox = layer.offsetX
      const oy = layer.offsetY

      if (layer.roughness > 0) {
        applyRoughnessFilter(ctx, img, ox, oy, layer.color, layer.roughness)
      } else {
        const offscreen = document.createElement('canvas')
        offscreen.width = img.width
        offscreen.height = img.height
        const offCtx = offscreen.getContext('2d')!
        offCtx.drawImage(img, 0, 0)
        offCtx.globalCompositeOperation = 'source-in'
        offCtx.fillStyle = layer.color
        offCtx.fillRect(0, 0, offscreen.width, offscreen.height)
        ctx.drawImage(offscreen, ox, oy)
      }

      ctx.restore()
    }

    if (showGuides) {
      ctx.save()
      ctx.strokeStyle = '#00bfff'
      ctx.lineWidth = 1 / zoom
      ctx.setLineDash([6 / zoom, 4 / zoom])
      for (const g of guides) {
        ctx.beginPath()
        if (g.orientation === 'horizontal') {
          ctx.moveTo(0, g.position)
          ctx.lineTo(canvas.width / zoom, g.position)
        } else {
          ctx.moveTo(g.position, 0)
          ctx.lineTo(g.position, canvas.height / zoom)
        }
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.restore()
    }

    ctx.restore()
  }, [visibleLayers, guides, showGuides, zoom])

  useEffect(() => {
    const frame = () => {
      if (dirtyRef.current) {
        drawCanvas()
        dirtyRef.current = false
      }
      animFrameRef.current = requestAnimationFrame(frame)
    }
    animFrameRef.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(animFrameRef.current)
  }, [drawCanvas])

  useEffect(() => {
    dirtyRef.current = true
  }, [layers, guides, showGuides, zoom])

  function applyRoughnessFilter(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    ox: number,
    oy: number,
    color: string,
    roughness: number
  ) {
    const w = img.width
    const h = img.height
    const offscreen = document.createElement('canvas')
    offscreen.width = w
    offscreen.height = h
    const offCtx = offscreen.getContext('2d')!
    offCtx.drawImage(img, 0, 0)
    offCtx.globalCompositeOperation = 'source-in'
    offCtx.fillStyle = color
    offCtx.fillRect(0, 0, w, h)

    const imageData = offCtx.getImageData(0, 0, w, h)
    const data = imageData.data
    const iterations = Math.floor(roughness * 2)
    for (let i = 0; i < iterations; i++) {
      const x = Math.floor(Math.random() * w)
      const y = Math.floor(Math.random() * h)
      const dx = Math.floor((Math.random() - 0.5) * roughness * 1.5)
      const dy = Math.floor((Math.random() - 0.5) * roughness * 1.5)
      const nx = Math.min(w - 1, Math.max(0, x + dx))
      const ny = Math.min(h - 1, Math.max(0, y + dy))
      const srcIdx = (y * w + x) * 4
      const dstIdx = (ny * w + nx) * 4
      const srcA = data[srcIdx + 3]
      if (srcA > 0) {
        const scatter = Math.random() * roughness * 0.5
        data[dstIdx] = Math.min(255, data[dstIdx] + scatter * 10)
        data[dstIdx + 1] = Math.min(255, data[dstIdx + 1] + scatter * 5)
        data[dstIdx + 2] = Math.min(255, data[dstIdx + 2] + scatter * 3)
        data[dstIdx + 3] = Math.min(255, data[dstIdx + 3] + scatter * 15)
      }
    }
    offCtx.putImageData(imageData, 0, 0)

    const sx = ox + (Math.random() - 0.5) * roughness * 0.3
    const sy = oy + (Math.random() - 0.5) * roughness * 0.3
    ctx.drawImage(offscreen, sx, sy)
  }

  function handleMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / zoom
    const y = (e.clientY - rect.top) / zoom

    const sorted = [...visibleLayers].sort((a, b) => b.printOrder - a.printOrder)
    for (const layer of sorted) {
      const img = imagesRef.current.get(layer.id)
      if (!img) continue
      const lx = layer.offsetX
      const ly = layer.offsetY
      if (x >= lx && x <= lx + img.width && y >= ly && y <= ly + img.height) {
        dragRef.current = {
          layerId: layer.id,
          startX: e.clientX,
          startY: e.clientY,
          startOffsetX: layer.offsetX,
          startOffsetY: layer.offsetY,
        }
        return
      }
    }
  }

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (dragRef.current) {
      const dx = (e.clientX - dragRef.current.startX) / zoom
      const dy = (e.clientY - dragRef.current.startY) / zoom
      onLayerOffsetChange(
        dragRef.current.layerId,
        Math.round(dragRef.current.startOffsetX + dx),
        Math.round(dragRef.current.startOffsetY + dy)
      )
    }
  }

  function handleMouseUp() {
    dragRef.current = null
  }

  function handleContextMenu(e: React.MouseEvent<HTMLCanvasElement>) {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / zoom
    const y = (e.clientY - rect.top) / zoom

    const isOnGuide = guides.find((g) => {
      if (g.orientation === 'horizontal') return Math.abs(g.position - y) < 5
      return Math.abs(g.position - x) < 5
    })

    if (isOnGuide) {
      onRemoveGuide(isOnGuide.id)
    } else {
      const orientation = e.shiftKey ? 'horizontal' : 'vertical'
      const position = orientation === 'horizontal' ? y : x
      onAddGuide({
        id: crypto.randomUUID(),
        orientation,
        position: Math.round(position),
      })
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLCanvasElement>) {
    if (e.altKey || e.ctrlKey) {
      e.preventDefault()
      setMagnifier((prev) => {
        if (prev.visible) return prev
        const canvas = canvasRef.current
        if (!canvas) return prev
        const rect = canvas.getBoundingClientRect()
        return {
          visible: true,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        }
      })
      setTimeout(() => setMagnifier((prev) => ({ ...prev, visible: false })), 1500)
    }
  }

  const magnifierCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!magnifier.visible) return
    const magCanvas = magnifierCanvasRef.current
    const mainCanvas = canvasRef.current
    if (!magCanvas || !mainCanvas) return

    const magCtx = magCanvas.getContext('2d')
    if (!magCtx) return

    const magSize = 160
    const magZoom = 3
    const srcSize = magSize / magZoom

    magCtx.imageSmoothingEnabled = false
    magCtx.clearRect(0, 0, magSize, magSize)
    magCtx.fillStyle = '#f5f0e8'
    magCtx.fillRect(0, 0, magSize, magSize)

    const sx = (magnifier.x / zoom - srcSize / 2)
    const sy = (magnifier.y / zoom - srcSize / 2)

    magCtx.drawImage(
      mainCanvas,
      sx * zoom, sy * zoom, srcSize * zoom, srcSize * zoom,
      0, 0, magSize, magSize
    )
  }, [magnifier, zoom])

  return (
    <div className="print-canvas-container" ref={containerRef}>
      <div className="canvas-wrapper" style={{ overflow: 'auto', maxWidth: '100%', maxHeight: '100%' }}>
        <canvas
          ref={canvasRef}
          width={canvasSize.width * zoom}
          height={canvasSize.height * zoom}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onContextMenu={handleContextMenu}
          onWheel={handleWheel}
          style={{ cursor: dragRef.current ? 'grabbing' : 'grab' }}
        />
      </div>
      {magnifier.visible && (
        <div
          className="magnifier"
          style={{
            left: Math.min(magnifier.x + 20, (canvasSize.width * zoom) - 180),
            top: Math.max(magnifier.y - 180, 10),
          }}
        >
          <canvas ref={magnifierCanvasRef} width={160} height={160} />
          <span className="magnifier-label">局部放大 ×3</span>
        </div>
      )}
    </div>
  )
}
