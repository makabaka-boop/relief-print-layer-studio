import { useRef } from 'react'
import type { PrintLayer } from '../types'
import { generateId } from '../utils'

interface Props {
  layers: PrintLayer[]
  activeLayerId: string | null
  onUpdateLayer: (id: string, patch: Partial<PrintLayer>) => void
  onDeleteLayer: (id: string) => void
  onAddLayers: (layers: PrintLayer[]) => void
  onReorderLayer: (id: string, direction: 'up' | 'down') => void
  onRandomizeSeed: (id: string) => void
}

const PRESET_LAYERS = [
  { name: '黑版', color: '#1a1a1a' },
  { name: '红版', color: '#c43a3a' },
  { name: '金版', color: '#d4a017' },
  { name: '蓝版', color: '#2a5caa' },
  { name: '绿版', color: '#3a7a4a' },
  { name: '橙版', color: '#d97706' },
]

export default function LayerPanel({
  layers,
  activeLayerId,
  onUpdateLayer,
  onDeleteLayer,
  onAddLayers,
  onReorderLayer,
  onRandomizeSeed,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    const newLayers: PrintLayer[] = []
    for (const file of Array.from(files)) {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string
        const existingCount = layers.length + newLayers.length
        const preset = PRESET_LAYERS[existingCount % PRESET_LAYERS.length]
        const layer: PrintLayer = {
          id: generateId(),
          name: `${preset.name} ${existingCount + 1}`,
          order: existingCount + 1,
          visible: true,
          color: preset.color,
          opacity: 1,
          offsetX: 0,
          offsetY: 0,
          roughness: 0,
          imageDataUrl: dataUrl,
          noiseSeed: Math.floor(Math.random() * 100000),
        }
        newLayers.push(layer)
        if (newLayers.length === files.length) {
          onAddLayers(newLayers)
        }
      }
      reader.readAsDataURL(file)
    }
    e.target.value = ''
  }

  const sortedLayers = [...layers].sort((a, b) => a.order - b.order)

  return (
    <div>
      <div className="hint">
        💡 点击图层在画布上高亮，拖拽调整套色位置。点击「毛糙度」随机种子可模拟不同纹理。
      </div>

      <div className="section-title">导入线稿</div>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />
      <button
        style={{ width: '100%', marginBottom: 8 }}
        onClick={() => fileInputRef.current?.click()}
      >
        📁 导入版画线稿 (PNG/JPG/SVG)
      </button>

      <div className="section-title" style={{ marginTop: 12 }}>
        图层 ({layers.length})
      </div>

      {sortedLayers.length === 0 && (
        <div className="empty-state">暂无图层，请先导入图片</div>
      )}

      {sortedLayers.map((layer) => (
        <LayerCard
          key={layer.id}
          layer={layer}
          isActive={activeLayerId === layer.id}
          onUpdate={(patch) => onUpdateLayer(layer.id, patch)}
          onDelete={() => onDeleteLayer(layer.id)}
          onReorder={(dir) => onReorderLayer(layer.id, dir)}
          onRandomizeSeed={() => onRandomizeSeed(layer.id)}
        />
      ))}
    </div>
  )
}

interface LayerCardProps {
  layer: PrintLayer
  isActive: boolean
  onUpdate: (patch: Partial<PrintLayer>) => void
  onDelete: () => void
  onReorder: (direction: 'up' | 'down') => void
  onRandomizeSeed: () => void
}

function LayerCard({
  layer,
  isActive,
  onUpdate,
  onDelete,
  onReorder,
  onRandomizeSeed,
}: LayerCardProps) {
  return (
    <div
      className="layer-card"
      style={{ borderColor: isActive ? '#8b4513' : undefined }}
    >
      <div className="layer-card-header">
        <span className="order">{layer.order}</span>
        <span className="name">{layer.name}</span>
        <span className="swatch" style={{ background: layer.color }} />
        <button onClick={onRandomizeSeed} title="随机毛糙纹理">🎲</button>
        <button onClick={() => onUpdate({ visible: !layer.visible })} title={layer.visible ? '隐藏' : '显示'}>
          {layer.visible ? '👁' : '◯'}
        </button>
        <button onClick={() => onReorder('up')} title="上移">↑</button>
        <button onClick={() => onReorder('down')} title="下移">↓</button>
        <button onClick={onDelete} title="删除">✕</button>
      </div>
      {layer.visible && (
        <div className="layer-card-body">
          <div className="control-row">
            <label>颜色</label>
            <input
              type="color"
              value={layer.color}
              onChange={(e) => onUpdate({ color: e.target.value })}
            />
            <input
              type="text"
              value={layer.name}
              style={{ flex: 1 }}
              onChange={(e) => onUpdate({ name: e.target.value })}
            />
          </div>
          <div className="control-row">
            <label>透明度</label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={layer.opacity}
              onChange={(e) => onUpdate({ opacity: parseFloat(e.target.value) })}
            />
            <span className="value">{(layer.opacity * 100).toFixed(0)}%</span>
          </div>
          <div className="control-row">
            <label>错位 X</label>
            <input
              type="range"
              min={-50}
              max={50}
              step={1}
              value={layer.offsetX}
              onChange={(e) => onUpdate({ offsetX: parseInt(e.target.value) })}
            />
            <span className="value">{layer.offsetX}</span>
          </div>
          <div className="control-row">
            <label>错位 Y</label>
            <input
              type="range"
              min={-50}
              max={50}
              step={1}
              value={layer.offsetY}
              onChange={(e) => onUpdate({ offsetY: parseInt(e.target.value) })}
            />
            <span className="value">{layer.offsetY}</span>
          </div>
          <div className="control-row">
            <label>毛糙度</label>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={layer.roughness}
              onChange={(e) => onUpdate({ roughness: parseInt(e.target.value) })}
            />
            <span className="value">{layer.roughness}</span>
          </div>
        </div>
      )}
    </div>
  )
}
