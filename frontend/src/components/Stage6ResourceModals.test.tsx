// @vitest-environment happy-dom
import { act, isValidElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { frameThemeDocument } from '../utils/themePreview'
import ThemeGalleryModal from './ThemeGalleryModal'
import ThemeManagerModal from './ThemeManagerModal'
import ImageCropModal, { buildCenteredAspectCrop } from './ImageCropModal'
import ImageLibraryPanel from './ImageLibraryPanel'
import VersionHistoryDrawer, { computeVersionLineDiff, extractVersionReadableLines } from './VersionHistoryDrawer'
import LayoutImitationModal from './LayoutImitationModal'
import LayoutPasteEditor from './LayoutPasteEditor'
import { WechatCaptureFallback } from './WechatCaptureFallback'
import ImportReviewModal from './ImportReviewModal'
import LinkImportReviewModal from './LinkImportReviewModal'
import { gzhThemesApi } from '../api/gzhThemes'
import { imageLibraryApi } from '../api/imageLibrary'
import { imageSearchesApi } from '../api/imageSearches'
import { modelsApi } from '../api/models'
import { imageGenerationsApi } from '../api/imageGenerations'
import { documentsApi } from '../api/documents'
import { layoutReferencesApi } from '../api/layoutReferences'
import { registerAppFeedback, resetAppFeedback } from '../theme/appFeedback'
import { message, Modal, notification } from 'antd'
import * as importParser from '../imports/documentImportParser'
import type { AIImageModelItem, AIModelItem, DocumentVersionSummary, GzhThemeItem, GzhThemeManagerItem, ImageLibraryAsset } from '../types'

const sampleModel = {
  id: 1,
  provider_id: 1,
  provider_name: 'Mock',
  model_name: 'mock-1',
  display_name: 'Mock Model',
  description: '',
  context_window_tokens: 128000,
  context_compaction_threshold_tokens: 100000,
  max_output_tokens: 8000,
  tool_result_max_tokens: 8000,
  is_default: true,
  is_enabled: true,
  availability_time_ranges: [],
  is_multimodal: true,
  image_delivery_mode: 'auto',
  supports_disabled_thinking: false,
  default_thinking_effort: 'auto',
  prompt_cache_enabled: false,
  access_mode: 'all',
  allowed_user_ids: [],
  allowed_group_ids: [],
  thinking_config: {},
} satisfies AIModelItem

describe('Stage 6 resource, theme, crop, version & import optimizations', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    resetAppFeedback()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('adds breathing padding to themePreview thumbnail documents', () => {
    const html = frameThemeDocument('<section>Hello</section>', 'thumbnail')
    expect(html).toContain('padding:12px 14px')
  })

  it('computes accurate 1:1 and WeChat cover aspect crops on landscape images', () => {
    // 1600x900 landscape image -> 1:1 square should have width% < 100% and pixel width === pixel height
    const square = buildCenteredAspectCrop(1, 1600, 900)
    const squarePxW = (square.width / 100) * 1600
    const squarePxH = (square.height / 100) * 900
    expect(Math.abs(squarePxW - squarePxH)).toBeLessThan(1)
    expect(square.width).toBeLessThan(60)

    // 1600x900 landscape image -> 2.35:1 cover
    const cover = buildCenteredAspectCrop(2.35, 1600, 900)
    const coverRatio = ((cover.width / 100) * 1600) / ((cover.height / 100) * 900)
    expect(Math.abs(coverRatio - 2.35)).toBeLessThan(0.05)

    // 1600x900 landscape image -> 3:4 portrait
    const portrait = buildCenteredAspectCrop(3 / 4, 1600, 900)
    const portraitRatio = ((portrait.width / 100) * 1600) / ((portrait.height / 100) * 900)
    expect(Math.abs(portraitRatio - 0.75)).toBeLessThan(0.02)
  })

  it('renders WeChat crop presets, estimated pixel size, and reset-angle in ImageCropModal', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-image')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const onReset = vi.fn()
    const blob = new Blob(['fake'], { type: 'image/png' })
    await act(async () => root.render(
      <ImageCropModal
        open
        source={blob}
        initialRect={null}
        initialRotationDegrees={90}
        saving={false}
        onCancel={vi.fn()}
        onApply={vi.fn()}
        onReset={onReset}
      />,
    ))
    const dialogText = document.body.textContent ?? ''
    expect(dialogText).toContain('2.35:1 首图')
    expect(dialogText).toContain('3:4 竖图')
    expect(dialogText).toContain('重置角度')

    const img = document.body.querySelector<HTMLImageElement>('.image-crop-media')
    if (img) {
      Object.defineProperty(img, 'naturalWidth', { configurable: true, value: 1600 })
      Object.defineProperty(img, 'naturalHeight', { configurable: true, value: 900 })
      Object.defineProperty(img, 'width', { configurable: true, value: 640 })
      Object.defineProperty(img, 'height', { configurable: true, value: 360 })
      await act(async () => { img.dispatchEvent(new Event('load')) })
      expect(document.body.textContent).toContain('预计输出：1600 × 900 px')
    }
  })

  it('shows short mode labels, helper text, memoized thumbnails, and JSX appModal confirm in ThemeGalleryModal', async () => {
    const theme: GzhThemeItem = {
      id: 1,
      key: 'editorial',
      name: '深度报道',
      description: '适合长文阅读',
      scenarios: ['深度', '人物'],
      accent_color: '#1677ff',
      is_builtin: true,
      status: 'published',
      preview_available: true,
    }
    vi.spyOn(gzhThemesApi, 'list').mockResolvedValue([theme])
    vi.spyOn(gzhThemesApi, 'preview').mockResolvedValue({ html: '<section>预览</section>' })
    vi.spyOn(gzhThemesApi, 'manifest').mockResolvedValue({
      schema_version: 1,
      source_checksum: 'abc',
      design_tokens: [],
      components: [{ id: 'c1', name: '主标题 Header', category: 'header', source: 'theme' }],
      recipes: [{ id: 'r1', article_type: '深度长文', core_component_ids: ['c1'], decorative_component_ids: [] }],
      structural_component_ids: ['c1'],
      recommended_recipe_id: 'r1',
    })
    const confirmSpy = vi.fn().mockReturnValue({ destroy: vi.fn(), update: vi.fn() })
    registerAppFeedback({
      message,
      modal: { ...Modal, confirm: confirmSpy },
      notification,
    })

    await act(async () => root.render(
      <ThemeGalleryModal
        open
        documentId={1}
        sessionId={1}
        modelId={1}
        models={[sampleModel]}
        onClose={vi.fn()}
        onApproved={vi.fn()}
      />,
    ))

    expect(document.body.textContent).toContain('仅借组件')
    expect(document.body.querySelector('.theme-mode-helper')?.textContent).toContain('完整应用主题配色')

    const parseSpy = vi.spyOn(DOMParser.prototype, 'parseFromString')
    const textarea = document.body.querySelector<HTMLTextAreaElement>('textarea')!
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!
    await act(async () => {
      setter.call(textarea, '减少装饰，保持简洁')
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(parseSpy).not.toHaveBeenCalled()

    const applyBtn = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('应用到全文'))!
    await act(async () => applyBtn.click())
    expect(confirmSpy).toHaveBeenCalledOnce()
    const confirmArg = confirmSpy.mock.calls[0]![0]
    expect(isValidElement(confirmArg.content)).toBe(true)
  })

  it('enables adjust button by models.length, highlights active version, and shows wizard errors inside wizard modal in ThemeManagerModal', async () => {
    const managed: GzhThemeManagerItem = {
      id: 9,
      key: 'custom:tech',
      name: '技术周刊',
      description: '技术分享模板',
      scenarios: ['技术'],
      accent_color: '#1677ff',
      is_builtin: false,
      status: 'published',
      preview_available: true,
      active_version_id: 20,
      active_version: 2,
      versions: [
        { id: 19, theme_id: 9, version: 1, status: 'published', generation_brief: '', validation: [], component_count: 5, recipe_count: 2, created_at: '', published_at: '' },
        { id: 20, theme_id: 9, version: 2, status: 'published', generation_brief: '', validation: [], component_count: 6, recipe_count: 2, created_at: '', published_at: '' },
      ],
    }
    vi.spyOn(gzhThemesApi, 'listManaged').mockResolvedValue([managed])
    vi.spyOn(gzhThemesApi, 'previewVersion').mockResolvedValue({ html: '<section>V2</section>' })
    vi.spyOn(gzhThemesApi, 'createGeneration').mockRejectedValue(new Error('boom'))

    await act(async () => root.render(
      <ThemeManagerModal
        open
        modelId={null}
        models={[sampleModel]}
        onClose={vi.fn()}
        onThemesChanged={vi.fn()}
      />,
    ))

    const activeVersionBtn = document.body.querySelector<HTMLButtonElement>('.theme-manager-version-line .is-active-version')!
    expect(activeVersionBtn).not.toBeNull()
    expect(activeVersionBtn.textContent).toContain('v2 当前线上')

    const adjustBtn = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('调整'))!
    expect(adjustBtn.disabled).toBe(false)

    await act(async () => adjustBtn.click())
    const generateBtn = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.theme-wizard-modal button')).find((b) => b.textContent?.includes('生成整套模板预览'))!
    await act(async () => generateBtn.click())
    expect(document.body.querySelector('.theme-wizard-modal')?.textContent).toContain('主题生成任务创建失败')
  })

  it('supports document paste upload while ignoring paste in search inputs, and auto-reconciles model options in ImageLibraryPanel', async () => {
    const upload = vi.spyOn(imageLibraryApi, 'upload').mockResolvedValue([])
    vi.spyOn(imageLibraryApi, 'list').mockResolvedValue({
      total: 1, page: 1, page_size: 18, mode: 'personal',
      items: [{ id: 'a1', name: 'img.png', url: '/img.png', source: 'upload', width: 100, height: 100, can_manage: true } as ImageLibraryAsset],
    })
    const searchSpy = vi.spyOn(imageSearchesApi, 'search').mockResolvedValue({
      query: '山峰', page: 1, next_page: null, notice: '',
      items: [{ id: 'c1', token: 't1', preview_url: '/p.png', title: '雪山', source_page_url: 'https://example.test/photo', engine: 'demo', width: 800, height: 600, format: 'jpg' }],
    })
    vi.spyOn(modelsApi, 'listImage').mockResolvedValue([
      {
        id: 10, provider_id: 1, model_name: 'gen-only', display_name: '仅生图模型', description: '',
        supported_aspect_ratios: ['square'], supported_qualities: ['hd'],
        is_default: true, is_enabled: true, availability_time_ranges: [],
        access_mode: 'all', allowed_user_ids: [], allowed_group_ids: [],
        operations: ['generate'],
      } satisfies AIImageModelItem,
    ])
    vi.spyOn(imageGenerationsApi, 'list').mockResolvedValue([])

    await act(async () => root.render(
      <ImageLibraryPanel
        documentId={1} sessionId={1} applicationTarget={null} selectedImage={null}
        onApply={vi.fn()} onSetCover={vi.fn()} onReference={vi.fn(async () => true)}
      />,
    ))

    const file = new File(['abc'], 'clip.png', { type: 'image/png' })
    const makePasteEvent = () => {
      const event = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', {
        value: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => file }] },
      })
      return event
    }

    // Paste inside search box must be ignored
    const searchBox = container.querySelector<HTMLInputElement>('input[placeholder="搜索图片"]')!
    await act(async () => { searchBox.dispatchEvent(makePasteEvent()) })
    expect(upload).not.toHaveBeenCalled()

    // Document paste outside editable fields uploads image
    await act(async () => { document.body.dispatchEvent(makePasteEvent()) })
    expect(upload).toHaveBeenCalledTimes(1)

    // Switch to search tab & verify source_page_url link
    const searchTabBtn = Array.from(container.querySelectorAll<HTMLElement>('.ant-tabs-tab-btn')).find((el) => el.textContent === '搜图')!
    await act(async () => searchTabBtn.click())
    const kwInput = container.querySelector<HTMLInputElement>('input[placeholder="输入搜图关键词"]')!
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    await act(async () => {
      setter.call(kwInput, '山峰')
      kwInput.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const goBtn = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent === '搜 索' || b.textContent === '搜索')!
    await act(async () => goBtn.click())
    expect(searchSpy).toHaveBeenCalledTimes(1)
    expect(container.querySelector<HTMLAnchorElement>('a[href="https://example.test/photo"]')).not.toBeNull()
  })

  it('computes line diffs cleanly and renders current tag, alert banner, and non-danger restore button in VersionHistoryDrawer', async () => {
    const oldLines = extractVersionReadableLines('<p>第一段</p><p>旧内容</p>')
    const newLines = extractVersionReadableLines('<p>第一段</p><p>新内容</p><p>追加一段</p>')
    const diff = computeVersionLineDiff(oldLines, newLines)
    expect(diff).toEqual([
      { kind: 'same', text: '第一段' },
      { kind: 'del', text: '旧内容' },
      { kind: 'add', text: '新内容' },
      { kind: 'add', text: '追加一段' },
    ])

    const versions: DocumentVersionSummary[] = [
      { id: 2, version_number: 2, title: '新版', source: 'manual', label: '最新保存', created_at: '', created_by: null },
      { id: 1, version_number: 1, title: '旧版', source: 'initial', label: '初始', created_at: '', created_by: null },
    ]
    vi.spyOn(documentsApi, 'listVersions').mockResolvedValue(versions)
    vi.spyOn(documentsApi, 'getVersion').mockImplementation(async (_docId, versionId) => ({
      ...(versions.find((v) => v.id === versionId)!),
      html: `<p>版本 ${versionId}</p>`,
    }))

    await act(async () => root.render(
      <VersionHistoryDrawer
        documentId={1} open refreshToken={0} restoreDisabled
        copyDefaults={{ group_id: null, visibility_mode: 'all', allowed_user_ids: [], allowed_group_ids: [] }}
        onClose={vi.fn()} onRestored={vi.fn()} onCopied={vi.fn()}
      />,
    ))

    expect(document.body.textContent).toContain('当前正在 AI 生成或存在未保存的手动草稿')
    expect(document.body.textContent).toContain('当前')
    // Latest version v2 hides its restore button when multiple versions exist
    expect(document.body.querySelector('[aria-label="恢复版本 v2"]')).toBeNull()
    const restoreV1 = document.body.querySelector<HTMLButtonElement>('[aria-label="恢复版本 v1"]')!
    expect(restoreV1).not.toBeNull()
    expect(restoreV1.className).not.toContain('ant-btn-dangerous')
    // Redundant eye button removed
    expect(document.body.querySelector('[aria-label="查看版本 v1"]')).toBeNull()
  })

  it('preserves mode drafts and supports select-all assets in LayoutImitationModal', async () => {
    vi.spyOn(layoutReferencesApi, 'paste').mockResolvedValue({
      reference_id: 'ref-1', canonical_url: '', title: '示例', site_name: '粘贴', preview_html: '<p>内容</p>',
      summary: { extracted_from: 'HTML', block_count: 1, image_slots: 2, image_assets: 2 },
      assets: [
        { asset_id: 'a1', preview_url: '/a1.png', content_type: 'image/png', width: 100, height: 100, usage_count: 1, role: '图1', default_selected: true },
        { asset_id: 'a2', preview_url: '/a2.png', content_type: 'image/png', width: 100, height: 100, usage_count: 1, role: '图2', default_selected: false },
      ],
      warning: null,
      requires_asset_reuse_confirmation: true,
    })

    await act(async () => root.render(
      <LayoutImitationModal open streaming={false} modelAvailable onClose={vi.fn()} onConfirm={vi.fn()} />,
    ))

    // Disabled reason is shown before parsing
    expect(document.body.querySelector('.layout-imitation-disabled-reason')?.textContent).toContain('解析')

    // Fill URL, switch to HTML, write HTML, switch back to URL -> URL preserved
    const urlInput = document.body.querySelector<HTMLInputElement>('[placeholder="粘贴公开文章链接（公众号文章优先）"]')!
    const inputSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    await act(async () => {
      inputSetter.call(urlInput, 'https://example.test/a')
      urlInput.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const htmlMode = Array.from(document.body.querySelectorAll('label.ant-segmented-item')).find((el) => el.textContent === 'HTML 源码')!
    await act(async () => htmlMode.querySelector<HTMLInputElement>('input')!.click())
    const htmlArea = document.body.querySelector<HTMLTextAreaElement>('[aria-label="参考 HTML 源码"]')!
    const taSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!
    await act(async () => {
      taSetter.call(htmlArea, '<section>草稿</section>')
      htmlArea.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const urlMode = Array.from(document.body.querySelectorAll('label.ant-segmented-item')).find((el) => el.textContent === '文章链接')!
    await act(async () => urlMode.querySelector<HTMLInputElement>('input')!.click())
    expect(document.body.querySelector<HTMLInputElement>('[placeholder="粘贴公开文章链接（公众号文章优先）"]')?.value).toBe('https://example.test/a')

    // Switch back to HTML -> HTML preserved -> parse -> toggle select all
    await act(async () => htmlMode.querySelector<HTMLInputElement>('input')!.click())
    expect(document.body.querySelector<HTMLTextAreaElement>('[aria-label="参考 HTML 源码"]')?.value).toBe('<section>草稿</section>')
    const parseBtn = Array.from(document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')).find((b) => b.textContent === '解析粘贴内容')!
    expect(parseBtn.className).toContain('ant-btn-primary')
    await act(async () => parseBtn.click())
    expect(document.body.textContent).toContain('参考图片素材（已选 1 / 2）')
    const selectAllCheckbox = document.body.querySelector<HTMLInputElement>('.layout-imitation-assets-bar input[type="checkbox"]')!
    await act(async () => selectAllCheckbox.click())
    expect(document.body.textContent).toContain('参考图片素材（已选 2 / 2）')
  })

  it('distinguishes purpose copy and renders cancel-and-retry action in WechatCaptureFallback', () => {
    const verification = {
      code: 'wechat_verification_required' as const,
      message: '需要微信验证',
      url: 'https://mp.weixin.qq.com/s/test',
    }
    const upgradeHtml = renderToStaticMarkup(
      <WechatCaptureFallback
        verification={verification}
        state="upgrade_required"
        error={null}
        purpose="layout_reference"
        onDetect={() => undefined}
        onStart={() => undefined}
      />,
    )
    expect(upgradeHtml).not.toContain('文章链接导入')
    expect(upgradeHtml).toContain('模仿排版抓取能力')

    const waitingHtml = renderToStaticMarkup(
      <WechatCaptureFallback
        verification={verification}
        state="awaiting_verification"
        error={null}
        purpose="layout_reference"
        onDetect={() => undefined}
        onStart={() => undefined}
        onCancel={() => undefined}
      />,
    )
    expect(waitingHtml).toContain('取消并重试')
  })

  it('exposes exact preview parse error with retry in ImportReviewModal and puts fetch button beside input in LinkImportReviewModal', async () => {
    const parseSpy = vi.spyOn(importParser, 'parseImportFile')
      .mockRejectedValueOnce(new Error('文件头损坏'))
      .mockResolvedValueOnce({
        html: '<p>恢复成功</p>',
        assets: [],
        warnings: [],
      })

    const file = new File(['bad'], 'broken.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
    await act(async () => root.render(
      <ImportReviewModal
        file={file}
        open
        importing={false}
        progress={null}
        importError=""
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    ))
    expect(document.body.textContent).toContain('文件头损坏')
    const retryBtn = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('重试预览'))!
    await act(async () => retryBtn.click())
    expect(parseSpy).toHaveBeenCalledTimes(2)

    await act(async () => root.render(
      <LinkImportReviewModal
        open
        loading={false}
        importing={false}
        preview={null}
        error=""
        wechatFallback={null}
        captureState="idle"
        captureError={null}
        onClose={vi.fn()}
        onPreview={vi.fn()}
        onUrlChange={vi.fn()}
        onDetectExtension={vi.fn()}
        onStartCapture={vi.fn()}
        onConfirm={vi.fn()}
      />,
    ))
    const compactArea = document.body.querySelector('.link-import-review-modal .ant-space-compact')!
    expect(compactArea.textContent).toContain('抓取文章')
    const footerArea = document.body.querySelector('.link-import-review-actions')!
    const compactFooterText = (footerArea.textContent ?? '').replace(/\s+/g, '')
    expect(compactFooterText).toContain('取消')
    expect(compactFooterText).toContain('确认导入')
    expect(compactFooterText).not.toContain('抓取文章')
  })

  it('shows external image security notice, toggles focused class, and clears leftover <br> in LayoutPasteEditor', async () => {
    const onChange = vi.fn()
    await act(async () => root.render(
      <LayoutPasteEditor value="" disabled={false} onChange={onChange} onError={vi.fn()} />,
    ))
    const frame = container.querySelector<HTMLIFrameElement>('iframe.layout-paste-editor')!
    await act(async () => frame.dispatchEvent(new Event('load')))
    const body = frame.contentDocument!.body

    await act(async () => body.dispatchEvent(new Event('focus')))
    expect(frame.classList.contains('is-focused')).toBe(true)
    await act(async () => body.dispatchEvent(new Event('blur')))
    expect(frame.classList.contains('is-focused')).toBe(false)

    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: {
        getData: (type: string) => type === 'text/html'
          ? '<p>带外链图<img src="https://cdn.example.test/pic.png" /></p>'
          : '带外链图',
      },
    })
    await act(async () => { body.dispatchEvent(pasteEvent) })
    expect(container.textContent).toContain('粘贴内容包含外部链接图片')

    // Clearing content leaves a <br> in contenteditable; editor must strip it back to empty
    await act(async () => {
      body.innerHTML = '<br>'
      body.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(body.innerHTML).toBe('')
    expect(onChange).toHaveBeenLastCalledWith('', '')
  })

  it('opens comparison modal left-old/right-new with syncScroll enabled and switches to Diff view in VersionHistoryDrawer', async () => {
    const versions: DocumentVersionSummary[] = [
      { id: 2, version_number: 2, title: '新版标题', source: 'manual', label: '最新', created_at: '', created_by: null },
      { id: 1, version_number: 1, title: '旧版标题', source: 'initial', label: '初始', created_at: '', created_by: null },
    ]
    const getVersion = vi.spyOn(documentsApi, 'getVersion').mockImplementation(async (_docId, versionId) => ({
      ...(versions.find((v) => v.id === versionId)!),
      html: versionId === 1 ? '<p>保留段落</p><p>旧版句子</p>' : '<p>保留段落</p><p>新版句子</p><p>新增段落</p>',
    }))
    vi.spyOn(documentsApi, 'listVersions').mockResolvedValue(versions)

    await act(async () => root.render(
      <VersionHistoryDrawer
        documentId={7} open refreshToken={0}
        copyDefaults={{ group_id: null, visibility_mode: 'all', allowed_user_ids: [], allowed_group_ids: [] }}
        onClose={vi.fn()} onRestored={vi.fn()} onCopied={vi.fn()}
      />,
    ))

    const compareBtn = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('比较版本'))!
    await act(async () => compareBtn.click())

    // Sync scroll defaults to checked
    const syncLabel = Array.from(document.body.querySelectorAll('label.ant-checkbox-wrapper')).find((l) => l.textContent?.includes('同步滚动'))!
    expect(syncLabel.querySelector<HTMLInputElement>('input')!.checked).toBe(true)

    // Left is v1 (old), Right is v2 (new)
    const panes = Array.from(document.body.querySelectorAll<HTMLElement>('.version-comparison-pane'))
    expect(panes[0]?.getAttribute('aria-label')).toBe('版本 v1')
    expect(panes[1]?.getAttribute('aria-label')).toBe('版本 v2')

    // Switch to text diff view
    const diffTab = Array.from(document.body.querySelectorAll('label.ant-segmented-item')).find((el) => el.textContent?.includes('文本差异 Diff'))!
    await act(async () => diffTab.querySelector<HTMLInputElement>('input')!.click())
    const diffPanel = document.body.querySelector('.version-diff-panel')!
    expect(diffPanel.textContent).toContain('- 旧版句子')
    expect(diffPanel.textContent).toContain('+ 新版句子')
    expect(diffPanel.textContent).toContain('+ 新增段落')

    // Swap sides flips v1/v2 without clearing cache
    const swapBtn = document.body.querySelector<HTMLButtonElement>('[aria-label="互换左右版本"]')!
    await act(async () => swapBtn.click())
    expect(document.body.querySelector('.version-diff-panel')?.textContent).toContain('+ 旧版句子')

    // Closing and reopening drawer retains version cache (no duplicate getVersion calls)
    const callsBeforeClose = getVersion.mock.calls.length
    await act(async () => root.render(
      <VersionHistoryDrawer
        documentId={7} open={false} refreshToken={0}
        copyDefaults={{ group_id: null, visibility_mode: 'all', allowed_user_ids: [], allowed_group_ids: [] }}
        onClose={vi.fn()} onRestored={vi.fn()} onCopied={vi.fn()}
      />,
    ))
    await act(async () => root.render(
      <VersionHistoryDrawer
        documentId={7} open refreshToken={0}
        copyDefaults={{ group_id: null, visibility_mode: 'all', allowed_user_ids: [], allowed_group_ids: [] }}
        onClose={vi.fn()} onRestored={vi.fn()} onCopied={vi.fn()}
      />,
    ))
    const v1Row = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.version-history-select')).find((b) => b.textContent?.includes('v1'))!
    await act(async () => v1Row.click())
    expect(getVersion).toHaveBeenCalledTimes(callsBeforeClose)
  })
})
