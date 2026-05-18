export interface Layer {
  id: string
  name: string
  color: string
  opacity: number
  offsetX: number
  offsetY: number
  roughness: number
  visible: boolean
  imageData: string | null
  order: number
}

export interface Project {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  layers: Layer[]
  canvasWidth: number
  canvasHeight: number
  showGuides: boolean
  showLayerNumbers: boolean
  zoom: number
  panX: number
  panY: number
}

export type ExportFormat = 'png' | 'svg' | 'json'
