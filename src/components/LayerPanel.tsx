import React from 'react'
import { Layer } from '../types'

interface LayerPanelProps {
  layers: Layer[]
  selectedLayerId: string | null
  onSelectLayer: (id: string) => void
  onUpdateLayer: (id: string, updates: Partial<Layer>) => void
  onAddLayer: () => void
  onDeleteLayer: (id: string) => void
  onMoveLayer: (id: string, direction: 'up' | 'down') => void
  onImportImage: (id: string) => void
}

const PRESET_COLORS = [
  '#1a1a1a', '#c41e3a', '#d4af37', '#2e5339', '#1e3a5f',
  '#6b4423', '#8b008b', '#2f4f4f', '#8b0000', '#000080',
]

export const LayerPanel: React.FC<LayerPanelProps> = ({
  layers,
  selectedLayerId,
  onSelectLayer,
  onUpdateLayer,
  onAddLayer,
  onDeleteLayer,
  onMoveLayer,
  onImportImage,
}) => {
  const sortedLayers = [...layers].sort((a, b) => a.order - b.order)

  return (
    <div className="layer-panel">
      <div className="panel-header">
        <h3>图层管理</h3>
        <button className="btn-primary" onClick={onAddLayer}>+ 添加版次</button>
      </div>
      <div className="layers-list">
        {sortedLayers.map((layer) => (
          <div
            key={layer.id}
            className={`layer-item ${selectedLayerId === layer.id ? 'selected' : ''}`}
            onClick={() => onSelectLayer(layer.id)}
          >
            <div className="layer-header">
              <label className="visibility-toggle">
                <input
                  type="checkbox"
                  checked={layer.visible}
                  onChange={(e) => {
                    e.stopPropagation()
                    onUpdateLayer(layer.id, { visible: e.target.checked })
                  }}
                />
                <span className="toggle-icon">{layer.visible ? '👁️' : '🙈'}</span>
              </label>
              <span
                className="layer-color-indicator"
                style={{ backgroundColor: layer.color }}
              />
              <input
                type="text"
                className="layer-name"
                value={layer.name}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateLayer(layer.id, { name: e.target.value })}
                placeholder="版次名称"
              />
              <div className="layer-actions">
                <button
                  onClick={(e) => { e.stopPropagation(); onMoveLayer(layer.id, 'up') }}
                  disabled={layer.order === 0}
                  title="上移"
                >↑</button>
                <button
                  onClick={(e) => { e.stopPropagation(); onMoveLayer(layer.id, 'down') }}
                  disabled={layer.order === layers.length - 1}
                  title="下移"
                >↓</button>
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteLayer(layer.id) }}
                  className="delete-btn"
                  title="删除"
                >×</button>
              </div>
            </div>

            {selectedLayerId === layer.id && (
              <div className="layer-properties">
                <div className="property-row">
                  <label>颜色</label>
                  <div className="color-picker-wrapper">
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) => onUpdateLayer(layer.id, { color: e.target.value })}
                    />
                    <div className="preset-colors">
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={color}
                          className="preset-color"
                          style={{ backgroundColor: color }}
                          onClick={() => onUpdateLayer(layer.id, { color })}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="property-row">
                  <label>透明度: {Math.round(layer.opacity * 100)}%</label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={layer.opacity}
                    onChange={(e) => onUpdateLayer(layer.id, { opacity: parseFloat(e.target.value) })}
                  />
                </div>

                <div className="property-row">
                  <label>X 偏移: {layer.offsetX}px</label>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="1"
                    value={layer.offsetX}
                    onChange={(e) => onUpdateLayer(layer.id, { offsetX: parseInt(e.target.value) })}
                  />
                </div>

                <div className="property-row">
                  <label>Y 偏移: {layer.offsetY}px</label>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="1"
                    value={layer.offsetY}
                    onChange={(e) => onUpdateLayer(layer.id, { offsetY: parseInt(e.target.value) })}
                  />
                </div>

                <div className="property-row">
                  <label>边缘毛糙度: {layer.roughness}</label>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="0.5"
                    value={layer.roughness}
                    onChange={(e) => onUpdateLayer(layer.id, { roughness: parseFloat(e.target.value) })}
                  />
                </div>

                <div className="property-row">
                  <button
                    className="btn-secondary"
                    onClick={(e) => { e.stopPropagation(); onImportImage(layer.id) }}
                  >
                    {layer.imageData ? '更换线稿' : '导入线稿'}
                  </button>
                  {layer.imageData && (
                    <button
                      className="btn-secondary"
                      onClick={(e) => { e.stopPropagation(); onUpdateLayer(layer.id, { imageData: null }) }}
                    >
                      清除线稿
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
