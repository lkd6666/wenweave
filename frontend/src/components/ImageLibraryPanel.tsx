import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, ClipboardEvent as ReactClipboardEvent, DragEvent } from 'react'
import { Alert, Button, Checkbox, Dropdown, Empty, Grid, Image, Input, InputNumber, Modal, Pagination, Popconfirm, Select, Space, Spin, Tabs, Tag, Tooltip, Typography } from 'antd'
import { DeleteOutlined, EditOutlined, EyeOutlined, LinkOutlined, MoreOutlined, PaperClipOutlined, PictureOutlined, ReloadOutlined, StopOutlined, UploadOutlined } from '@ant-design/icons'
import { imageLibraryApi } from '../api/imageLibrary'
import { MAX_CHAT_IMAGES_PER_MESSAGE } from '../api/chat'
import { imageGenerationsApi } from '../api/imageGenerations'
import { imageSearchesApi } from '../api/imageSearches'
import { modelsApi } from '../api/models'
import { ApiError } from '../api/client'
import ImageUploadProgress from './ImageUploadProgress'
import { FriendlyErrorAlert } from './FriendlyErrorAlert'
import { appMessage, appModal } from '../theme/appFeedback'
import { runImageUploads } from '../utils/imageUpload'
import useImageUploadProgress from '../hooks/useImageUploadProgress'
import { useOperationScope } from '../hooks/useOperationScope'
import type { AIImageModelItem, ImageGenerationItem, ImageLibraryAsset, ImageLibrarySource, ImageSearchCandidate, ImageSearchOrientation, ImageSearchResult, PreviewImageTarget } from '../types'
import './ResourcePanelsPolish.css'

const { Text } = Typography
const PAGE_SIZE = 18
const SEARCH_DEBOUNCE_MS = 250

interface Props {
  documentId: number
  sessionId: number | null
  initialModelId?: number | null
  disabled?: boolean
  uploadDisabled?: boolean
  applicationTarget: 'image' | 'block' | 'caret' | null
  selectedImage: PreviewImageTarget | null
  onApply: (url: string, alt: string) => boolean
  onSetCover: (assetId: string) => Promise<void>
  onReference: (assetIds: string[]) => Promise<boolean>
  referenceDisabled?: boolean
  command?: { id: number; tab: 'library' | 'search' | 'generate'; editCurrentImage?: boolean } | null
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? String(error.detail) : fallback
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"], .cm-editor'))
}

function extractClipboardImageFiles(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) return []
  return Array.from(clipboardData.items ?? []).flatMap((item, index) => {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) return []
    const blob = item.getAsFile()
    if (!blob) return []
    const extension = item.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png'
    return [new File([blob], `pasted-image-${Date.now()}-${index}.${extension}`, { type: item.type })]
  })
}

function safeExternalUrl(raw: string | undefined | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!/^https?:\/\//i.test(trimmed)) return null
  return trimmed
}

const sourceLabels: Record<ImageLibrarySource, string> = { upload: '上传', ai: 'AI', search: '搜图' }
const handledPasteEvents = new WeakSet<Event>()

function ImagePreviewAction({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false)
  return <>
    <Button size="small" title="预览图片" aria-label={`预览图片：${alt}`} icon={<EyeOutlined />} onClick={() => setOpen(true)} />
    {open && <span className="image-library-preview-source" aria-hidden="true">
      <Image src={src} alt={alt} preview={{ visible: open, onVisibleChange: setOpen }} />
    </span>}
  </>
}

function ImageCardTitle({ text }: { text: string }) {
  const value = text.trim() || '图片'
  return <strong title={value}>{value}</strong>
}

function MobileImageActions({ onRename, onRemove }: {
  onRename: () => void
  onRemove: () => void
}) {
  return <Dropdown
    trigger={['click']}
    menu={{
      items: [
        { key: 'rename', icon: <EditOutlined />, label: '重命名' },
        { key: 'remove', icon: <DeleteOutlined />, label: '移出图库', danger: true },
      ],
      onClick: ({ key }) => {
        if (key === 'rename') onRename()
        if (key === 'remove') appModal.confirm({
          title: '从图片库移出这张图片？',
          content: '不会影响文章和历史版本中的图片。',
          okText: '移出',
          okButtonProps: { danger: true },
          cancelText: '取消',
          onOk: onRemove,
        })
      },
    }}
  >
    <Button className="image-library-mobile-more" size="small" aria-label="更多图片操作" icon={<MoreOutlined />} />
  </Dropdown>
}

