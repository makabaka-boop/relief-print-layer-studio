import { Layer, Project } from './types'

const STORAGE_KEY = 'relief_print_projects'
const CURRENT_PROJECT_KEY = 'relief_print_current_project'

export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

export const createDefaultLayer = (name: string, color: string, order: number): Layer => ({
  id: generateId(),
  name,
  color,
  opacity: 1,
  offsetX: 0,
  offsetY: 0,
  roughness: 0,
  visible: true,
  imageData: null,
  order,
})

export const createDefaultProject = (): Project => ({
  id: generateId(),
  name: '未命名方案',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  layers: [
    createDefaultLayer('黑版', '#1a1a1a', 0),
    createDefaultLayer('红版', '#c41e3a', 1),
    createDefaultLayer('金版', '#d4af37', 2),
  ],
  canvasWidth: 600,
  canvasHeight: 800,
  showGuides: true,
  showLayerNumbers: true,
  zoom: 1,
  panX: 0,
  panY: 0,
})

export const saveProjects = (projects: Project[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  } catch (e) {
    console.error('保存项目失败:', e)
  }
}

export const loadProjects = (): Project[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch (e) {
    console.error('加载项目失败:', e)
    return []
  }
}

export const saveCurrentProjectId = (id: string): void => {
  localStorage.setItem(CURRENT_PROJECT_KEY, id)
}

export const loadCurrentProjectId = (): string | null => {
  return localStorage.getItem(CURRENT_PROJECT_KEY)
}

export const downloadFile = (content: string | Blob, filename: string, mimeType: string): void => {
  let blob: Blob
  if (typeof content === 'string') {
    blob = new Blob([content], { type: mimeType })
  } else {
    blob = content
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
