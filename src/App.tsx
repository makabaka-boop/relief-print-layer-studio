import React, { useState, useEffect, useCallback } from 'react'
import { LayerConfig, GuideLine, createDefaultLayer } from './types'
import { saveCurrentLayers, loadCurrentLayers, saveUIState, loadUIState } from './storage'
import PrintCanvas from './components/PrintCanvas'
import LayerPanel from './components/LayerPanel'
import SchemeManager from './components/SchemeManager'
import ExportPanel from './components/ExportPanel'

const DEFAULT_LAYERS: LayerConfig[] = [
  createDefaultLayer('黑版', 1, '#1a1a1a'),
  createDefaultLayer('红版', 2, '#c0392b'),
  createDefaultLayer('金版', 3, '#d4a017'),
]

export default function App() {
  const [layers, setLayers] = useState<LayerConfig[]>(() => {
    const saved = loadCurrentLayers()
    return saved || DEFAULT_LAYERS
  })
  const [guides, setGuides] = useState<GuideLine[]>(() => {
    const saved = loadUIState()
    return saved?.guides || []
  })
  const [showGuides, setShowGuides] = useState(() => {
    const saved = loadUIState()
    return saved?.showGuides ?? true
  })
  const [zoom, setZoom] = useState(() => {
    const saved = loadUIState()
    return saved?.zoom ?? 1
  })

  useEffect(() => {
    saveCurrentLayers(layers)
  }, [layers])

  useEffect(() => {
    saveUIState({ guides, showGuides, zoom })
  }, [guides, showGuides, zoom])

  const handleUpdateLayer = useCallback((id: string, updates: Partial<LayerConfig>) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...updates } : l))
    )
  }, [])

  const handleAddLayer = useCallback((name: string, color: string) => {
    setLayers((prev) => [
      ...prev,
      {
        ...createDefaultLayer(name, prev.length + 1, color),
      },
    ])
  }, [])

  const handleRemoveLayer = useCallback((id: string) => {
    setLayers((prev) => prev.filter((l) => l.id !== id))
  }, [])

  const handleImportImage = useCallback(
    (id: string, imageData: string, w: number, h: number) => {
      handleUpdateLayer(id, { imageData, imageWidth: w, imageHeight: h })
    },
    [handleUpdateLayer]
  )

  const handleLayerOffsetChange = useCallback(
    (id: string, offsetX: number, offsetY: number) => {
      handleUpdateLayer(id, { offsetX, offsetY })
    },
    [handleUpdateLayer]
  )

  const handleAddGuide = useCallback((guide: GuideLine) => {
    setGuides((prev) => [...prev, guide])
  }, [])

  const handleRemoveGuide = useCallback((id: string) => {
    setGuides((prev) => prev.filter((g) => g.id !== id))
  }, [])

  const handleLoadScheme = useCallback((schemeLayers: LayerConfig[]) => {
    setLayers(schemeLayers)
  }, [])

  const canvasWidth = Math.max(800, ...layers.filter((l) => l.imageWidth).map((l) => l.imageWidth))
  const canvasHeight = Math.max(600, ...layers.filter((l) => l.imageHeight).map((l) => l.imageHeight))

  return (
    <div className="app">
      <header className="app-header">
        <h1>木刻版画套色分层与印痕预览器</h1>
        <div className="header-controls">
          <label>
            缩放: {Math.round(zoom * 100)}%
            <input
              type="range"
              min="0.25"
              max="3"
              step="0.25"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
            />
          </label>
          <label className="guide-toggle">
            <input
              type="checkbox"
              checked={showGuides}
              onChange={(e) => setShowGuides(e.target.checked)}
            />
            参考线
          </label>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <LayerPanel
            layers={layers}
            onUpdateLayer={handleUpdateLayer}
            onAddLayer={handleAddLayer}
            onRemoveLayer={handleRemoveLayer}
            onImportImage={handleImportImage}
          />
          <SchemeManager layers={layers} onLoadScheme={handleLoadScheme} />
          <ExportPanel layers={layers} canvasWidth={canvasWidth} canvasHeight={canvasHeight} />
        </aside>

        <main className="main-canvas">
          <PrintCanvas
            layers={layers}
            guides={guides}
            showGuides={showGuides}
            zoom={zoom}
            onLayerOffsetChange={handleLayerOffsetChange}
            onAddGuide={handleAddGuide}
            onRemoveGuide={handleRemoveGuide}
          />
          <div className="canvas-hint">
            拖拽图层调整套色位置 · 右键添加参考线（Shift+右键=水平线） · Alt+滚轮局部放大
          </div>
        </main>
      </div>
    </div>
  )
}
