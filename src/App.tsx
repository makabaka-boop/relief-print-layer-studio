import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Layer, Project } from './types'
import { createDefaultProject, saveProjects, loadProjects, saveCurrentProjectId, loadCurrentProjectId, generateId, createDefaultLayer, downloadFile } from './storage'
import { LayerPanel } from './components/LayerPanel'
import { Canvas } from './components/Canvas'
import { Toolbar } from './components/Toolbar'

const App: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([])
  const [currentProject, setCurrentProject] = useState<Project>(createDefaultProject())
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importingLayerId, setImportingLayerId] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const renderCompleteRef = useRef(false)

  useEffect(() => {
    const savedProjects = loadProjects()
    setProjects(savedProjects)
    const currentId = loadCurrentProjectId()
    if (currentId && savedProjects.length > 0) {
      const saved = savedProjects.find((p) => p.id === currentId)
      if (saved) {
        setCurrentProject(saved)
      }
    }
  }, [])

  useEffect(() => {
    if (currentProject.layers.length > 0 && !selectedLayerId) {
      setSelectedLayerId(currentProject.layers[0]?.id || null)
    }
  }, [currentProject.layers, selectedLayerId])

  const updateCurrentProject = (updates: Partial<Project>) => {
    setCurrentProject((prev) => ({ ...prev, ...updates, updatedAt: Date.now() }))
  }

  const updateLayer = (id: string, updates: Partial<Layer>) => {
    setCurrentProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? { ...l, ...updates } : l)),
      updatedAt: Date.now(),
    }))
    renderCompleteRef.current = false
  }

  const addLayer = () => {
    const newLayer = createDefaultLayer(
      `版次${currentProject.layers.length + 1}`,
      `hsl(${Math.random() * 360}, 70%, 40%)`,
      currentProject.layers.length
    )
    setCurrentProject((prev) => ({
      ...prev,
      layers: [...prev.layers, newLayer],
      updatedAt: Date.now(),
    }))
    setSelectedLayerId(newLayer.id)
    renderCompleteRef.current = false
  }

  const deleteLayer = (id: string) => {
    if (currentProject.layers.length <= 1) {
      alert('至少需要保留一个图层')
      return
    }
    setCurrentProject((prev) => ({
      ...prev,
      layers: prev.layers.filter((l) => l.id !== id).map((l, i) => ({ ...l, order: i })),
      updatedAt: Date.now(),
    }))
    if (selectedLayerId === id) {
      setSelectedLayerId(null)
    }
    renderCompleteRef.current = false
  }

  const moveLayer = (id: string, direction: 'up' | 'down') => {
    const layers = [...currentProject.layers].sort((a, b) => a.order - b.order)
    const index = layers.findIndex((l) => l.id === id)
    if (index === -1) return
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= layers.length) return
    const temp = layers[index].order
    layers[index].order = layers[newIndex].order
    layers[newIndex].order = temp
    setCurrentProject((prev) => ({ ...prev, layers: [...layers], updatedAt: Date.now() }))
    renderCompleteRef.current = false
  }

  const handleImportImage = (layerId: string) => {
    setImportingLayerId(layerId)
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !importingLayerId) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const result = event.target?.result as string
      updateLayer(importingLayerId, { imageData: result })
      setImportingLayerId(null)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleLayerDrag = (layerId: string, offsetX: number, offsetY: number) => {
    updateLayer(layerId, { offsetX, offsetY })
  }

  const handleSaveProject = () => {
    const existingIndex = projects.findIndex((p) => p.id === currentProject.id)
    let updatedProjects: Project[]
    if (existingIndex >= 0) {
      updatedProjects = [...projects]
      updatedProjects[existingIndex] = currentProject
    } else {
      updatedProjects = [...projects, currentProject]
    }
    setProjects(updatedProjects)
    saveProjects(updatedProjects)
    saveCurrentProjectId(currentProject.id)
    alert('方案已保存到本地存储')
  }

  const handleLoadProject = (id: string) => {
    const project = projects.find((p) => p.id === id)
    if (project) {
      setCurrentProject(project)
      saveCurrentProjectId(id)
      setSelectedLayerId(null)
      renderCompleteRef.current = false
    }
  }

  const handleDeleteProject = (id: string) => {
    if (!confirm('确定要删除这个方案吗？')) return
    const updatedProjects = projects.filter((p) => p.id !== id)
    setProjects(updatedProjects)
    saveProjects(updatedProjects)
    if (currentProject.id === id) {
      setCurrentProject(createDefaultProject())
      saveCurrentProjectId('')
    }
  }

  const handleNewProject = () => {
    const newProject = createDefaultProject()
    setCurrentProject(newProject)
    setSelectedLayerId(null)
    renderCompleteRef.current = false
  }

  const handleResetView = () => {
    updateCurrentProject({ zoom: 1, panX: 0, panY: 0 })
  }

  const handleRenderComplete = useCallback(() => {
    renderCompleteRef.current = true
  }, [])

  const waitForRender = (): Promise<void> => {
    return new Promise((resolve) => {
      if (renderCompleteRef.current) {
        resolve()
        return
      }
      const check = () => {
        if (renderCompleteRef.current) {
          resolve()
        } else {
          setTimeout(check, 50)
        }
      }
      setTimeout(check, 50)
    })
  }

  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }

  const renderToCanvas = async (exportCanvas: HTMLCanvasElement, project: Project) => {
    const ctx = exportCanvas.getContext('2d')
    if (!ctx) return

    exportCanvas.width = project.canvasWidth
    exportCanvas.height = project.canvasHeight

    ctx.fillStyle = '#f5f0e8'
    ctx.fillRect(0, 0, project.canvasWidth, project.canvasHeight)

    const sortedLayers = [...project.layers].sort((a, b) => a.order - b.order)

    for (const layer of sortedLayers) {
      if (!layer.visible) continue
      ctx.save()
      ctx.globalAlpha = layer.opacity
      ctx.translate(layer.offsetX, layer.offsetY)

      if (layer.imageData) {
        try {
          const img = await loadImage(layer.imageData)
          ctx.save()
          ctx.drawImage(img, 0, 0, project.canvasWidth, project.canvasHeight)
          ctx.globalCompositeOperation = 'source-in'
          ctx.fillStyle = layer.color
          ctx.fillRect(0, 0, project.canvasWidth, project.canvasHeight)
          ctx.restore()

          if (layer.roughness > 0) {
            const imageData = ctx.getImageData(layer.offsetX, layer.offsetY, project.canvasWidth, project.canvasHeight)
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
        ctx.fillRect(padding, padding, project.canvasWidth - padding * 2, project.canvasHeight - padding * 2)
        ctx.globalAlpha = layer.opacity

        ctx.strokeStyle = layer.color
        ctx.lineWidth = 3
        ctx.strokeRect(padding, padding, project.canvasWidth - padding * 2, project.canvasHeight - padding * 2)

        ctx.font = 'bold 24px serif'
        ctx.textAlign = 'center'
        ctx.fillStyle = layer.color
        ctx.fillText(layer.name, project.canvasWidth / 2, project.canvasHeight / 2)
      }

      if (project.showLayerNumbers) {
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
  }

  const handleExport = useCallback(async (format: 'png' | 'svg' | 'json') => {
    if (format === 'json') {
      const data = JSON.stringify(currentProject, null, 2)
      downloadFile(data, `${currentProject.name}.json`, 'application/json')
    } else if (format === 'png') {
      const exportCanvas = document.createElement('canvas')
      await renderToCanvas(exportCanvas, currentProject)
      exportCanvas.toBlob((blob) => {
        if (blob) {
          downloadFile(blob, `${currentProject.name}.png`, 'image/png')
        }
      })
    } else if (format === 'svg') {
      const sortedLayers = [...currentProject.layers].sort((a, b) => a.order - b.order)
      let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${currentProject.canvasWidth}" height="${currentProject.canvasHeight}" viewBox="0 0 ${currentProject.canvasWidth} ${currentProject.canvasHeight}">`
      svgContent += `<rect width="100%" height="100%" fill="#f5f0e8"/>`

      for (const layer of sortedLayers) {
        if (!layer.visible) continue
        svgContent += `<g transform="translate(${layer.offsetX}, ${layer.offsetY})" opacity="${layer.opacity}">`

        if (layer.imageData) {
          svgContent += `<defs>`
          svgContent += `<filter id="rough-${layer.id}" x="0" y="0" width="100%" height="100%">`
          if (layer.roughness > 0) {
            svgContent += `<feTurbulence type="fractalNoise" baseFrequency="${layer.roughness * 0.01}" numOctaves="2" result="noise"/>`
            svgContent += `<feDisplacementMap in="SourceGraphic" in2="noise" scale="${layer.roughness * 0.5}" xChannelSelector="R" yChannelSelector="G"/>`
          }
          svgContent += `</filter>`
          svgContent += `</defs>`
          svgContent += `<image href="${layer.imageData}" width="${currentProject.canvasWidth}" height="${currentProject.canvasHeight}" filter="url(#rough-${layer.id})"/>`
          svgContent += `<rect width="${currentProject.canvasWidth}" height="${currentProject.canvasHeight}" fill="${layer.color}" style="mix-blend-mode: multiply; opacity: ${layer.opacity}"/>`
        } else {
          const padding = 60 + layer.order * 20
          svgContent += `<rect x="${padding}" y="${padding}" width="${currentProject.canvasWidth - padding * 2}" height="${currentProject.canvasHeight - padding * 2}" fill="${layer.color}" fill-opacity="0.3" stroke="${layer.color}" stroke-width="3"/>`
          svgContent += `<text x="${currentProject.canvasWidth / 2}" y="${currentProject.canvasHeight / 2}" font-family="serif" font-size="24" text-anchor="middle" fill="${layer.color}">${layer.name}</text>`
        }

        if (currentProject.showLayerNumbers) {
          svgContent += `<text x="20" y="${30 + layer.order * 25}" font-family="sans-serif" font-size="16" font-weight="bold" fill="${layer.color}" stroke="#fff" stroke-width="3" paint-order="stroke">${layer.order + 1}. ${layer.name}</text>`
        }

        svgContent += `</g>`
      }
      svgContent += '</svg>'
      downloadFile(svgContent, `${currentProject.name}.svg`, 'image/svg+xml')
    }
  }, [currentProject])

  return (
    <div className="app">
      <Toolbar
        project={currentProject}
        projects={projects}
        onProjectChange={updateCurrentProject}
        onSaveProject={handleSaveProject}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        onNewProject={handleNewProject}
        onExport={handleExport}
        onResetView={handleResetView}
      />
      <div className="main-content">
        <LayerPanel
          layers={currentProject.layers}
          selectedLayerId={selectedLayerId}
          onSelectLayer={setSelectedLayerId}
          onUpdateLayer={updateLayer}
          onAddLayer={addLayer}
          onDeleteLayer={deleteLayer}
          onMoveLayer={moveLayer}
          onImportImage={handleImportImage}
        />
        <Canvas
          layers={currentProject.layers}
          canvasWidth={currentProject.canvasWidth}
          canvasHeight={currentProject.canvasHeight}
          showGuides={currentProject.showGuides}
          showLayerNumbers={currentProject.showLayerNumbers}
          zoom={currentProject.zoom}
          panX={currentProject.panX}
          panY={currentProject.panY}
          selectedLayerId={selectedLayerId}
          onZoomChange={(zoom) => updateCurrentProject({ zoom })}
          onPanChange={(panX, panY) => updateCurrentProject({ panX, panY })}
          onLayerDrag={handleLayerDrag}
          onRenderComplete={handleRenderComplete}
        />
      </div>
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        accept="image/*"
        onChange={handleFileChange}
      />
      <div className="status-bar">
        <span>画布: {currentProject.canvasWidth} × {currentProject.canvasHeight}</span>
        <span>图层数: {currentProject.layers.length}</span>
        <span>缩放: {Math.round(currentProject.zoom * 100)}%</span>
        <span className="help-text">Alt+拖拽平移画布 | 滚轮缩放 | 点击图层区域拖拽调整位置</span>
      </div>
    </div>
  )
}

export default App
