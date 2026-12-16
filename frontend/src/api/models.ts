import { api } from './client'
import type { AIImageModelItem, AIModelItem } from '../types'

export const modelsApi = {
  list: (signal?: AbortSignal) => api.get<AIModelItem[]>('/models', { signal }),
  listImage: () => api.get<AIImageModelItem[]>('/models/image'),
}
