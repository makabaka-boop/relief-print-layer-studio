import { useState } from 'react'
import type { PrintScheme, GlobalSettings } from '../types'
import { generateId } from '../utils'

interface Props {
  schemes: PrintScheme[]
  currentSchemeId: string | null
  settings: GlobalSettings
  onLoadScheme: (id: string) => void
  onSaveAsScheme: (name: string) => void
  onDeleteScheme: (id: string) => void
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void
  onExportPng: () => void
  onExportSvg: () => void
  onExportJson: () => void
}

export default function SchemePanel({
  schemes,
  currentSchemeId,
  settings,
  onLoadScheme,
  onSaveAsScheme,
  onDeleteScheme,
  onUpdateSettings,
  onExportPng,
  onExportSvg,
  onExportJson,
}: Props) {
  const [newName, setNewName] = useState('')

  const handleSave = () => {
    const name = newName.trim() || `方案 ${schemes.length + 1}`
    onSaveAsScheme(name)
    setNewName('')
  }

  return (
    <div>
      <div className="hint">
        💡 保存多个套色方案，随时切换对比。所有方案存储在浏览器本地 (localStorage)。
      </div>

      <div className="section-title">画布设置</div>
      <div className="control-row" style={{ marginBottom: 6 }}>
        <label>宽度</label>
        <input
          type="number"
          value={settings.canvasWidth}
          onChange={(e) => onUpdateSettings({ canvasWidth: parseInt(e.target.value) || 600 })}
        />
        <label style={{ minWidth: 30 }}>高度</label>
        <input
          type="number"
          value={settings.canvasHeight}
          onChange={(e) => onUpdateSettings({ canvasHeight: parseInt(e.target.value) || 400 })}
        />
      </div>
      <div className="control-row" style={{ marginBottom: 6 }}>
        <label>对齐参考线</label>
        <input
          type="checkbox"
          checked={settings.showRefLines}
          onChange={(e) => onUpdateSettings({ showRefLines: e.target.checked })}
        />
      </div>
      <div className="control-row" style={{ marginBottom: 6 }}>
        <label>局部放大</label>
        <select
          value={settings.zoomMode}
          onChange={(e) =>
            onUpdateSettings({ zoomMode: e.target.value as GlobalSettings['zoomMode'] })
          }
        >
          <option value="none">关闭</option>
          <option value="magnifier">放大镜</option>
        </select>
      </div>
      {settings.zoomMode === 'magnifier' && (
        <>
          <div className="control-row" style={{ marginBottom: 6 }}>
            <label>放大倍数</label>
            <input
              type="range"
              min={2}
              max={8}
              step={0.5}
              value={settings.magnifierZoom}
              onChange={(e) =>
                onUpdateSettings({ magnifierZoom: parseFloat(e.target.value) })
              }
            />
            <span className="value">×{settings.magnifierZoom}</span>
          </div>
          <div className="control-row" style={{ marginBottom: 6 }}>
            <label>放大镜</label>
            <input
              type="range"
              min={30}
              max={100}
              step={5}
              value={settings.magnifierRadius}
              onChange={(e) =>
                onUpdateSettings({ magnifierRadius: parseInt(e.target.value) })
              }
            />
            <span className="value">{settings.magnifierRadius}px</span>
          </div>
        </>
      )}

      <div className="section-title">导出</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
        <button onClick={onExportPng}>⬇ 导出 PNG</button>
        <button onClick={onExportSvg}>⬇ 导出 SVG</button>
        <button onClick={onExportJson}>⬇ 导出 JSON 方案</button>
      </div>

      <div className="section-title">保存方案</div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
        <input
          type="text"
          placeholder="方案名称"
          value={newName}
          style={{ flex: 1, width: 'auto' }}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
        />
        <button onClick={handleSave}>💾 保存</button>
      </div>

      <div className="section-title">已有方案 ({schemes.length})</div>
      {schemes.length === 0 && (
        <div className="empty-state">暂无保存的方案</div>
      )}
      {schemes.map((scheme) => (
        <div className="scheme-card" key={scheme.id}>
          <span
            className={`sname ${currentSchemeId === scheme.id ? 'active' : ''}`}
          >
            {scheme.name}
          </span>
          <button onClick={() => onLoadScheme(scheme.id)}>加载</button>
          <button onClick={() => onDeleteScheme(scheme.id)}>删除</button>
        </div>
      ))}
    </div>
  )
}

export { generateId }