export default function ImageLibraryPanel({ documentId, sessionId, initialModelId = null, disabled, uploadDisabled = false, applicationTarget, selectedImage, onApply, onSetCover, onReference, referenceDisabled, command = null }: Props) {
  const screens = Grid.useBreakpoint()
  const isCompactScreen = screens.lg === false
  const ownsApplication = useOperationScope(`${documentId}:${Boolean(disabled)}`)
  const [tab, setTab] = useState<'library' | 'search' | 'generate'>('library')
  const [assets, setAssets] = useState<ImageLibraryAsset[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [mode, setMode] = useState<'personal' | 'shared'>('personal')
  const [queryInput, setQueryInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [source, setSource] = useState<'all' | ImageLibrarySource>('all')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useImageUploadProgress()
  const uploadInProgressRef = useRef(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [renaming, setRenaming] = useState<ImageLibraryAsset | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [savingRename, setSavingRename] = useState(false)
  const [settingCoverId, setSettingCoverId] = useState('')
  const [referencingId, setReferencingId] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [searchOrientation, setSearchOrientation] = useState<ImageSearchOrientation>('any')
  const [searchResult, setSearchResult] = useState<ImageSearchResult | null>(null)
  const [searching, setSearching] = useState(false)
  const [applyingSearchAction, setApplyingSearchAction] = useState<{ id: string; mode: 'apply' | 'cover' } | null>(null)

  const [models, setModels] = useState<AIImageModelItem[]>([])
  const [modelId, setModelId] = useState<number | null>(initialModelId)
  const [generations, setGenerations] = useState<ImageGenerationItem[]>([])
  const [prompt, setPrompt] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [aspectRatio, setAspectRatio] = useState<'square' | 'portrait' | 'landscape'>('landscape')
  const [quality, setQuality] = useState('auto')
  const [timeoutSeconds, setTimeoutSeconds] = useState(180)
  const [editCurrentImage, setEditCurrentImage] = useState(false)
  const [creating, setCreating] = useState(false)
  const [refreshingGeneration, setRefreshingGeneration] = useState(false)
  const searchCacheRef = useRef(new Map<string, ImageSearchResult>())
  const generationRefreshRef = useRef<Promise<ImageGenerationItem> | null>(null)
  const uploadInputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)
  const [dragActive, setDragActive] = useState(false)

  useEffect(() => { setApplyingSearchAction(null) }, [ownsApplication])

  useEffect(() => {
    if (!command) return
    setTab(command.tab)
    setEditCurrentImage(Boolean(command.editCurrentImage))
  }, [command])

  useEffect(() => {
    if (!selectedImage && editCurrentImage) {
      setEditCurrentImage(false)
    }
  }, [editCurrentImage, selectedImage])

  useEffect(() => {
    if (queryInput === debouncedQuery) return undefined
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput)
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [debouncedQuery, queryInput])

  const loadLibrary = useCallback(async (nextPage: number) => {
    setLoading(true)
    try {
      const result = await imageLibraryApi.list({ q: debouncedQuery.trim(), source, page: nextPage, page_size: PAGE_SIZE })
      if (result.items.length === 0 && result.total > 0 && nextPage > 1) {
        const fallbackPage = Math.max(1, Math.min(nextPage - 1, Math.ceil(result.total / PAGE_SIZE)))
        const fallbackResult = await imageLibraryApi.list({ q: debouncedQuery.trim(), source, page: fallbackPage, page_size: PAGE_SIZE })
        setPage(fallbackPage)
        setAssets(fallbackResult.items)
        setTotal(fallbackResult.total)
        setMode(fallbackResult.mode)
        return
      }
      setAssets(result.items)
      setTotal(result.total)
      setMode(result.mode)
    } catch (error) {
      appMessage.error(errorMessage(error, '加载图片库失败'))
    } finally {
      setLoading(false)
    }
  }, [debouncedQuery, source])

  useEffect(() => { void loadLibrary(1); setPage(1); setSelectedIds([]) }, [documentId, debouncedQuery, source, loadLibrary])

  const toggleSelection = (assetId: string, checked: boolean) => {
    if (checked && selectedIds.length >= MAX_CHAT_IMAGES_PER_MESSAGE) {
      appMessage.warning(`最多选择 ${MAX_CHAT_IMAGES_PER_MESSAGE} 张图片`)
      return
    }
    setSelectedIds((ids) => checked ? ids.includes(assetId) ? ids : [...ids, assetId].slice(0, MAX_CHAT_IMAGES_PER_MESSAGE) : ids.filter((id) => id !== assetId))
  }

  const selectedOnPage = assets.filter((asset) => selectedIds.includes(asset.id)).length
  const togglePageSelection = (checked: boolean) => {
    const pageIds = new Set(assets.map((asset) => asset.id))
    if (!checked) {
      setSelectedIds((ids) => ids.filter((id) => !pageIds.has(id)))
      return
    }
    const nextIds = [...new Set([...selectedIds, ...pageIds])]
    if (nextIds.length > MAX_CHAT_IMAGES_PER_MESSAGE) appMessage.warning(`最多选择 ${MAX_CHAT_IMAGES_PER_MESSAGE} 张图片`)
    setSelectedIds(nextIds.slice(0, MAX_CHAT_IMAGES_PER_MESSAGE))
  }

  useEffect(() => {
    if (tab !== 'generate') return
    void Promise.all([modelsApi.listImage(), imageGenerationsApi.list(documentId)]).then(([nextModels, nextGenerations]) => {
      setModels(nextModels)
      setGenerations(nextGenerations)
      setModelId((current) => {
        if (current !== null && nextModels.some((item) => item.id === current)) return current
        return initialModelId ?? nextModels.find((item) => item.is_default)?.id ?? nextModels[0]?.id ?? null
      })
    }).catch((error) => appMessage.error(errorMessage(error, '加载图片模型失败')))
  }, [documentId, initialModelId, tab])

  const selectedModel = models.find((item) => item.id === modelId) ?? null
  const editCapableModels = useMemo(
    () => models.filter((item) => (item.operations ?? []).includes('edit')),
    [models],
  )
  const selectedModelSupportsEdit = Boolean(selectedModel && (selectedModel.operations ?? []).includes('edit'))

  // 自动校正不兼容的宽高比与质量设置
  useEffect(() => {
    if (!selectedModel) return
    const supportedRatios = selectedModel.supported_aspect_ratios.length
      ? selectedModel.supported_aspect_ratios
      : (['landscape', 'portrait', 'square'] as const)
    if (!supportedRatios.includes(aspectRatio)) {
      setAspectRatio(supportedRatios[0])
    }
    const supportedQualities = selectedModel.supported_qualities.length
      ? selectedModel.supported_qualities
      : ['auto']
    if (!supportedQualities.includes(quality)) {
      setQuality(supportedQualities[0])
    }
  }, [aspectRatio, quality, selectedModel])

  // 勾选编辑当前图片时，若当前模型不支持 edit，自动切换到首个支持编辑的模型
  useEffect(() => {
    if (!editCurrentImage || !models.length || selectedModelSupportsEdit) return
    if (editCapableModels.length > 0) {
      setModelId(editCapableModels[0].id)
    }
  }, [editCapableModels, editCurrentImage, models.length, selectedModelSupportsEdit])

  const activeGeneration = generations.find((item) => ['pending', 'running'].includes(item.status)) ?? null
  const refreshGeneration = useCallback(async (generationId: string, showError = false) => {
    const existingRequest = generationRefreshRef.current
    if (existingRequest) {
      try { await existingRequest } catch (error) { if (showError) appMessage.error(errorMessage(error, '刷新图片任务失败')) }
      return
    }
    const request = imageGenerationsApi.get(documentId, generationId)
    generationRefreshRef.current = request
    try {
      const next = await request
      setGenerations((items) => items.map((item) => item.id === next.id ? next : item))
      if (next.status === 'succeeded') void loadLibrary(1)
    } catch (error) {
      if (showError) appMessage.error(errorMessage(error, '刷新图片任务失败'))
    } finally {
      if (generationRefreshRef.current === request) generationRefreshRef.current = null
    }
  }, [documentId, loadLibrary])

  useEffect(() => {
    if (tab !== 'generate' || !activeGeneration) return
    const timer = window.setInterval(() => {
      void refreshGeneration(activeGeneration.id)
    }, 1800)
    return () => window.clearInterval(timer)
  }, [activeGeneration, refreshGeneration, tab])

  const manualRefreshGeneration = async () => {
    if (!activeGeneration || refreshingGeneration) return
    setRefreshingGeneration(true)
    try { await refreshGeneration(activeGeneration.id, true) } finally { setRefreshingGeneration(false) }
  }

  const allGenerated = useMemo(() => generations.flatMap((generation) => generation.assets.map((asset) => ({ generation, asset }))), [generations])
  const apply = (url: string, alt: string) => {
    if (!ownsApplication() || disabled) return false
    if (!applicationTarget || !onApply(url, alt)) {
      appMessage.warning('请先在画布中放置光标、选择一个块或点击现有图片')
      return false
    }
    appMessage.success(applicationTarget === 'image' ? '已替换当前图片，可按 Ctrl+Z 撤销' : '已插入图片，可按 Ctrl+Z 撤销')
    return true
  }

  const uploadFiles = useCallback((files: File[]) => {
    if (!files.length || uploadInProgressRef.current || uploadDisabled) return
    const imageFiles = files.filter((file) => file.type.startsWith('image/'))
    if (imageFiles.length !== files.length) appMessage.warning('仅支持上传图片文件')
    if (!imageFiles.length) return
    const batch = imageFiles.slice(0, MAX_CHAT_IMAGES_PER_MESSAGE)
    if (imageFiles.length > MAX_CHAT_IMAGES_PER_MESSAGE) appMessage.warning(`每次最多上传 ${MAX_CHAT_IMAGES_PER_MESSAGE} 张图片`)
    uploadInProgressRef.current = true
    setUploading(true)
    void runImageUploads([{
      size: batch.reduce((size, file) => size + file.size, 0), count: batch.length,
      run: (onProgress) => imageLibraryApi.upload(documentId, batch, { onProgress }),
    }], setUploadProgress).then(async ([result]) => {
      if (result?.status === 'fulfilled') {
        appMessage.success(`已上传 ${batch.length} 张图片`)
        setPage(1)
        await loadLibrary(1)
      } else if (result?.status === 'rejected') {
        appMessage.error(errorMessage(result.reason, '上传图片失败'))
      }
    }).finally(() => {
      uploadInProgressRef.current = false
      setUploading(false)
    })
  }, [uploadDisabled, documentId, loadLibrary, setUploadProgress])

  useEffect(() => {
    if (tab !== 'library' || uploadDisabled) return undefined
    const handleDocumentPaste = (event: globalThis.ClipboardEvent) => {
      if (event.defaultPrevented || handledPasteEvents.has(event) || uploadInProgressRef.current) return
      if (isEditableTarget(event.target)) return
      const files = extractClipboardImageFiles(event.clipboardData)
      if (!files.length) return
      handledPasteEvents.add(event)
      event.preventDefault()
      uploadFiles(files)
    }
    document.addEventListener('paste', handleDocumentPaste)
    return () => document.removeEventListener('paste', handleDocumentPaste)
  }, [tab, uploadDisabled, uploadFiles])

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    uploadFiles(files)
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (uploadDisabled || uploading) return
    dragDepthRef.current += 1
    setDragActive(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!uploadDisabled && !uploading) event.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepthRef.current -= 1
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0
      setDragActive(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepthRef.current = 0
    setDragActive(false)
    uploadFiles(Array.from(event.dataTransfer.files))
  }

  const handlePaste = (event: ReactClipboardEvent<HTMLDivElement>) => {
    if (uploadDisabled || uploading || isEditableTarget(event.target)) return
    if (handledPasteEvents.has(event.nativeEvent)) return
    const files = extractClipboardImageFiles(event.clipboardData)
    if (!files.length) return
    handledPasteEvents.add(event.nativeEvent)
    event.preventDefault()
    uploadFiles(files)
  }

  const rename = async () => {
    if (!renaming || !renameValue.trim()) return
    setSavingRename(true)
    try {
      const updated = await imageLibraryApi.rename(renaming.id, renameValue.trim())
      setAssets((items) => items.map((item) => item.id === updated.id ? updated : item))
      setRenaming(null)
      appMessage.success('图片名称已更新')
    } catch (error) {
      appMessage.error(errorMessage(error, '重命名失败'))
    } finally {
      setSavingRename(false)
    }
  }

  const remove = async (ids: string[]) => {
    try {
      if (ids.length === 1) await imageLibraryApi.remove(ids[0])
      else await imageLibraryApi.removeMany(ids)
      const remainingOnPage = assets.filter((item) => !ids.includes(item.id)).length
      const nextPage = remainingOnPage === 0 && page > 1 ? page - 1 : page
      setSelectedIds([])
      if (nextPage !== page) setPage(nextPage)
      appMessage.success(ids.length === 1 ? '已移出图片库' : `已移出 ${ids.length} 张图片`)
      await loadLibrary(nextPage)
    } catch (error) {
      appMessage.error(errorMessage(error, '移出图片库失败'))
    }
  }

  const setCover = async (assetId: string) => {
    setSettingCoverId(assetId)
    try { await onSetCover(assetId) } finally { setSettingCoverId('') }
  }

  const reference = async (selection: string | string[]) => {
    const assetIds = typeof selection === 'string' ? [selection] : selection
    if (referencingId || referenceDisabled) return
    setReferencingId(assetIds.length === 1 ? assetIds[0] : 'batch')
    try {
      if (await onReference(assetIds)) {
        setSelectedIds([])
        appMessage.success('已引用到对话')
      }
    } finally {
      setReferencingId('')
    }
  }

  const searchImages = async (nextPage = 1, orientationOverride?: ImageSearchOrientation) => {
    const value = searchQuery.trim()
    if (value.length < 2) { appMessage.warning('请输入至少 2 个字符的搜图关键词'); return }
    const orientation = orientationOverride ?? searchOrientation
    const key = JSON.stringify([documentId, value, nextPage, orientation])
    setSearching(true)
    try {
      const cached = searchCacheRef.current.get(key)
      const result = cached ?? await imageSearchesApi.search(documentId, { query: value, page: nextPage, orientation })
      searchCacheRef.current.set(key, result)
      setSearchResult(result)
    } catch (error) {
      appMessage.error(errorMessage(error, '搜图服务暂时不可用'))
    } finally {
      setSearching(false)
    }
  }

  const applySearch = async (candidate: ImageSearchCandidate) => {
    if (!ownsApplication() || disabled) return
    if (!applicationTarget) { appMessage.warning('请先在画布中选择图片位置'); return }
    setApplyingSearchAction({ id: candidate.id, mode: 'apply' })
    try {
      const asset = await imageLibraryApi.importSearch(documentId, candidate.token)
      if (!ownsApplication()) return
      if (apply(asset.url, asset.name)) {
        setPage(1)
        await loadLibrary(1)
      } else {
        await imageLibraryApi.remove(asset.id).catch(() => undefined)
      }
    } catch (error) {
      if (!ownsApplication()) return
      appMessage.error(errorMessage(error, '保存搜索图片失败'))
    } finally {
      if (ownsApplication()) setApplyingSearchAction(null)
    }
  }

  const setSearchCover = async (candidate: ImageSearchCandidate) => {
    if (!ownsApplication() || disabled) return
    setApplyingSearchAction({ id: candidate.id, mode: 'cover' })
    let asset: ImageLibraryAsset | null = null
    try {
      asset = await imageLibraryApi.importSearch(documentId, candidate.token)
      if (!ownsApplication()) return
      await onSetCover(asset.id)
      if (!ownsApplication()) return
      setPage(1)
      await loadLibrary(1)
    } catch (error) {
      if (!ownsApplication()) return
      if (asset) await imageLibraryApi.remove(asset.id).catch(() => undefined)
      if (!asset) {
        appMessage.error(errorMessage(error, '设置搜索图片为封面失败'))
      }
    } finally {
      if (ownsApplication()) setApplyingSearchAction(null)
    }
  }

  const createGeneration = async () => {
    if (!modelId || prompt.trim().length < 3) { appMessage.warning('请选择图片模型并填写图片描述'); return }
    if (editCurrentImage && !selectedImage) { appMessage.warning('请先点击画布中的图片'); return }
    if (editCurrentImage && !selectedModelSupportsEdit) { appMessage.warning('当前模型不支持 AI 图片编辑'); return }
    setCreating(true)
    try {
      const generation = await imageGenerationsApi.create(documentId, {
        model_id: modelId,
        session_id: sessionId,
        operation: editCurrentImage ? 'edit' : 'generate',
        prompt: prompt.trim(),
        quantity,
        aspect_ratio: aspectRatio,
        quality,
        timeout_seconds: timeoutSeconds,
        source_image_url: editCurrentImage ? selectedImage?.sourceUrl : undefined,
        target_image_index: editCurrentImage ? selectedImage?.imageIndex : undefined,
      })
      setGenerations((items) => [generation, ...items])
      setPrompt('')
    } catch (error) {
      appMessage.error(errorMessage(error, '创建图片任务失败'))
    } finally {
      setCreating(false)
    }
  }

  const targetHint = disabled
    ? '当前暂不可直接插入文章（可等待编辑就绪后再插入，仍可上传或引用到对话）'
    : applicationTarget === 'image'
      ? '点击图片将替换当前画布图片'
      : applicationTarget
        ? '点击图片将插入所选区域之后'
        : '未选中插入位置：请先在画布放置光标、选择排版块或点击现有图片'

  const applyButtonTitle = disabled
    ? '当前文档正在生成或处于锁定状态，暂不可插入'
    : applicationTarget === 'image'
      ? '替换当前图片'
      : applicationTarget
        ? '插入到画布所选位置'
        : '请先在画布选择图片、块或光标位置'

  const libraryTab = <div
    className={`image-library-content${dragActive ? ' is-dragging' : ''}`}
    onDragEnter={handleDragEnter}
    onDragOver={handleDragOver}
    onDragLeave={handleDragLeave}
    onDrop={handleDrop}
    onPaste={handlePaste}
  >
    <div className="image-library-toolbar">
      <div className="image-library-toolbar-row">
        <Input.Search
          allowClear
          placeholder="搜索图片"
          value={queryInput}
          onChange={(event) => {
            const nextValue = event.target.value
            setQueryInput(nextValue)
            if (!nextValue) setDebouncedQuery('')
          }}
          onSearch={(value) => {
            setQueryInput(value)
            setDebouncedQuery(value)
          }}
        />
        <input ref={uploadInputRef} type="file" hidden multiple accept="image/jpeg,image/png,image/gif,image/webp,image/avif,image/bmp" onChange={handleFileInput} />
        <Tooltip title="上传图片">
          <Button type="primary" icon={<UploadOutlined />} loading={uploading} disabled={uploadDisabled || uploading} aria-label="上传图片" onClick={() => uploadInputRef.current?.click()} />
        </Tooltip>
      </div>
      <div className="image-library-toolbar-row">
        <Select aria-label="图片来源" value={source} onChange={setSource} options={[{ value: 'all', label: '全部来源' }, { value: 'upload', label: '上传' }, { value: 'ai', label: 'AI' }, { value: 'search', label: '搜图' }]} />
        <Tooltip title="刷新图片库"><Button icon={<ReloadOutlined />} aria-label="刷新图片库" onClick={() => void loadLibrary(page)} /></Tooltip>
      </div>
    </div>
    <div
      className={`image-library-upload-zone${dragActive ? ' is-dragging' : ''}${uploadDisabled ? ' is-disabled' : ''}`}
      role="button"
      tabIndex={uploadDisabled ? -1 : 0}
      aria-label="点击选择、拖拽或直接 Ctrl+V 粘贴图片"
      onClick={() => { if (!uploadDisabled && !uploading) uploadInputRef.current?.click() }}
      onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && !uploadDisabled && !uploading) { event.preventDefault(); uploadInputRef.current?.click() } }}
    >
      <UploadOutlined />
      <span>{dragActive ? '松开以上传图片' : '点击选择、拖拽或直接 Ctrl+V 粘贴'}</span>
    </div>
    <div className="image-library-summary">
      <Text type="secondary">{mode === 'shared' ? '全员共享图库' : '个人图库'} · {total} 张</Text>
      {assets.length > 0 && <Checkbox checked={selectedOnPage === assets.length} indeterminate={selectedOnPage > 0 && selectedOnPage < assets.length} disabled={loading || Boolean(referencingId)} onChange={(event) => togglePageSelection(event.target.checked)}>本页全选</Checkbox>}
      {selectedIds.length > 0 && <Space size={6} wrap>
        <Button size="small" icon={<PaperClipOutlined />} loading={referencingId === 'batch'} disabled={referenceDisabled || Boolean(referencingId)} onClick={() => void reference(selectedIds)}>附到对话 ({selectedIds.length})</Button>
        <Popconfirm title={`移出选中的 ${selectedIds.length} 张图片？`} onConfirm={() => void remove(selectedIds)}><Button danger size="small" icon={<DeleteOutlined />}>批量移出</Button></Popconfirm>
      </Space>}
    </div>
    {loading ? <div className="resource-library-loading"><Spin size="small" /></div> : assets.length ? <>
      <div className="image-library-grid">{assets.map((asset) => <article className="image-library-card" key={asset.id}>
        <button type="button" className="image-library-apply" disabled={disabled} title={applyButtonTitle} onClick={() => apply(asset.url, asset.name)}>
          <img src={asset.url} alt={asset.name} loading="lazy" decoding="async" />
        </button>
        <Checkbox className="image-library-select" aria-label={`选择图片：${asset.name}`} checked={selectedIds.includes(asset.id)} disabled={Boolean(referencingId)} onChange={(event) => toggleSelection(asset.id, event.target.checked)} />
        <div className="image-library-card-actions">
          <Button size="small" title="引用到对话" aria-label={`引用到对话：${asset.name}`} icon={<PaperClipOutlined />} loading={referencingId === asset.id} disabled={referenceDisabled || Boolean(referencingId)} onClick={() => void reference([asset.id])} />
          <ImagePreviewAction src={asset.url} alt={asset.name} />
          <Button size="small" title="设为封面" aria-label={`设为封面：${asset.name}`} icon={<PictureOutlined />} loading={settingCoverId === asset.id} disabled={disabled || Boolean(settingCoverId)} onClick={() => void setCover(asset.id)} />
          <span className="image-library-desktop-actions">
            {asset.can_manage && <Button size="small" title="重命名" aria-label={`重命名图片：${asset.name}`} icon={<EditOutlined />} onClick={() => { setRenaming(asset); setRenameValue(asset.name) }} />}
            {asset.can_manage && (
              <Button
                size="small"
                danger
                title="移出图库"
                aria-label={`移出图片：${asset.name}`}
                icon={<DeleteOutlined />}
                onClick={() => appModal.confirm({
                  title: '从图片库移出这张图片？',
                  content: '不会影响文章和历史版本中的图片。',
                  okText: '移出',
                  okButtonProps: { danger: true },
                  cancelText: '取消',
                  onOk: () => remove([asset.id]),
                })}
              />
            )}
          </span>
          {isCompactScreen && asset.can_manage && <MobileImageActions onRename={() => { setRenaming(asset); setRenameValue(asset.name) }} onRemove={() => void remove([asset.id])} />}
        </div>
        <div className="image-library-card-meta"><ImageCardTitle text={asset.name} /><span><Tag variant="filled">{sourceLabels[asset.source]}</Tag>{asset.width > 0 && asset.height > 0 ? `${asset.width}×${asset.height}` : ''}</span></div>
      </article>)}</div>
      <Pagination size="small" current={page} pageSize={PAGE_SIZE} total={total} showSizeChanger={false} hideOnSinglePage onChange={(next) => { setPage(next); void loadLibrary(next) }} />
    </> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="还没有图片，上传或生成一张吧" />}
  </div>

  const searchTab = <Space orientation="vertical" size={10} style={{ width: '100%' }}>
    <Alert type="warning" showIcon title="全网图片版权需自行确认" />
    <Space.Compact style={{ width: '100%' }}>
      <Input allowClear value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} onPressEnter={() => void searchImages()} placeholder="输入搜图关键词" />
      <Button type="primary" loading={searching} onClick={() => void searchImages()}>搜索</Button>
    </Space.Compact>
    <Select
      aria-label="图片方向"
      value={searchOrientation}
      onChange={(nextOrientation) => {
        setSearchOrientation(nextOrientation)
        if (searchQuery.trim().length >= 2) {
          void searchImages(1, nextOrientation)
        }
      }}
      options={[{ value: 'any', label: '不限方向' }, { value: 'landscape', label: '横图' }, { value: 'portrait', label: '竖图' }, { value: 'square', label: '方图' }]}
    />
    {searchResult?.items.length ? <><div className="image-library-grid">{searchResult.items.map((candidate) => {
      const sourceHref = safeExternalUrl(
        candidate.source_page_url
        || (candidate as ImageSearchCandidate & { source_url?: string; page_url?: string }).source_url
        || (candidate as ImageSearchCandidate & { source_url?: string; page_url?: string }).page_url,
      )
      const isCardBusy = applyingSearchAction?.id === candidate.id
      const isCoverLoading = isCardBusy && applyingSearchAction?.mode === 'cover'
      return <article className="image-library-card" key={candidate.id}>
        <div className="image-library-card-apply-wrap">
          <button type="button" className="image-library-apply" disabled={disabled || Boolean(applyingSearchAction)} title={applyButtonTitle} onClick={() => void applySearch(candidate)}>
            <img src={candidate.preview_url} alt={candidate.title} loading="lazy" decoding="async" />
          </button>
          {isCardBusy && (
            <div className="image-library-card-loading-mask" role="status">
              <Spin size="small" />
              <span>{isCoverLoading ? '正在设为封面…' : '正在转存…'}</span>
            </div>
          )}
        </div>
        <div className="image-library-card-actions">
          <ImagePreviewAction src={candidate.preview_url} alt={candidate.title || '搜索图片'} />
          <Tooltip title="设为封面">
            <Button size="small" aria-label={`设为封面：${candidate.title || '搜索图片'}`} icon={<PictureOutlined />} loading={isCoverLoading} disabled={disabled || Boolean(applyingSearchAction)} onClick={() => void setSearchCover(candidate)} />
          </Tooltip>
          {sourceHref && (
            <Tooltip title="查看图片来源页">
              <Button size="small" aria-label={`查看来源页：${candidate.title || '搜索图片'}`} icon={<LinkOutlined />} href={sourceHref} target="_blank" rel="noopener noreferrer" />
            </Tooltip>
          )}
        </div>
        <div className="image-library-card-meta"><ImageCardTitle text={candidate.title || '搜索图片'} /><span>{candidate.width && candidate.height ? `${candidate.width}×${candidate.height}` : candidate.engine}</span></div>
      </article>
    })}</div><Pagination size="small" current={searchResult.page} pageSize={12} total={searchResult.next_page ? searchResult.page * 12 + 12 : (searchResult.page - 1) * 12 + searchResult.items.length} showSizeChanger={false} onChange={(next) => void searchImages(next)} /></> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={searching ? '正在搜索' : '输入关键词开始搜图'} />}
  </Space>

  const generateTab = <Space orientation="vertical" size={10} style={{ width: '100%' }}>
    {models.length ? <>
      <Select
        aria-label="选择图片模型"
        value={modelId ?? undefined}
        onChange={setModelId}
        style={{ width: '100%' }}
        options={models.map((model) => {
          const supportsEdit = (model.operations ?? []).includes('edit')
          const editUnsupported = editCurrentImage && !supportsEdit
          return {
            value: model.id,
            label: editUnsupported ? `${model.display_name}（不支持编辑）` : model.display_name,
            disabled: editUnsupported,
          }
        })}
      />
      {selectedImage && <Checkbox checked={editCurrentImage} onChange={(event) => setEditCurrentImage(event.target.checked)}>编辑画布中选中的图片</Checkbox>}
      {editCurrentImage && editCapableModels.length === 0 && (
        <Alert type="warning" showIcon title="当前没有支持 AI 图片编辑的模型，请取消勾选或联系管理员配置。" />
      )}
      {editCurrentImage && selectedImage && <div className="image-library-edit-source">
        <img src={selectedImage.sourceUrl} alt={selectedImage.alt || '当前选中的图片'} />
        <span>当前选中图片</span>
      </div>}
      <Input.TextArea rows={3} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={editCurrentImage ? '描述希望如何修改当前图片' : '描述画面主体、风格、色彩和构图'} />
      <div className="image-library-gen-params">
        <Select aria-label="画面比例" value={aspectRatio} onChange={setAspectRatio} options={(selectedModel?.supported_aspect_ratios.length ? selectedModel.supported_aspect_ratios : ['landscape', 'portrait', 'square']).map((value) => ({ value, label: value === 'landscape' ? '横图' : value === 'portrait' ? '竖图' : '方图' }))} />
        <Select aria-label="图像质量" value={quality} onChange={setQuality} options={(selectedModel?.supported_qualities.length ? selectedModel.supported_qualities : ['auto']).map((value) => ({ value, label: `质量 ${value}` }))} />
        <InputNumber aria-label="生成张数" min={1} max={4} value={quantity} onChange={(value) => setQuantity(value ?? 1)} prefix="张数" suffix="张" />
        <InputNumber aria-label="生成超时（秒）" min={30} max={1800} step={30} value={timeoutSeconds} onChange={(value) => setTimeoutSeconds(value ?? 180)} prefix="超时" suffix="秒" />
      </div>
      <Space wrap>
        <Button type="primary" loading={creating} disabled={Boolean(activeGeneration) || (editCurrentImage && !selectedModelSupportsEdit)} onClick={() => void createGeneration()}>{editCurrentImage ? '生成编辑结果' : '生成图片'}</Button>
        {activeGeneration && <Button icon={<ReloadOutlined />} loading={refreshingGeneration} onClick={() => void manualRefreshGeneration()}>刷新</Button>}
        {activeGeneration && <Button icon={<StopOutlined />} onClick={() => void imageGenerationsApi.cancel(documentId, activeGeneration.id).then((next) => setGenerations((items) => items.map((item) => item.id === next.id ? next : item)))}>取消</Button>}
      </Space>
      {generations[0]?.status === 'failed' && <FriendlyErrorAlert error={generations[0].error_message || '图片生成失败'} context="image" title="最近一次图片生成失败" />}
      {allGenerated.length ? <div className="image-library-grid">{allGenerated.map(({ asset, generation }) => {
        const imageUrl = asset.library_url || asset.url
        return <article className="image-library-card" key={asset.id}><button type="button" className="image-library-apply" disabled={disabled} title={applyButtonTitle} onClick={() => apply(imageUrl, generation.prompt)}><img src={imageUrl} alt={generation.prompt} loading="lazy" decoding="async" /></button><div className="image-library-card-actions"><Tooltip title="引用到对话"><Button size="small" aria-label={`引用到对话：${generation.prompt}`} icon={<PaperClipOutlined />} loading={referencingId === asset.library_asset_id} disabled={referenceDisabled || Boolean(referencingId) || !asset.library_asset_id} onClick={() => void reference(asset.library_asset_id)} /></Tooltip><ImagePreviewAction src={imageUrl} alt={generation.prompt} /><Tooltip title={asset.library_asset_id ? '设为封面' : '正在保存到图库'}><Button size="small" aria-label={`设为封面：${generation.prompt}`} icon={<PictureOutlined />} loading={settingCoverId === asset.library_asset_id} disabled={disabled || !asset.library_asset_id || Boolean(settingCoverId)} onClick={() => void setCover(asset.library_asset_id)} /></Tooltip></div><div className="image-library-card-meta"><ImageCardTitle text={generation.prompt} /><span><Tag variant="filled">AI</Tag>{asset.width}×{asset.height}</span></div></article>
      })}</div> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={activeGeneration ? '正在生成图片' : '生成结果会自动保存到图库'} />}
    </> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无可用图片模型" />}
  </Space>

  return <section className="image-library-panel">
    {uploadProgress && <div className="image-library-upload-progress"><ImageUploadProgress progress={uploadProgress} /></div>}
    <div className={`image-library-target${applicationTarget && !disabled ? ' has-target' : ''}`}><PictureOutlined /><span>{targetHint}</span></div>
    <Tabs size="small" activeKey={tab} onChange={(key) => setTab(key as typeof tab)} items={[{ key: 'library', label: '图库', children: libraryTab }, { key: 'search', label: '搜图', children: searchTab }, { key: 'generate', label: 'AI 生图', children: generateTab }]} />
    <Modal title="重命名图片" open={Boolean(renaming)} onCancel={() => setRenaming(null)} onOk={() => void rename()} confirmLoading={savingRename}><Input value={renameValue} maxLength={256} onChange={(event) => setRenameValue(event.target.value)} onPressEnter={() => void rename()} /></Modal>
  </section>
}
