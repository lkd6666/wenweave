import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, Card, Checkbox, Empty, Image, Input, Pagination, Radio, Segmented, Space, Spin, Tooltip, Typography } from 'antd'
import { EyeOutlined, RollbackOutlined, SaveOutlined } from '@ant-design/icons'
import { imageLibraryApi } from '../../api/imageLibrary'
import type { ImageLibrarySettingsScope, ImageLibrarySettingsUpdatePayload } from '../../api/imageLibrary'
import { ApiError } from '../../api/client'
import { appMessage, appModal } from '../../theme/appFeedback'
import type { ImageLibraryAsset, ImageLibraryMode } from '../../types'

const { Text, Title } = Typography
const PAGE_SIZE = 36
const SEARCH_DEBOUNCE_MS = 250

type BaseSelection = 'server' | 'all' | 'none'

function isAssetSelected(
  asset: ImageLibraryAsset,
  baseSelection: BaseSelection,
  addedIds: Set<string>,
  removedIds: Set<string>,
): boolean {
  if (baseSelection === 'all') return !removedIds.has(asset.id)
  if (baseSelection === 'none') return addedIds.has(asset.id)
  return asset.is_shared ? !removedIds.has(asset.id) : addedIds.has(asset.id)
}

export default function AdminImageLibraryPage() {
  const [mode, setMode] = useState<ImageLibraryMode>('personal')
  const [savedMode, setSavedMode] = useState<ImageLibraryMode>('personal')
  const [settingsLoading, setSettingsLoading] = useState(true)
  const [assetsLoading, setAssetsLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [assets, setAssets] = useState<ImageLibraryAsset[]>([])
  const [page, setPage] = useState(1)
  const [pageTotal, setPageTotal] = useState(0)
  const [totalAssets, setTotalAssets] = useState(0)
  const [serverSharedCount, setServerSharedCount] = useState(0)

  const [scope, setScope] = useState<ImageLibrarySettingsScope>('all')
  const [queryInput, setQueryInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  const [baseSelection, setBaseSelection] = useState<BaseSelection>('server')
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set())
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set())
  const [previewIndex, setPreviewIndex] = useState(-1)
  const assetsRequestSeqRef = useRef(0)

  const resetSelectionOverrides = useCallback(() => {
    setBaseSelection('server')
    setAddedIds(new Set())
    setRemovedIds(new Set())
  }, [])

  const loadSettings = useCallback(async () => {
    setSettingsLoading(true)
    try {
      const settings = await imageLibraryApi.settings()
      setMode(settings.mode)
      setSavedMode(settings.mode)
      if (typeof settings.total_assets === 'number') setTotalAssets(settings.total_assets)
      if (typeof settings.shared_count === 'number') setServerSharedCount(settings.shared_count)
      resetSelectionOverrides()
    } catch (error) {
      appMessage.error(error instanceof ApiError ? String(error.detail) : '加载图片库设置失败')
    } finally {
      setSettingsLoading(false)
    }
  }, [resetSelectionOverrides])

  const loadAssetsPage = useCallback(async (
    nextPage: number,
    nextQuery: string,
    nextScope: ImageLibrarySettingsScope,
  ) => {
    const seq = ++assetsRequestSeqRef.current
    setAssetsLoading(true)
    try {
      const result = await imageLibraryApi.settingsAssetsPage({
        page: nextPage,
        page_size: PAGE_SIZE,
        q: nextQuery.trim() || undefined,
        scope: nextScope,
      })
      if (seq !== assetsRequestSeqRef.current) return
      setAssets(result.items)
      setPage(result.page)
      setPageTotal(result.total)
      setTotalAssets(result.total_assets)
      setServerSharedCount(result.shared_count)
      setPreviewIndex(-1)
    } catch (error) {
      if (seq !== assetsRequestSeqRef.current) return
      appMessage.error(error instanceof ApiError ? String(error.detail) : '加载历史图片列表失败')
    } finally {
      if (seq === assetsRequestSeqRef.current) {
        setAssetsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery((prev) => {
        if (prev === queryInput) return prev
        setPage(1)
        return queryInput
      })
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [queryInput])

  useEffect(() => {
    if (settingsLoading || mode !== 'shared') return
    void loadAssetsPage(page, debouncedQuery, scope)
  }, [settingsLoading, mode, page, debouncedQuery, scope, loadAssetsPage])

  const selectedCount = useMemo(() => {
    if (baseSelection === 'all') return Math.max(0, totalAssets - removedIds.size)
    if (baseSelection === 'none') return Math.min(totalAssets, addedIds.size)
    return Math.max(0, Math.min(totalAssets, serverSharedCount + addedIds.size - removedIds.size))
  }, [baseSelection, totalAssets, serverSharedCount, addedIds, removedIds])

  const currentPageSelectedCount = useMemo(
    () => assets.reduce((count, asset) => count + (isAssetSelected(asset, baseSelection, addedIds, removedIds) ? 1 : 0), 0),
    [assets, baseSelection, addedIds, removedIds],
  )

  const modeChanged = mode !== savedMode
  const selectionChanged = mode === 'shared' && (
    baseSelection !== 'server' || addedIds.size > 0 || removedIds.size > 0
  )
  const isDirty = !settingsLoading && (modeChanged || selectionChanged)

  const changeSummary = useMemo(() => {
    const parts: string[] = []
    if (modeChanged) {
      parts.push(`模式将切换为「${mode === 'shared' ? '全员共享图库' : '个人图库'}」`)
    }
    if (selectionChanged) {
      parts.push(`历史图片共享选择已调整（当前已选 ${selectedCount}/${totalAssets} 张）`)
    }
    return parts.join('；')
  }, [mode, modeChanged, selectedCount, selectionChanged, totalAssets])

  const handleDiscardChanges = useCallback(() => {
    setMode(savedMode)
    resetSelectionOverrides()
  }, [resetSelectionOverrides, savedMode])

  const toggleAsset = useCallback((asset: ImageLibraryAsset, checked: boolean) => {
    if (baseSelection === 'all') {
      setRemovedIds((prev) => {
        const next = new Set(prev)
        if (checked) next.delete(asset.id)
        else next.add(asset.id)
        return next
      })
      return
    }
    if (baseSelection === 'none') {
      setAddedIds((prev) => {
        const next = new Set(prev)
        if (checked) next.add(asset.id)
        else next.delete(asset.id)
        return next
      })
      return
    }
    if (asset.is_shared) {
      setRemovedIds((prev) => {
        const next = new Set(prev)
        if (checked) next.delete(asset.id)
        else next.add(asset.id)
        return next
      })
    } else {
      setAddedIds((prev) => {
        const next = new Set(prev)
        if (checked) next.add(asset.id)
        else next.delete(asset.id)
        return next
      })
    }
  }, [baseSelection])

  const toggleCurrentPage = useCallback((checked: boolean) => {
    if (!assets.length) return
    if (baseSelection === 'all') {
      setRemovedIds((prev) => {
        const next = new Set(prev)
        assets.forEach((asset) => {
          if (checked) next.delete(asset.id)
          else next.add(asset.id)
        })
        return next
      })
      return
    }
    if (baseSelection === 'none') {
      setAddedIds((prev) => {
        const next = new Set(prev)
        assets.forEach((asset) => {
          if (checked) next.add(asset.id)
          else next.delete(asset.id)
        })
        return next
      })
      return
    }
    setAddedIds((prev) => {
      const next = new Set(prev)
      assets.forEach((asset) => {
        if (!asset.is_shared) {
          if (checked) next.add(asset.id)
          else next.delete(asset.id)
        }
      })
      return next
    })
    setRemovedIds((prev) => {
      const next = new Set(prev)
      assets.forEach((asset) => {
        if (asset.is_shared) {
          if (checked) next.delete(asset.id)
          else next.add(asset.id)
        }
      })
      return next
    })
  }, [assets, baseSelection])

  const toggleAllAssets = useCallback((checked: boolean) => {
    setBaseSelection(checked ? 'all' : 'none')
    setAddedIds(new Set())
    setRemovedIds(new Set())
  }, [])

  const buildUpdatePayload = (): ImageLibrarySettingsUpdatePayload => {
    if (mode !== 'shared') {
      return { mode: 'personal', selection_mode: 'delta' }
    }
    if (baseSelection === 'all') {
      return { mode: 'shared', selection_mode: 'all', remove_asset_ids: Array.from(removedIds) }
    }
    if (baseSelection === 'none') {
      return { mode: 'shared', selection_mode: 'none', add_asset_ids: Array.from(addedIds) }
    }
    return {
      mode: 'shared',
      selection_mode: 'delta',
      add_asset_ids: Array.from(addedIds),
      remove_asset_ids: Array.from(removedIds),
    }
  }

  const persist = async () => {
    setSaving(true)
    try {
      const updated = await imageLibraryApi.updateSettings(buildUpdatePayload())
      setSavedMode(updated.mode)
      setMode(updated.mode)
      if (typeof updated.total_assets === 'number') setTotalAssets(updated.total_assets)
      if (typeof updated.shared_count === 'number') setServerSharedCount(updated.shared_count)
      resetSelectionOverrides()
      appMessage.success('图片库模式已保存')
      if (updated.mode === 'shared') {
        await loadAssetsPage(page, debouncedQuery, scope)
      }
    } catch (error) {
      appMessage.error(error instanceof ApiError ? String(error.detail) : '保存图片库设置失败')
    } finally {
      setSaving(false)
    }
  }

  const save = () => {
    if (savedMode !== 'personal' || mode !== 'shared') {
      void persist()
      return
    }
    appModal.confirm({
      title: '确认切换为全员共享图库',
      content: `已选择 ${selectedCount} 张历史图片公开给全员。未勾选图片不会公开，后续可在此继续调整。`,
      okText: '确认切换',
      cancelText: '返回选择',
      onOk: persist,
    })
  }

  const previewItems = useMemo(
    () => assets.map((asset) => ({ src: asset.url, alt: asset.name })),
    [assets],
  )

  return (
    <div className="admin-page image-library-settings-page">
      <header className="admin-page-header">
        <div>
          <Title level={3}>图片库设置</Title>
          <Text type="secondary">统一控制图片素材是个人隔离还是全员共享。</Text>
        </div>
      </header>
      <Card className="image-library-settings-card" loading={settingsLoading}>
        <Radio.Group value={mode} onChange={(event) => setMode(event.target.value)}>
          <Space orientation="vertical" size={12}>
            <Radio value="personal">
              <strong>个人图库</strong>
              <Text type="secondary">每位用户只能查看和管理自己上传、生成或使用过的图片。</Text>
            </Radio>
            <Radio value="shared">
              <strong>全员共享图库</strong>
              <Text type="secondary">所有用户均可使用、重命名或移出共享集合中的图片。</Text>
            </Radio>
          </Space>
        </Radio.Group>
        {savedMode === 'personal' && mode === 'shared' && (
          <Alert
            type="warning"
            showIcon
            message="切换不会自动公开历史个人图片"
            description="请在下方勾选允许加入全员共享图库的历史图片。保存后，共享模式产生的新图片会自动加入共享集合。"
          />
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} disabled={settingsLoading} onClick={save}>
            保存设置
          </Button>
          {isDirty && (
            <Button icon={<RollbackOutlined />} disabled={saving} onClick={handleDiscardChanges}>
              撤销更改
            </Button>
          )}
        </div>
      </Card>
      {!settingsLoading && mode === 'shared' && (
        <Card
          title={`共享历史图片（已选 ${selectedCount}/${totalAssets}）`}
          className="image-library-settings-assets"
          extra={
            <Space size={8} wrap>
              <Segmented
                size="small"
                value={scope}
                onChange={(value) => {
                  setScope(value as ImageLibrarySettingsScope)
                  setPage(1)
                }}
                options={[
                  { label: '全部', value: 'all' },
                  { label: '已共享', value: 'shared' },
                  { label: '未共享', value: 'unshared' },
                ]}
              />
              <Input.Search
                allowClear
                placeholder="搜索图片或上传者"
                value={queryInput}
                onChange={(event) => {
                  const nextValue = event.target.value
                  setQueryInput(nextValue)
                  if (!nextValue) {
                    setDebouncedQuery('')
                    setPage(1)
                  }
                }}
                onSearch={(value) => {
                  setQueryInput(value)
                  setDebouncedQuery(value)
                  setPage(1)
                }}
              />
            </Space>
          }
        >
          <Spin spinning={assetsLoading}>
            {assets.length ? (
              <>
                <Space size={16} wrap style={{ marginBottom: 12 }}>
                  <Checkbox
                    checked={totalAssets > 0 && selectedCount === totalAssets}
                    indeterminate={selectedCount > 0 && selectedCount < totalAssets}
                    onChange={(event) => toggleAllAssets(event.target.checked)}
                  >
                    全选全部历史图片（{totalAssets}）
                  </Checkbox>
                  <Checkbox
                    checked={assets.length > 0 && currentPageSelectedCount === assets.length}
                    indeterminate={currentPageSelectedCount > 0 && currentPageSelectedCount < assets.length}
                    onChange={(event) => toggleCurrentPage(event.target.checked)}
                  >
                    全选当前页（{assets.length}）
                  </Checkbox>
                </Space>
                <div className="admin-image-library-grid">
                  {assets.map((asset, index) => {
                    const checked = isAssetSelected(asset, baseSelection, addedIds, removedIds)
                    return (
                      <div
                        className={`admin-image-library-item${checked ? ' is-selected' : ''}`}
                        key={asset.id}
                        onClick={() => toggleAsset(asset, !checked)}
                      >
                        <Checkbox
                          checked={checked}
                          aria-label={`选择图片 ${asset.name}`}
                          onClick={(event) => event.stopPropagation()}
                          onChange={(event) => toggleAsset(asset, event.target.checked)}
                        />
                        <Tooltip title="放大预览">
                          <Button
                            size="small"
                            type="text"
                            icon={<EyeOutlined />}
                            aria-label={`放大预览 ${asset.name}`}
                            onClick={(event) => {
                              event.stopPropagation()
                              setPreviewIndex(index)
                            }}
                            style={{
                              position: 'absolute',
                              top: 6,
                              right: 6,
                              zIndex: 2,
                              background: 'color-mix(in srgb, var(--app-surface) 90%, transparent)',
                            }}
                          />
                        </Tooltip>
                        <img src={asset.url} alt={asset.name} loading="lazy" decoding="async" />
                        <span>
                          <strong title={asset.name}>{asset.name}</strong>
                          <small>{asset.owner_name}</small>
                        </span>
                      </div>
                    )
                  })}
                </div>
                {pageTotal > PAGE_SIZE && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                    <Pagination
                      current={page}
                      pageSize={PAGE_SIZE}
                      total={pageTotal}
                      showSizeChanger={false}
                      showTotal={(total) => `共 ${total} 张`}
                      onChange={(nextPage) => setPage(nextPage)}
                    />
                  </div>
                )}
              </>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={assetsLoading ? '正在加载历史图片…' : '没有匹配的历史图片'} />
            )}
          </Spin>
        </Card>
      )}
      {isDirty && (
        <div className="admin-image-library-save-bar" role="status" aria-live="polite">
          <div>
            <Text strong>有未保存的更改</Text>
            {changeSummary && (
              <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
                {changeSummary}
              </Text>
            )}
          </div>
          <Space size={8} wrap>
            <Button icon={<RollbackOutlined />} disabled={saving} onClick={handleDiscardChanges}>
              撤销更改
            </Button>
            <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={save}>
              保存设置
            </Button>
          </Space>
        </div>
      )}
      <Image.PreviewGroup
        items={previewItems}
        preview={{
          open: previewIndex >= 0,
          current: Math.max(0, previewIndex),
          onOpenChange: (open) => {
            if (!open) setPreviewIndex(-1)
          },
          onChange: (current) => setPreviewIndex(current),
        }}
      />
    </div>
  )
}
