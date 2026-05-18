import { useRef, useEffect, useState, useCallback, useMemo } from 'react'
import type { PrintLayer, GlobalSettings } from '../types'
import { renderLayerToCanvas } from '../utils'

interface Props {
  layers: PrintLayer[]
  settings: GlobalSettings
  onLayerDrag: (id: string, dx: number, dy: number) => void
  activeLayerId: string | null
  onActiveLayer: (id: string | null) => void
}

export default function PrintCanvas({
  layers,
  settings,
  onLayerDrag,
  activeLayerId,
  onActiveLayer,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [dragState, setDragState] = useState<{
    id: string
    startClientX: number
    startClientY: number
    startOffsetX: number
    startOffsetY: number
  } | null>(null)
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null)

  const sortedLayers = useMemo(
    () => [...layers].sort((a, b) => a.order - b.order),
    [layers]
  )

  const { scale } = useMemo(() => {
    if (!containerRef.current) return { scale: 1 }
    const maxW = containerRef.current.clientWidth - 40
    const maxH = containerRef.current.clientHeight - 40
    const s = Math.min(maxW / settings.canvasWidth, maxH / settings.canvasHeight, 1)
    return { scale: s > 0.1 ? s : 1 }
  }, [settings.canvasWidth, settings.canvasHeight])

  const handleMouseDown = (e: React.MouseEvent, layer: PrintLayer) => {
    if (!layer.visible) return
    e.stopPropagation()
    onActiveLayer(layer.id)
    setDragState({
      id: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: layer.offsetX,
      startOffsetY: layer.offsetY,
    })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top })

    if (dragState) {
      const dx = (e.clientX - dragState.startClientX) / scale
      const dy = (e.clientY - dragState.startClientY) / scale
      onLayerDrag(dragState.id, dx, dy)
    }
  }

  const handleMouseUp = () => {
    setDragState(null)
  }

  useEffect(() => {
    const handleGlobalUp = () => setDragState(null)
    window.addEventListener('mouseup', handleGlobalUp)
    return () => window.removeEventListener('mouseup', handleGlobalUp)
  }, [])

  return (
    <div
      className="canvas-wrapper"
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => setMousePos(null)}
    >
      {sortedLayers.length === 0 && (
        <div className="empty-state">
          <div style={{ fontSize: 48, marginBottom: 12 }}>🖼️</div>
          <div>请在左侧导入版画线稿图片（PNG/JPG/SVG）</div>
          <div style={{ marginTop: 6, fontSize: 11 }}>支持多层导入，分别设置颜色与套色参数</div>
        </div>
      )}

      <div
        className="canvas-container checker-bg"
        style={{
          width: settings.canvasWidth * scale,
          height: settings.canvasHeight * scale,
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onActiveLayer(null)
        }}
      >
        <div
          className="canvas-layers"
          style={{
            position: 'relative',
            width: settings.canvasWidth,
            height: settings.canvasHeight,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {sortedLayers.map((layer) => (
            <LayerCanvas
              key={layer.id}
              layer={layer}
              width={settings.canvasWidth}
              height={settings.canvasHeight}
              isActive={activeLayerId === layer.id}
              isDragging={dragState?.id === layer.id}
              onMouseDown={handleMouseDown}
            />
          ))}

          {settings.showRefLines && (
            <>
              <div
                className="ref-line ref-line-h"
                style={{ top: settings.canvasHeight / 2 }}
              />
              <div
                className="ref-line ref-line-v"
                style={{ left: settings.canvasWidth / 2 }}
              />
              <div
                className="ref-line ref-line-h"
                style={{ top: settings.canvasHeight * 0.25 }}
              />
              <div
                className="ref-line ref-line-h"
                style={{ top: settings.canvasHeight * 0.75 }}
              />
              <div
                className="ref-line ref-line-v"
                style={{ left: settings.canvasWidth * 0.25 }}
              />
              <div
                className="ref-line ref-line-v"
                style={{ left: settings.canvasWidth * 0.75 }}
              />
            </>
          )}
        </div>

        {settings.zoomMode === 'magnifier' && mousePos && sortedLayers.length > 0 && (
          <Magnifier
            x={mousePos.x}
            y={mousePos.y}
            scale={scale}
            layers={sortedLayers}
            settings={settings}
          />
        )}
      </div>
    </div>
  )
}

