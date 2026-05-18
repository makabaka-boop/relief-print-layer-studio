export interface LayerConfig {
  id: string
  name: string
  color: string
  opacity: number
  offsetX: number
  offsetY: number
  roughness: number
  visible: boolean
  printOrder: number
  imageData: string | null
  imageWidth: number
  imageHeight: number
}

export interface Scheme {
  id: string
  name: string
  layers: LayerConfig[]
  createdAt: number
}

export interface GuideLine {
  id: string
  orientation: 'horizontal' | 'vertical'
  position: number
}

export interface AppState {
  layers: LayerConfig[]
  guides: GuideLine[]
  showGuides: boolean
  zoomLevel: number
  canvasWidth: number
  canvasHeight: number
}

export const DEFAULT_LAYER_COLORS: Record<string, string> = {
  '黑版': '#1a1a1a',
  '红版': '#c0392b',
  '金版': '#d4a017',
  '蓝版': '#2471a3',
  '绿版': '#1e8449',
}

export function createDefaultLayer(
  name: string,
  printOrder: number,
  color?: string
): LayerConfig {
  return {
    id: crypto.randomUUID(),
    name,
    color: color || DEFAULT_LAYER_COLORS[name] || '#333333',
    opacity: 0.85,
    offsetX: 0,
    offsetY: 0,
    roughness: 0,
    visible: true,
    printOrder,
    imageData: null,
    imageWidth: 0,
    imageHeight: 0,
  }
}
