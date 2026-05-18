export interface PrintLayer {
  id: string
  name: string
  order: number
  visible: boolean
  color: string
  opacity: number
  offsetX: number
  offsetY: number
  roughness: number
  imageDataUrl: string
  noiseSeed: number
}

export interface PrintScheme {
  id: string
  name: string
  layers: PrintLayer[]
  settings?: GlobalSettings
  createdAt: number
  updatedAt: number
}

export interface GlobalSettings {
  canvasWidth: number
  canvasHeight: number
  showRefLines: boolean
  zoomMode: 'none' | 'magnifier' | 'fit'
  magnifierZoom: number
  magnifierRadius: number
}