interface LayerCanvasProps {
  layer: PrintLayer
  width: number
  height: number
  isActive: boolean
  isDragging: boolean
  onMouseDown: (e: React.MouseEvent, layer: PrintLayer) => void
}

function LayerCanvas({
  layer,
  width,
  height,
  isActive,
  isDragging,
  onMouseDown,
}: LayerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!layer.imageDataUrl) return
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')!
      ctx.clearRect(0, 0, width, height)
      renderLayerToCanvas(ctx, layer, width, height, img)
      setLoaded(true)
    }
    img.src = layer.imageDataUrl
  }, [layer.imageDataUrl, width, height])

  useEffect(() => {
    if (!loaded) return
    const img = new Image()
    img.src = layer.imageDataUrl
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')!
      ctx.clearRect(0, 0, width, height)
      renderLayerToCanvas(ctx, layer, width, height, img)
    }
  }, [layer, loaded, width, height])

  if (!layer.visible) return null

  return (
    <div
      className={`layer-canvas ${isDragging ? 'dragging' : ''}`}
      style={{
        width,
        height,
        boxShadow: isActive ? '0 0 0 2px #8b4513' : undefined,
      }}
      onMouseDown={(e) => onMouseDown(e, layer)}
    >
      <canvas ref={canvasRef} width={width} height={height} />
      <div className="layer-label" style={{ opacity: isActive ? 1 : 0.7 }}>
        {layer.name}
      </div>
      <div className="layer-order-badge">{layer.order}</div>
    </div>
  )
}

interface MagnifierProps {
  x: number
  y: number
  scale: number
  layers: PrintLayer[]
  settings: GlobalSettings
}

function Magnifier({ x, y, scale, layers, settings }: MagnifierProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const magScale = settings.magnifierZoom
  const radius = settings.magnifierRadius

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const size = radius * 2
    canvas.width = size
    canvas.height = size

    const tempCanv = document.createElement('canvas')
    tempCanv.width = settings.canvasWidth
    tempCanv.height = settings.canvasHeight
    const tctx = tempCanv.getContext('2d')!
    tctx.fillStyle = '#fff'
    tctx.fillRect(0, 0, settings.canvasWidth, settings.canvasHeight)

    const sorted = [...layers].sort((a, b) => a.order - b.order)
    let loaded = 0
    let total = sorted.filter((l) => l.visible && l.imageDataUrl).length
    if (total === 0) {
      ctx.drawImage(tempCanv, 0, 0, size, size)
      return
    }

    const drawLayer = (imgEl: HTMLImageElement, layer: PrintLayer) => {
      const lTemp = document.createElement('canvas')
      lTemp.width = settings.canvasWidth
      lTemp.height = settings.canvasHeight
      const lctx = lTemp.getContext('2d')!
      lctx.save()
      lctx.translate(layer.offsetX, layer.offsetY)
      lctx.globalAlpha = layer.opacity
      lctx.drawImage(imgEl, 0, 0, settings.canvasWidth, settings.canvasHeight)
      lctx.globalCompositeOperation = 'source-in'
      lctx.fillStyle = layer.color
      lctx.fillRect(0, 0, settings.canvasWidth, settings.canvasHeight)
      lctx.restore()
      tctx.drawImage(lTemp, 0, 0)
      loaded++
      if (loaded >= total) {
        const srcX = x / scale - radius / magScale
        const srcY = y / scale - radius / magScale
        const srcW = (radius * 2) / magScale
        const srcH = (radius * 2) / magScale
        ctx.drawImage(
          tempCanv,
          srcX,
          srcY,
          srcW,
          srcH,
          0,
          0,
          size,
          size
        )
      }
    }

    for (const layer of sorted) {
      if (layer.visible && layer.imageDataUrl) {
        const lImg = new Image()
        lImg.crossOrigin = 'anonymous'
        lImg.onload = () => drawLayer(lImg, layer)
        lImg.src = layer.imageDataUrl
      }
    }
  }, [x, y, scale, layers, settings, radius, magScale])

  const size = radius * 2
  return (
    <div
      className="zoom-magnifier"
      style={{
        width: size,
        height: size,
        left: x - radius,
        top: y - radius,
      }}
    >
      <canvas ref={canvasRef} width={size} height={size} />
    </div>
  )
}
