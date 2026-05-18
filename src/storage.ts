import { Scheme, LayerConfig, GuideLine } from './types'

const SCHEMES_KEY = 'relief_print_schemes'
const LAYERS_KEY = 'relief_print_layers'
const UI_STATE_KEY = 'relief_print_ui_state'

export interface UIState {
  guides: GuideLine[]
  showGuides: boolean
  zoom: number
}

export function saveSchemes(schemes: Scheme[]): void {
  try {
    localStorage.setItem(SCHEMES_KEY, JSON.stringify(schemes))
  } catch {
    console.warn('保存方案失败：localStorage 可能已满')
  }
}

export function loadSchemes(): Scheme[] {
  try {
    const raw = localStorage.getItem(SCHEMES_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function saveCurrentLayers(layers: LayerConfig[]): void {
  try {
    localStorage.setItem(LAYERS_KEY, JSON.stringify(layers))
  } catch {
    console.warn('保存图层失败：localStorage 可能已满')
  }
}

export function loadCurrentLayers(): LayerConfig[] | null {
  try {
    const raw = localStorage.getItem(LAYERS_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveUIState(state: UIState): void {
  try {
    localStorage.setItem(UI_STATE_KEY, JSON.stringify(state))
  } catch {
    console.warn('保存 UI 状态失败：localStorage 可能已满')
  }
}

export function loadUIState(): UIState | null {
  try {
    const raw = localStorage.getItem(UI_STATE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
