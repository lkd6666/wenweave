// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminArticleTypographyPage from './AdminArticleTypographyPage'
import AdminImageLibraryPage from './AdminImageLibraryPage'
import AdminBrandingPage from './AdminBrandingPage'
import AdminWeChatAccountsPage from './AdminWeChatAccountsPage'
import AdminModelsPage from './AdminModelsPage'
import { articleTypographyApi } from '../../api/articleTypography'
import { imageLibraryApi } from '../../api/imageLibrary'
import { brandingApi } from '../../api/branding'
import { wechatAccountsApi } from '../../api/wechatAccounts'
import { usersApi } from '../../api/users'
import { userGroupsApi } from '../../api/userGroups'
import { aiProvidersApi } from '../../api/aiProviders'
import { AppBrandingContext, DEFAULT_APP_BRANDING } from '../../brand/appBranding'
import { registerAppFeedback, resetAppFeedback } from '../../theme/appFeedback'

function stubMatchMedia(matches = true) {
  vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })))
}

describe('Stage 7 admin pages optimizations', () => {
  let container: HTMLDivElement
  let root: Root
  const mockMessage = {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
    loading: vi.fn(),
    open: vi.fn(),
    destroy: vi.fn(),
  }
  const mockModal = {
    confirm: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  }
  const mockNotification = {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
    open: vi.fn(),
    destroy: vi.fn(),
  }

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    stubMatchMedia(true)
    vi.clearAllMocks()
    registerAppFeedback({
      message: mockMessage as never,
      modal: mockModal as never,
      notification: mockNotification as never,
    })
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
  })

  it('AdminArticleTypographyPage renders live preview split layout and updates preview on preset click', async () => {
    vi.spyOn(articleTypographyApi, 'get').mockResolvedValue({
      horizontal_padding_px: 4,
      paragraph_spacing_px: 20,
      font_size_px: 15,
      line_height_em: 2,
      letter_spacing_px: 1,
      text_indent_em: 2,
      text_color: '#000000',
      updated_at: null,
    })

    await act(async () => {
      root.render(<AdminArticleTypographyPage />)
    })

    expect(container.querySelector('.article-typography-layout')).not.toBeNull()
    expect(container.querySelector('.article-typography-preview-phone')).not.toBeNull()

    const compactPresetBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('资讯紧凑'))!
    expect(compactPresetBtn).toBeDefined()

    await act(async () => {
      compactPresetBtn.click()
    })

    const previewParagraph = container.querySelector<HTMLParagraphElement>('[data-testid="typography-preview-body"] p')!
    expect(previewParagraph.style.fontSize).toBe('14px')
    expect(previewParagraph.style.lineHeight).toBe('1.7em')
    expect(previewParagraph.style.marginTop).toBe('14px')
    expect(previewParagraph.style.letterSpacing).toBe('0.5px')
  })

  it('AdminImageLibraryPage shows sticky unsaved bar on dirty state, supports discard, and provides preview button', async () => {
    vi.spyOn(imageLibraryApi, 'settings').mockResolvedValue({
      mode: 'personal',
      total_assets: 1,
      shared_count: 0,
      updated_at: null,
    })
    vi.spyOn(imageLibraryApi, 'settingsAssetsPage').mockResolvedValue({
      items: [
        {
          id: 'img-1',
          name: 'banner.png',
          url: '/img/banner.png',
          source: 'upload',
          owner_name: '管理员',
          is_shared: false,
          created_at: '2026-01-01T00:00:00Z',
        } as never,
      ],
      total: 1,
      page: 1,
      page_size: 36,
      total_assets: 1,
      shared_count: 0,
    })

    await act(async () => {
      root.render(<AdminImageLibraryPage />)
    })

    expect(container.querySelector('.admin-image-library-save-bar')).toBeNull()

    const sharedRadio = container.querySelector<HTMLInputElement>('input[type="radio"][value="shared"]')!
    await act(async () => {
      sharedRadio.click()
    })

    expect(container.querySelector('.admin-image-library-save-bar')).not.toBeNull()
    expect(container.querySelector('button[aria-label="放大预览 banner.png"]')).not.toBeNull()

    // 点击保存时通过 appModal.confirm 确认
    const saveBtn = container.querySelector<HTMLButtonElement>('.admin-image-library-save-bar button.ant-btn-primary')!
    await act(async () => {
      saveBtn.click()
    })
    expect(mockModal.confirm).toHaveBeenCalledOnce()

    // 点击撤销更改后吸底栏消失
    const discardBtn = Array.from(container.querySelectorAll('.admin-image-library-save-bar button')).find((b) => b.textContent?.includes('撤销更改')) as HTMLButtonElement
    await act(async () => {
      discardBtn.click()
    })
    expect(container.querySelector('.admin-image-library-save-bar')).toBeNull()
  })

  it('AdminBrandingPage wires branding loading state and wraps remove actions in Popconfirm', async () => {
    const removeSpy = vi.spyOn(brandingApi, 'remove').mockResolvedValue(DEFAULT_APP_BRANDING)

    await act(async () => {
      root.render(
        <AppBrandingContext.Provider
          value={{
            branding: {
              ...DEFAULT_APP_BRANDING,
              logo_url: '/logo.png',
              favicon_url: '/fav.png',
            },
            loading: true,
            refreshBranding: vi.fn(),
          }}
        >
          <AdminBrandingPage />
        </AppBrandingContext.Provider>,
      )
    })

    expect(container.querySelectorAll('.ant-card-loading').length).toBe(2)

    await act(async () => {
      root.render(
        <AppBrandingContext.Provider
          value={{
            branding: {
              ...DEFAULT_APP_BRANDING,
              logo_url: '/logo.png',
              favicon_url: '/fav.png',
            },
            loading: false,
            refreshBranding: vi.fn(),
          }}
        >
          <AdminBrandingPage />
        </AppBrandingContext.Provider>,
      )
    })

    const removeButtons = Array.from(container.querySelectorAll('button')).filter((b) => b.textContent?.includes('移除'))
    expect(removeButtons).toHaveLength(2)
    await act(async () => {
      removeButtons[0]!.click()
    })
    // Popconfirm 拦截直接删除，此时尚未调用 remove API
    expect(removeSpy).not.toHaveBeenCalled()
  })

  it('AdminWeChatAccountsPage keeps Alert visible while loading', async () => {
    vi.spyOn(wechatAccountsApi, 'list').mockReturnValue(new Promise(() => {}))
    vi.spyOn(usersApi, 'list').mockReturnValue(new Promise(() => {}))
    vi.spyOn(userGroupsApi, 'list').mockReturnValue(new Promise(() => {}))

    await act(async () => {
      root.render(<AdminWeChatAccountsPage />)
    })

    expect(container.querySelector('.ant-alert-info')).not.toBeNull()
  })

  it('AdminModelsPage groups advanced thinking JSON inside a Collapse with forceRender', async () => {
    vi.spyOn(aiProvidersApi, 'list').mockResolvedValue([
      {
        id: 1,
        name: 'DeepSeek',
        provider_type: 'openai_compatible',
        base_url: 'https://api.deepseek.com/v1',
        api_key_masked: 'sk-***',
        is_enabled: true,
        availability_time_ranges: [],
        image_protocol: '',
        image_base_url: '',
        image_models: [],
        models: [
          {
            id: 10,
            provider_id: 1,
            model_name: 'deepseek-reasoner',
            display_name: 'DeepSeek R1',
            description: '',
            context_window_tokens: 64000,
            context_compaction_threshold_tokens: 48000,
            max_output_tokens: 8000,
            tool_result_max_tokens: 4000,
            is_default: true,
            is_enabled: true,
            is_multimodal: false,
            image_delivery_mode: 'auto',
            supports_disabled_thinking: true,
            default_thinking_effort: 'auto',
            prompt_cache_enabled: true,
            thinking_config: { enabled: { reasoning_effort: 'high' } },
            availability_time_ranges: [],
            access_mode: 'all',
            allowed_user_ids: [],
            allowed_group_ids: [],
          } as never,
        ],
      } as never,
    ])
    vi.spyOn(aiProvidersApi, 'listPresets').mockResolvedValue([])
    vi.spyOn(usersApi, 'list').mockResolvedValue([])
    vi.spyOn(userGroupsApi, 'list').mockResolvedValue([])

    await act(async () => {
      root.render(
        <MemoryRouter>
          <AdminModelsPage />
        </MemoryRouter>,
      )
    })

    const editModelBtn = Array.from(container.querySelectorAll('table button')).find((b) => b.textContent?.includes('编辑')) as HTMLButtonElement
    expect(editModelBtn).toBeDefined()

    await act(async () => {
      editModelBtn.click()
    })

    const collapseHeader = Array.from(document.body.querySelectorAll('.ant-collapse-header')).find((el) => el.textContent?.includes('高级推理与缓存参数'))
    expect(collapseHeader).toBeDefined()
    expect(collapseHeader?.textContent).toContain('已配置')
    // forceRender 保证折叠时 textarea 已挂载并持有原 JSON
    const jsonTextarea = document.body.querySelector<HTMLTextAreaElement>('textarea[placeholder*="reasoning_effort"]')
    expect(jsonTextarea?.value).toContain('reasoning_effort')
  })
})
