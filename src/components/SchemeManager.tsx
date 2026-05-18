import React, { useState } from 'react'
import { Scheme, LayerConfig } from '../types'
import { loadSchemes, saveSchemes } from '../storage'

interface SchemeManagerProps {
  layers: LayerConfig[]
  onLoadScheme: (layers: LayerConfig[]) => void
}

export default function SchemeManager({ layers, onLoadScheme }: SchemeManagerProps) {
  const [schemes, setSchemes] = useState<Scheme[]>(() => loadSchemes())
  const [schemeName, setSchemeName] = useState('')
  const [expanded, setExpanded] = useState(false)

  function handleSave() {
    const name = schemeName.trim() || `方案 ${schemes.length + 1}`
    const newScheme: Scheme = {
      id: crypto.randomUUID(),
      name,
      layers: JSON.parse(JSON.stringify(layers)),
      createdAt: Date.now(),
    }
    const updated = [...schemes, newScheme]
    setSchemes(updated)
    saveSchemes(updated)
    setSchemeName('')
  }

  function handleLoad(scheme: Scheme) {
    onLoadScheme(scheme.layers)
  }

  function handleDelete(id: string) {
    const updated = schemes.filter((s) => s.id !== id)
    setSchemes(updated)
    saveSchemes(updated)
  }

  return (
    <div className="scheme-manager">
      <h3 onClick={() => setExpanded(!expanded)} className="collapsible-header">
        方案管理 {expanded ? '▾' : '▸'}
      </h3>
      {expanded && (
        <>
          <div className="save-row">
            <input
              type="text"
              value={schemeName}
              onChange={(e) => setSchemeName(e.target.value)}
              placeholder="方案名称"
              className="input-sm"
            />
            <button onClick={handleSave} className="btn btn-sm">保存当前</button>
          </div>
          {schemes.length === 0 && <p className="hint">暂无保存的方案</p>}
          {schemes.map((s) => (
            <div key={s.id} className="scheme-item">
              <div className="scheme-info">
                <strong>{s.name}</strong>
                <span className="scheme-meta">
                  {s.layers.length} 层 · {new Date(s.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>
              <div className="scheme-actions">
                <button onClick={() => handleLoad(s)} className="btn btn-sm">加载</button>
                <button onClick={() => handleDelete(s.id)} className="btn btn-sm btn-danger">删除</button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
