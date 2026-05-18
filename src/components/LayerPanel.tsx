import React, { useRef } from 'react'
import { LayerConfig } from '../types'

interface LayerPanelProps {
  layers: LayerConfig[]
  onUpdateLayer: (id: string, updates: Partial<LayerConfig>) => void
  onAddLayer: (name: string, color: string) => void
  onRemoveLayer: (id: string) => void
  onImportImage: (id: string, imageData: string, w: number, h: number) => void
}

export default function LayerPanel({
  layers,
  onUpdateLayer,
  onAddLayer,
  onRemoveLayer,
  onImportImage,
}: LayerPanelProps) {
  const fileInputRefs = useRef<Map<string, HTMLInputElement>>(new Map())
  const newLayerNameRef = useRef<HTMLInputElement>(null)
  const newLayerColorRef = useRef<HTMLInputElement>(null)

  function handleFileImport(layerId: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string
      const img = new Image()
      img.onload = () => {
        onImportImage(layerId, dataUrl, img.width, img.height)
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  function handleAddLayer() {
    const name = newLayerNameRef.current?.value || `版${layers.length + 1}`
    const color = newLayerColorRef.current?.value || '#333333'
    onAddLayer(name, color)
    if (newLayerNameRef.current) newLayerNameRef.current.value = ''
  }

  const sortedLayers = [...layers].sort((a, b) => a.printOrder - b.printOrder)

  return (
    <div className="layer-panel">
      <h3>图层控制</h3>

      <div className="add-layer-row">
        <input
          ref={newLayerNameRef}
          type="text"
          placeholder="版名"
          className="input-sm"
        />
        <input
          ref={newLayerColorRef}
          type="color"
          defaultValue="#c0392b"
          className="color-input-sm"
        />
        <button onClick={handleAddLayer} className="btn btn-sm">+ 添加</button>
      </div>

      {sortedLayers.map((layer) => (
        <div key={layer.id} className="layer-card">
          <div className="layer-header">
            <label className="layer-visibility">
              <input
                type="checkbox"
                checked={layer.visible}
                onChange={(e) => onUpdateLayer(layer.id, { visible: e.target.checked })}
              />
              <span className="layer-order">第{layer.printOrder}版</span>
            </label>
            <span className="layer-name">{layer.name}</span>
            <button
              className="btn-icon btn-danger"
              onClick={() => onRemoveLayer(layer.id)}
              title="删除图层"
            >
              ×
            </button>
          </div>

          <div className="layer-controls">
            <div className="control-row">
              <label>颜色</label>
              <input
                type="color"
                value={layer.color}
                onChange={(e) => onUpdateLayer(layer.id, { color: e.target.value })}
              />
            </div>
            <div className="control-row">
              <label>透明度 {Math.round(layer.opacity * 100)}%</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={layer.opacity}
                onChange={(e) => onUpdateLayer(layer.id, { opacity: parseFloat(e.target.value) })}
              />
            </div>
            <div className="control-row">
              <label>水平偏移 {layer.offsetX}px</label>
              <input
                type="range"
                min="-50"
                max="50"
                value={layer.offsetX}
                onChange={(e) => onUpdateLayer(layer.id, { offsetX: parseInt(e.target.value) })}
              />
            </div>
            <div className="control-row">
              <label>垂直偏移 {layer.offsetY}px</label>
              <input
                type="range"
                min="-50"
                max="50"
                value={layer.offsetY}
                onChange={(e) => onUpdateLayer(layer.id, { offsetY: parseInt(e.target.value) })}
              />
            </div>
            <div className="control-row">
              <label>毛糙度 {layer.roughness}</label>
              <input
                type="range"
                min="0"
                max="20"
                step="0.5"
                value={layer.roughness}
                onChange={(e) => onUpdateLayer(layer.id, { roughness: parseFloat(e.target.value) })}
              />
            </div>
            <div className="control-row">
              <label>版次编号</label>
              <input
                type="number"
                min="1"
                value={layer.printOrder}
                onChange={(e) => onUpdateLayer(layer.id, { printOrder: parseInt(e.target.value) || 1 })}
                className="input-sm"
              />
            </div>
            <div className="control-row">
              <label>线稿</label>
              <input
                type="file"
                accept="image/*"
                ref={(el) => {
                  if (el) fileInputRefs.current.set(layer.id, el)
                }}
                onChange={(e) => handleFileImport(layer.id, e)}
                className="file-input"
              />
              <button
                className="btn btn-sm"
                onClick={() => fileInputRefs.current.get(layer.id)?.click()}
              >
                导入线稿
              </button>
              {layer.imageData && <span className="tag">已导入</span>}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
