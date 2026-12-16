import { LONG_REQUEST, api } from './client'
import type { UploadOptions } from './client'
import type { ChatImageAttachment, ImageLibraryAsset, ImageLibraryListResult, ImageLibraryMode, ImageLibrarySource } from '../types'

export type ImageLibrarySelectionMode = 'ids' | 'all' | 'none' | 'delta'
export type ImageLibrarySettingsScope = 'all' | 'shared' | 'unshared'

export interface ImageLibrarySettings {
  mode: ImageLibraryMode
  updated_at: string | null
  total_assets?: number | null
  shared_count?: number | null
}

export interface ImageLibrarySettingsAssetPage {
  items: ImageLibraryAsset[]
  total: number
  page: number
  page_size: number
  total_assets: number
  shared_count: number
}

export interface ImageLibrarySettingsUpdatePayload {
  mode: ImageLibraryMode
  selection_mode?: ImageLibrarySelectionMode
  shared_asset_ids?: string[]
  add_asset_ids?: string[]
  remove_asset_ids?: string[]
}

export const imageLibraryApi = {
  settings: () => api.get<ImageLibrarySettings>('/image-library/settings'),
  settingsAssets: () => api.get<ImageLibraryAsset[]>('/image-library/settings/assets'),
  settingsAssetsPage: (params: { q?: string; scope?: ImageLibrarySettingsScope; page?: number; page_size?: number } = {}) => {
    const query = new URLSearchParams()
    if (params.q) query.set('q', params.q)
    if (params.scope) query.set('scope', params.scope)
    if (params.page) query.set('page', String(params.page))
    if (params.page_size) query.set('page_size', String(params.page_size))
    const suffix = query.toString()
    return api.get<ImageLibrarySettingsAssetPage>(`/image-library/settings/assets/page${suffix ? `?${suffix}` : ''}`)
  },
  updateSettings: (
    modeOrPayload: ImageLibraryMode | ImageLibrarySettingsUpdatePayload,
    sharedAssetIds?: string[],
  ) => {
    const body: ImageLibrarySettingsUpdatePayload = typeof modeOrPayload === 'string'
      ? { mode: modeOrPayload, selection_mode: 'ids', shared_asset_ids: sharedAssetIds ?? [] }
      : modeOrPayload
    return api.put<ImageLibrarySettings>('/image-library/settings', body)
  },
  list: (params: { q?: string; source?: 'all' | ImageLibrarySource; page?: number; page_size?: number } = {}) => {
    const query = new URLSearchParams()
    if (params.q) query.set('q', params.q)
    if (params.source) query.set('source', params.source)
    if (params.page) query.set('page', String(params.page))
    if (params.page_size) query.set('page_size', String(params.page_size))
    return api.get<ImageLibraryListResult>(`/image-library/assets?${query.toString()}`)
  },
  upload: (documentId: number, files: File[], options?: UploadOptions) => {
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    return api.upload<ImageLibraryAsset[]>(`/image-library/assets/upload?document_id=${documentId}`, formData, options)
  },
  importSearch: (documentId: number, candidateToken: string) =>
    api.post<ImageLibraryAsset>('/image-library/assets/import-search', { document_id: documentId, candidate_token: candidateToken }, LONG_REQUEST),
  rename: (assetId: string, name: string) =>
    api.patch<ImageLibraryAsset>(`/image-library/assets/${encodeURIComponent(assetId)}`, { name }),
  referenceChat: (assetId: string, documentId: number) =>
    api.post<ChatImageAttachment>(`/image-library/assets/${encodeURIComponent(assetId)}/chat-reference`, { document_id: documentId }),
  referenceChatMany: (assetIds: string[], documentId: number) =>
    api.post<ChatImageAttachment[]>('/image-library/assets/chat-references', { document_id: documentId, asset_ids: assetIds }),
  remove: (assetId: string) => api.delete<void>(`/image-library/assets/${encodeURIComponent(assetId)}`),
  removeMany: (assetIds: string[]) => api.post<void>('/image-library/assets/bulk-delete', { asset_ids: assetIds }),
  setCover: (assetId: string, documentId: number) =>
    api.post<ImageLibraryAsset>(`/image-library/assets/${encodeURIComponent(assetId)}/cover`, { document_id: documentId }),
}
