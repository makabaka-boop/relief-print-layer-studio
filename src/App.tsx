import { useState, useEffect, useCallback } from 'react'
import type { PrintLayer, PrintScheme, GlobalSettings } from './types'
import {
  generateId,
  exportToPng,
  exportToSvg,
  downloadDataUrl,
  loadSchemesFromStorage,
  saveSchemesToStorage,
} from './utils'
import PrintCanvas from './components/PrintCanvas'
import LayerPanel from './components/LayerPanel'
import SchemePanel from './components/SchemePanel'

export default function App() {
  const [layers, setLayers] = useState<PrintLayer[]>([])
  const [schemes, setSchemes] = useState<PrintScheme[]>([])
  const [currentSchemeId, setCurrentSchemeId] = useState<string | null>(null)
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null)
  const [tab, setTab] = useState<'layers' | 'schemes'>('layers')
  const [settings, setSettings] = useState<GlobalSettings>({
    canvasWidth: 800,
    canvasHeight: 600,
    showRefLines: true,
    zoomMode: 'magnifier',
    magnifierZoom: 4,
    magnifierRadius: 50,
  })

  useEffect(() => {
    const loaded = loadSchemesFromStorage()
    setSchemes(loaded)
  }, [])

  useEffect(() => {
    saveSchemesToStorage(schemes)
  }, [schemes])

  const updateLayer = useCallback((id: string, patch: Partial<PrintLayer>) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l))
    )
  }, [])

  const deleteLayer = useCallback((id: string) => {
    setLayers((prev) =>
      prev
        .filter((l) => l.id !== id)
        .map((l, idx) => ({ ...l, order: idx + 1 }))
    )
    setActiveLayerId((cur) => (cur === id ? null : cur))
  }, [])

  const addLayers = useCallback((newLayers: PrintLayer[]) => {
    setLayers((prev) => {
      const offset = prev.length
      return [...prev, ...newLayers.map((l, i) => ({ ...l, order: offset + i + 1 }))]
    })
  }, [])

  const reorderLayer = useCallback(
    (id: string, direction: 'up' | 'down') => {
      setLayers((prev) => {
        const sorted = [...prev].sort((a, b) => a.order - b.order)
        const idx = sorted.findIndex((l) => l.id === id)
        if (idx === -1) return prev
        const newIdx = direction === 'up' ? idx - 1 : idx + 1
        if (newIdx < 0 || newIdx >= sorted.length) return prev
        const temp = sorted[idx]
        sorted[idx] = sorted[newIdx]
        sorted[newIdx] = temp
        return sorted.map((l, i) => ({ ...l, order: i + 1 }))
      })
    },
    []
  )

  const randomizeSeed = useCallback((id: string) => {
    setLayers((prev) =>
      prev.map((l) =>
        l.id === id ? { ...l, noiseSeed: Math.floor(Math.random() * 100000) } : l
      )
    )
  }, [])

  const handleLayerDrag = useCallback(
    (id: string, dx: number, dy: number) => {
      setLayers((prev) =>
        prev.map((l) =>
          l.id === id ? { ...l, offsetX: l.offsetX + dx, offsetY: l.offsetY + dy } : l
        )
      )
    },
    []
  )

  const handleSaveAsScheme = useCallback(
    (name: string) => {
      const scheme: PrintScheme = {
        id: generateId(),
        name,
        layers: JSON.parse(JSON.stringify(layers)),
        settings: JSON.parse(JSON.stringify(settings)),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      setSchemes((prev) => [...prev, scheme])
      setCurrentSchemeId(scheme.id)
    },
    [layers, settings]
  )

  const handleLoadScheme = useCallback(
    (id: string) => {
      const scheme = schemes.find((s) => s.id === id)
      if (!scheme) return
      setLayers(JSON.parse(JSON.stringify(scheme.layers)))
      if ((scheme as any).settings) {
        const s = (scheme as any).settings
        setSettings({
          canvasWidth: s.canvasWidth ?? 800,
          canvasHeight: s.canvasHeight ?? 600,
          showRefLines: s.showRefLines ?? true,
          zoomMode: s.zoomMode ?? 'magnifier',
          magnifierZoom: s.magnifierZoom ?? 4,
          magnifierRadius: s.magnifierRadius ?? 50,
        })
      }
      setCurrentSchemeId(id)
      setActiveLayerId(null)
    },
    [schemes]
  )

  const handleDeleteScheme = useCallback(
    (id: string) => {
      setSchemes((prev) => prev.filter((s) => s.id !== id))
      if (currentSchemeId === id) setCurrentSchemeId(null)
    },
    [currentSchemeId]
  )

  const updateSettings = useCallback((patch: Partial<GlobalSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleExportPng = useCallback(async () => {
    const url = await exportToPng(layers, settings)
    downloadDataUrl(url, `relief-print-${Date.now()}.png`)
  }, [layers, settings])

  const handleExportSvg = useCallback(async () => {
    const svg = await exportToSvg(layers, settings)
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    downloadDataUrl(url, `relief-print-${Date.now()}.svg`)
    URL.revokeObjectURL(url)
  }, [layers, settings])

  const handleExportJson = useCallback(() => {
    const data = {
      settings,
      layers,
      schemeName: currentSchemeId
        ? schemes.find((s) => s.id === currentSchemeId)?.name || 'untitled'
        : 'untitled',
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    downloadDataUrl(url, `relief-print-${Date.now()}.json`)
    URL.revokeObjectURL(url)
  }, [layers, settings, currentSchemeId, schemes])

  return (
    <div className="app">
      <header className="app-header">
        <span className="title">🖼️ 木刻版画套色分层与印痕预览器</span>
        <span className="sep" />
        <div className="group">
          <span style={{ fontSize: 12, opacity: 0.8 }}>
            当前方案: {currentSchemeId ? schemes.find((s) => s.id === currentSchemeId)?.name : '未保存'}
          </span>
        </div>
        <div className="group" style={{ marginLeft: 'auto' }}>
          <button onClick={handleExportPng}>PNG</button>
          <button onClick={handleExportSvg}>SVG</button>
          <button onClick={handleExportJson}>JSON</button>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <div className="sidebar-tabs">
            <button
              className={`sidebar-tab ${tab === 'layers' ? 'active' : ''}`}
              onClick={() => setTab('layers')}
            >
              🎨 图层
            </button>
            <button
              className={`sidebar-tab ${tab === 'schemes' ? 'active' : ''}`}
              onClick={() => setTab('schemes')}
            >
              💾 方案
            </button>
          </div>
          <div className="sidebar-content">
            {tab === 'layers' ? (
              <LayerPanel
                layers={layers}
                activeLayerId={activeLayerId}
                onUpdateLayer={updateLayer}
                onDeleteLayer={deleteLayer}
                onAddLayers={addLayers}
                onReorderLayer={reorderLayer}
                onRandomizeSeed={randomizeSeed}
              />
            ) : (
              <SchemePanel
                schemes={schemes}
                currentSchemeId={currentSchemeId}
                settings={settings}
                onLoadScheme={handleLoadScheme}
                onSaveAsScheme={handleSaveAsScheme}
                onDeleteScheme={handleDeleteScheme}
                onUpdateSettings={updateSettings}
                onExportPng={handleExportPng}
                onExportSvg={handleExportSvg}
                onExportJson={handleExportJson}
              />
            )}
          </div>
        </aside>

        <div className="main-area">
          <div className="toolbar">
            <span style={{ fontSize: 12 }}>
              提示: 点击图层选中 → 在画布上拖拽调整套色位置
            </span>
            <span className="info">
              {settings.canvasWidth} × {settings.canvasHeight}
              {settings.showRefLines ? ' · 参考线开' : ' · 参考线关'}
              {settings.zoomMode === 'magnifier' ? ' · 放大镜开' : ''}
            </span>
          </div>
          <PrintCanvas
            layers={layers}
            settings={settings}
            onLayerDrag={handleLayerDrag}
            activeLayerId={activeLayerId}
            onActiveLayer={setActiveLayerId}
          />
        </div>
      </div>
    </div>
  )
}
