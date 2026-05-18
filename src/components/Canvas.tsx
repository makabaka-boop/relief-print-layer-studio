import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react'
import { Layer } from '../types'

interface CanvasProps {
  layers: Layer[]
  canvasWidth: number
  canvasHeight: number
  showGuides: boolean
  showLayerNumbers: boolean
  zoom: number
  panX: number
  panY: number
  selectedLayerId: string | null
  onZoomChange: (zoom: number) => void
  onPanChange: (x: number, y: number) => void
  onLayerDrag: (layerId: string, offsetX: number, offsetY: number) => void
  onRenderComplete?: () => void
}

export const Canvas: React.FC<CanvasProps> = ({
  layers,
  canvasWidth,
  canvasHeight,
  showGuides,
  showLayerNumbers,
  zoom,
  panX,
  panY,
  selectedLayerId,
  onZoomChange,
  onPanChange,
  onLayerDrag,
  onRenderComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragType, setDragType] = useState<'pan' | 'layer' | null>(null)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [dragLayerStart, setDragLayerStart] = useState({ x: 0, y: 0 })
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null)
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map())
  const renderTimeoutRef = useRef<number | null>(null)

  const sortedLayers = useMemo(
    () => [...layers].sort((a, b) => a.order - b.order),
    [layers]
  )

  const getLayerBounds = useCallback((layer: Layer) => {
    const padding = layer.imageData ? 0 : 60 + layer.order * 20
    return {
      left: padding + layer.offsetX,
      right: canvasWidth - padding + layer.offsetX,
      top: padding + layer.offsetY,
      bottom: canvasHeight - padding + layer.offsetY,
    }
  }, [canvasWidth, canvasHeight])

  const isPointInLayer = useCallback((x: number, y: number, layer: Layer) => {
    const bounds = getLayerBounds(layer)
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom
  }, [getLayerBounds])

  const findLayerAtPoint = useCallback((x: number, y: number) => {
    for (let i = sortedLayers.length - 1; i >= 0; i--) {
      const layer = sortedLayers[i]
      if (layer.visible && isPointInLayer(x, y, layer)) {
        return layer
      }
    }
    return null
  }, [sortedLayers, isPointInLayer])

  const loadImage = useCallback((src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const cached = loadedImagesRef.current.get(src)
      if (cached && cached.complete) {
        resolve(cached)
        return
      }
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        loadedImagesRef.current.set(src, img)
        resolve(img)
      }
      img.onerror = reject
      img.src = src
    })
  }, [])

  const render = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = canvasWidth
    canvas.height = canvasHeight

    ctx.fillStyle = '#f5f0e8'
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    if (showGuides) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)'
      ctx.lineWidth = 0.5
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.moveTo(canvasWidth / 2, 0)
      ctx.lineTo(canvasWidth / 2, canvasHeight)
      ctx.moveTo(0, canvasHeight / 2)
      ctx.lineTo(canvasWidth, canvasHeight / 2)
      ctx.stroke()
      ctx.setLineDash([])

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)'
      ctx.lineWidth = 1
      const margin = 30
      ctx.strokeRect(margin, margin, canvasWidth - margin * 2, canvasHeight - margin * 2)
    }

    for (const layer of sortedLayers) {
      if (!layer.visible) continue
      ctx.save()
      ctx.globalAlpha = layer.opacity
      ctx.translate(layer.offsetX, layer.offsetY)

      if (layer.imageData) {
        try {
          const img = await loadImage(layer.imageData)
          ctx.save()
          ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight)
          ctx.globalCompositeOperation = 'source-in'
          ctx.fillStyle = layer.color
          ctx.fillRect(0, 0, canvasWidth, canvasHeight)
          ctx.restore()

          if (layer.roughness > 0) {
            const imageData = ctx.getImageData(layer.offsetX, layer.offsetY, canvasWidth, canvasHeight)
            const data = imageData.data
            for (let i = 0; i < data.length; i += 4) {
              if (data[i + 3] > 0) {
                const noise = (Math.random() - 0.5) * layer.roughness * 10
                data[i] = Math.max(0, Math.min(255, data[i] + noise))
                data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise))
                data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise))
              }
            }
            ctx.putImageData(imageData, layer.offsetX, layer.offsetY)
          }
        } catch (e) {
          console.error('加载图片失败:', e)
        }
      } else {
        ctx.fillStyle = layer.color
        ctx.globalAlpha = layer.opacity * 0.3
        const padding = 60 + layer.order * 20
        ctx.fillRect(padding, padding, canvasWidth - padding * 2, canvasHeight - padding * 2)
        ctx.globalAlpha = layer.opacity

        ctx.strokeStyle = layer.color
        ctx.lineWidth = 3
        ctx.strokeRect(padding, padding, canvasWidth - padding * 2, canvasHeight - padding * 2)

        ctx.font = 'bold 24px serif'
        ctx.textAlign = 'center'
        ctx.fillStyle = layer.color
        ctx.fillText(layer.name, canvasWidth / 2, canvasHeight / 2)
      }

      if (showLayerNumbers) {
        ctx.font = 'bold 16px sans-serif'
        ctx.textAlign = 'left'
        ctx.fillStyle = layer.color
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 3
        const label = `${layer.order + 1}. ${layer.name}`
        ctx.strokeText(label, 20, 30 + layer.order * 25)
        ctx.fillText(label, 20, 30 + layer.order * 25)
      }

      ctx.restore()
    }

    if (selectedLayerId) {
      const layer = layers.find((l) => l.id === selectedLayerId)
      if (layer && layer.visible) {
        const bounds = getLayerBounds(layer)
        ctx.save()
        ctx.strokeStyle = '#007bff'
        ctx.lineWidth = 2
        ctx.setLineDash([8, 4])
        ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top)
        ctx.restore()
      }
    }

    if (onRenderComplete) {
      onRenderComplete()
    }
  }, [sortedLayers, canvasWidth, canvasHeight, showGuides, showLayerNumbers, selectedLayerId, loadImage, getLayerBounds, onRenderComplete])

  useEffect(() => {
    if (renderTimeoutRef.current) {
      clearTimeout(renderTimeoutRef.current)
    }
    renderTimeoutRef.current = window.setTimeout(() => {
      render()
    }, 50)
    return () => {
      if (renderTimeoutRef.current) {
        clearTimeout(renderTimeoutRef.current)
      }
    }
  }, [render])

  const getMousePos = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getMousePos(e)

    if (e.altKey || e.button === 1) {
      setIsDragging(true)
      setDragType('pan')
      setDragStart({ x: e.clientX - panX, y: e.clientY - panY })
      return
    }

    const clickedLayer = findLayerAtPoint(pos.x, pos.y)
    if (clickedLayer) {
      setIsDragging(true)
      setDragType('layer')
      setDraggedLayerId(clickedLayer.id)
      setDragLayerStart({ x: clickedLayer.offsetX, y: clickedLayer.offsetY })
      setDragStart({ x: e.clientX, y: e.clientY })
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return

    if (dragType === 'pan') {
      onPanChange(e.clientX - dragStart.x, e.clientY - dragStart.y)
    } else if (dragType === 'layer' && draggedLayerId) {
      const dx = (e.clientX - dragStart.x) / zoom
      const dy = (e.clientY - dragStart.y) / zoom
      onLayerDrag(draggedLayerId, Math.round(dragLayerStart.x + dx), Math.round(dragLayerStart.y + dy))
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
    setDragType(null)
    setDraggedLayerId(null)
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    const newZoom = Math.max(0.1, Math.min(5, zoom * delta))
    onZoomChange(Math.round(newZoom * 100) / 100)
  }

  return (
    <div
      ref={containerRef}
      className="canvas-container"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      style={{ cursor: isDragging ? (dragType === 'pan' ? 'grabbing' : 'move') : 'default' }}
    >
      <div
        className="canvas-wrapper"
        style={{
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          width: canvasWidth,
          height: canvasHeight,
        }}
      >
        <canvas ref={canvasRef} className="preview-canvas" />
      </div>
    </div>
  )
}
