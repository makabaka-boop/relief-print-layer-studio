import React from 'react'
import { Project } from '../types'

interface ToolbarProps {
  project: Project
  projects: Project[]
  onProjectChange: (updates: Partial<Project>) => void
  onSaveProject: () => void
  onLoadProject: (id: string) => void
  onDeleteProject: (id: string) => void
  onNewProject: () => void
  onExport: (format: 'png' | 'svg' | 'json') => void
  onResetView: () => void
}

export const Toolbar: React.FC<ToolbarProps> = ({
  project,
  projects,
  onProjectChange,
  onSaveProject,
  onLoadProject,
  onDeleteProject,
  onNewProject,
  onExport,
  onResetView,
}) => {
  const [showProjectList, setShowProjectList] = React.useState(false)

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <h1 className="app-title">🎨 木刻版画套色预览器</h1>
      </div>

      <div className="toolbar-center">
        <div className="project-name-input">
          <input
            type="text"
            value={project.name}
            onChange={(e) => onProjectChange({ name: e.target.value })}
            placeholder="方案名称"
          />
        </div>

        <div className="project-list-wrapper">
          <button className="btn-secondary" onClick={() => setShowProjectList(!showProjectList)}>
            📂 方案列表 ({projects.length})
          </button>
          {showProjectList && (
            <div className="project-dropdown">
              <div className="dropdown-header">
                <button className="btn-primary" onClick={onNewProject}>+ 新建方案</button>
              </div>
              {projects.length === 0 ? (
                <div className="dropdown-empty">暂无保存的方案</div>
              ) : (
                <div className="dropdown-list">
                  {projects.map((p) => (
                    <div key={p.id} className="dropdown-item">
                      <span className="project-item-name" onClick={() => { onLoadProject(p.id); setShowProjectList(false) }}>
                        {p.name}
                      </span>
                      <span className="project-item-date">
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </span>
                      <button
                        className="delete-btn-small"
                        onClick={() => onDeleteProject(p.id)}
                        title="删除"
                      >×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button className="btn-primary" onClick={onSaveProject}>💾 保存方案</button>
      </div>

      <div className="toolbar-right">
        <div className="view-controls">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={project.showGuides}
              onChange={(e) => onProjectChange({ showGuides: e.target.checked })}
            />
            参考线
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={project.showLayerNumbers}
              onChange={(e) => onProjectChange({ showLayerNumbers: e.target.checked })}
            />
            层编号
          </label>
        </div>

        <div className="zoom-controls">
          <button onClick={() => onProjectChange({ zoom: Math.max(0.1, project.zoom - 0.1) })}>−</button>
          <span>{Math.round(project.zoom * 100)}%</span>
          <button onClick={() => onProjectChange({ zoom: Math.min(5, project.zoom + 0.1) })}>+</button>
          <button onClick={onResetView} title="重置视图">⟲</button>
        </div>

        <div className="export-controls">
          <button className="btn-secondary" onClick={() => onExport('png')}>📤 PNG</button>
          <button className="btn-secondary" onClick={() => onExport('svg')}>📤 SVG</button>
          <button className="btn-secondary" onClick={() => onExport('json')}>📤 JSON</button>
        </div>
      </div>
    </div>
  )
}
