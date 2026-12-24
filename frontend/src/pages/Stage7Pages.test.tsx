// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'
import PublicSharePage from './PublicSharePage'
import DashboardPage from './DashboardPage'
import WorkboardPage from './WorkboardPage'
import { AppBrandingContext, DEFAULT_APP_BRANDING } from '../brand/appBranding'
import { AppThemeContext } from '../theme/appTheme'
import { registerAppFeedback, resetAppFeedback } from '../theme/appFeedback'
import { useAuthStore } from '../store/authStore'
import { api } from '../api/client'
import { publicSharesApi, PublicShareError } from '../api/publicShares'
import { documentGroupsApi } from '../api/documentGroups'
import { wechatAccountsApi } from '../api/wechatAccounts'
import { workbenchApi } from '../api/workbench'
import { workboardApi } from '../api/workboard'
import { PUBLIC_SHARE_VIEWPORT } from '../utils/articleFrame'
import { DARK_MODE_PREVIEW_SANDBOX } from '../utils/darkModePreview'
import type { DocumentSummary, User, WorkboardData } from '../types'

function stubMatchMedia(matches = false) {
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

function makeDoc(id: number, overrides: Partial<DocumentSummary> = {}): DocumentSummary {
  return {
    id,
    title: `测试推文 ${id}`,
    group_id: 1,
    source_type: 'pdf',
    has_source_file: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
    created_by: { id: 1, username: 'admin', display_name: '管理员' },
    last_modified_by: { id: 1, username: 'admin', display_name: '管理员' },
    visibility_mode: 'all',
    allowed_user_ids: [],
    allowed_group_ids: [],
    wechat_cover_url: '',
    is_ai_editing: false,
    ...overrides,
  }
}

function makeWorkboard(totalCalls: number): WorkboardData {
  return {
    period: '30d',
    start_at: '2026-01-01T00:00:00Z',
    end_at: '2026-01-31T23:59:59Z',
    overview: {
      model_call_count: totalCalls,
      input_tokens: 10000,
      output_tokens: 2000,
      cache_read_tokens: 4000,
      cache_write_tokens: 500,
      cache_hit_rate: 40,
      active_users: 3,
      usage_unreported_calls: 0,
    },
    model_ranking: [
      {
        model_id: 1,
        display_name: 'DeepSeek',
        call_count: totalCalls,
        input_tokens: 10000,
        output_tokens: 2000,
        cache_read_tokens: 4000,
        cache_write_tokens: 500,
        cache_hit_rate: 40,
        usage_unreported_calls: 0,
      },
    ],
    user_ranking: [],
    tweet_activity: {
      total_documents: 12,
      created_documents: 4,
      active_creators: 2,
      ai_versions: 8,
      manual_versions: 2,
    },
  }
}

describe('Stage 7 core pages optimizations', () => {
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
    stubMatchMedia(false)
    vi.clearAllMocks()
    registerAppFeedback({
      message: mockMessage as never,
      modal: mockModal as never,
      notification: mockNotification as never,
    })
    useAuthStore.setState({
      token: 'tok',
      user: {
        id: 1,
        username: 'admin',
        display_name: '管理员',
        role: 'admin',
        is_active: true,
        password_change_required: false,
        created_at: '2026-01-01T00:00:00Z',
      } as User,
    })
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    resetAppFeedback()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('LoginPage guards non-ok /api/auth/me response, shows inline Alert, and renders theme toggle', async () => {
    useAuthStore.setState({ token: null, user: null })
    const setPreference = vi.fn()
    vi.spyOn(api, 'post').mockResolvedValue({ access_token: 'abc', token_type: 'bearer' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: 'bad' }), { status: 500 })))

    await act(async () => {
      root.render(
        <AppThemeContext.Provider value={{ preference: 'system', resolvedTheme: 'light', setPreference }}>
          <AppBrandingContext.Provider value={{ branding: DEFAULT_APP_BRANDING, loading: false, refreshBranding: vi.fn() }}>
            <MemoryRouter initialEntries={['/login']}>
              <LoginPage />
            </MemoryRouter>
          </AppBrandingContext.Provider>
        </AppThemeContext.Provider>,
      )
    })

    expect(container.querySelector('.login-theme-toggle button')).not.toBeNull()

    const usernameInput = container.querySelector<HTMLInputElement>('input[placeholder="请输入账号"]')!
    const passwordInput = container.querySelector<HTMLInputElement>('input[placeholder="请输入密码"]')!
    const setNativeValue = (el: HTMLInputElement, value: string) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      setter.call(el, value)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }

    await act(async () => {
      setNativeValue(usernameInput, 'admin')
      setNativeValue(passwordInput, 'secret123')
    })

    const submitBtn = container.querySelector<HTMLButtonElement>('button[type="submit"]')!
    await act(async () => {
      submitBtn.click()
    })

    expect(useAuthStore.getState().user).toBeNull()
    expect(mockMessage.error).toHaveBeenCalledWith('获取用户信息失败')
    expect(container.querySelector('.ant-alert-error')?.textContent).toContain('获取用户信息失败')
  })

  it('PublicSharePage renders toolbar, pinch-zoom viewport, dark reading mode, non-disruptive polling update bar, and retry on unavailable', async () => {
    vi.useFakeTimers()
    const shareV1 = {
      title: '春季排版指南',
      html: '<p>第一版正文内容</p>',
      cover_url: '',
      cover_crop_235_1: '',
      cover_crop_1_1: '',
      expires_at: '2027-01-01T00:00:00Z',
      revision: 'rev-1',
      asset_refresh_at: '2027-01-01T00:00:00Z',
    }
    const shareV2 = {
      ...shareV1,
      title: '春季排版指南（更新版）',
      html: '<p>第二版正文内容</p>',
      revision: 'rev-2',
    }
    const getSpy = vi.spyOn(publicSharesApi, 'get')
      .mockResolvedValueOnce(shareV1)
      .mockResolvedValueOnce(shareV2)
    vi.spyOn(publicSharesApi, 'revision').mockResolvedValue({
      revision: 'rev-2',
      expires_at: shareV2.expires_at,
    })

    const writeClipboard = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('ClipboardItem', class MockClipboardItem {
      data: Record<string, Blob>
      constructor(data: Record<string, Blob>) {
        this.data = data
      }
    })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { write: writeClipboard, writeText: vi.fn().mockResolvedValue(undefined) },
    })

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/share/test-token']}>
          <Routes>
            <Route path="/share/:token" element={<PublicSharePage />} />
          </Routes>
        </MemoryRouter>,
      )
    })

    expect(container.querySelector('.public-share-shell')).not.toBeNull()
    expect(container.querySelector('.public-share-toolbar-title')?.textContent).toContain('春季排版指南')

    const iframe = container.querySelector<HTMLIFrameElement>('iframe.public-share-frame')!
    expect(iframe.getAttribute('srcdoc')).toContain(PUBLIC_SHARE_VIEWPORT)
    expect(iframe.getAttribute('srcdoc')).not.toContain('scrollbar-width: none')

    // 复制到公众号
    const copyWechatBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('复制到公众号'))!
    await act(async () => {
      copyWechatBtn.click()
    })
    expect(writeClipboard).toHaveBeenCalledOnce()
    expect(mockMessage.success).toHaveBeenCalledWith('已复制到剪贴板，可直接粘贴到公众号后台')

    // 切换夜间阅读模式
    const darkToggleBtn = container.querySelector<HTMLButtonElement>('button[aria-label="切换为夜间阅读"]')!
    await act(async () => {
      darkToggleBtn.click()
    })
    const darkIframe = container.querySelector<HTMLIFrameElement>('iframe.public-share-frame')!
    expect(darkIframe.getAttribute('sandbox')).toBe(DARK_MODE_PREVIEW_SANDBOX)
    expect(darkIframe.getAttribute('srcdoc')).toContain('Darkmode')
    expect(darkIframe.getAttribute('srcdoc')).toContain(PUBLIC_SHARE_VIEWPORT)

    // 15 秒轮询发现新 revision，不直接覆盖正文，而是展示更新条
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(getSpy).toHaveBeenCalledTimes(2)
    expect(container.querySelector('.public-share-update-bar')?.textContent).toContain('作者已更新内容')
    expect(container.querySelector('.public-share-toolbar-title')?.textContent).toBe('春季排版指南')

    const refreshBtn = container.querySelector<HTMLButtonElement>('.public-share-update-bar button')!
    await act(async () => {
      refreshBtn.click()
    })
    expect(container.querySelector('.public-share-update-bar')).toBeNull()
    expect(container.querySelector('.public-share-toolbar-title')?.textContent).toBe('春季排版指南（更新版）')
  })

  it('PublicSharePage shows retry button on unavailable error and reloads content when clicked', async () => {
    const shareOk = {
      title: '恢复加载成功',
      html: '<p>正文已恢复</p>',
      cover_url: '',
      cover_crop_235_1: '',
      cover_crop_1_1: '',
      expires_at: '2027-01-01T00:00:00Z',
      revision: 'rev-1',
      asset_refresh_at: '2027-01-01T00:00:00Z',
    }
    const getSpy = vi.spyOn(publicSharesApi, 'get')
      .mockRejectedValueOnce(new PublicShareError(503, 'unavailable'))
      .mockResolvedValueOnce(shareOk)

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/share/err-token']}>
          <Routes>
            <Route path="/share/:token" element={<PublicSharePage />} />
          </Routes>
        </MemoryRouter>,
      )
    })

    const retryBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('重新加载'))!
    expect(retryBtn).toBeDefined()

    await act(async () => {
      retryBtn.click()
    })
    expect(getSpy).toHaveBeenCalledTimes(2)
    expect(container.querySelector('.public-share-toolbar-title')?.textContent).toBe('恢复加载成功')
  })

  it('DashboardPage fixes ARIA group heading, moves file input out of actions, uses dark-safe source icons, and invalidates stale view cache on write', async () => {
    const doc1 = makeDoc(101, { title: '品牌宣传推文', source_type: 'pdf' })
    const group = {
      id: 1,
      name: '默认分组',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-02T00:00:00Z',
      created_by: { id: 1, username: 'admin', display_name: '管理员' },
      last_modified_by: { id: 1, username: 'admin', display_name: '管理员' },
      visibility_mode: 'all' as const,
      allowed_user_ids: [],
      allowed_group_ids: [],
    }
    vi.spyOn(documentGroupsApi, 'list').mockResolvedValue([group])
    vi.spyOn(wechatAccountsApi, 'available').mockResolvedValue([])
    vi.spyOn(workbenchApi, 'groups').mockResolvedValue({
      groups: {
        items: [{
          group,
          document_total: 1,
          documents: { items: [doc1], total: 1, page: 1, page_size: 5 },
        }],
        total: 1,
        page: 1,
        page_size: 10,
      },
      ungrouped: { items: [], total: 0, page: 1, page_size: 5 },
    })
    const documentsSpy = vi.spyOn(workbenchApi, 'documents').mockResolvedValue({
      items: [{ ...doc1, group_name: '默认分组' }],
      total: 1,
      page: 1,
      page_size: 20,
    })
    const createGroupSpy = vi.spyOn(documentGroupsApi, 'create').mockResolvedValue({ ...group, id: 2, name: '新活动分组' })

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/workbench']}>
          <DashboardPage />
        </MemoryRouter>,
      )
    })

    // 1. 文件 input 不在 .dashboard-actions 内
    const actionsEl = container.querySelector('.dashboard-actions')!
    expect(actionsEl.querySelector('input[type="file"]')).toBeNull()
    expect(container.querySelector('.dashboard-page > input[type="file"]')).not.toBeNull()

    // 2. 分组头无嵌套交互：外层无 role="button"，左侧为语义 button，右侧为兄弟节点
    const heading = container.querySelector('.dashboard-group-heading')!
    expect(heading.getAttribute('role')).toBeNull()
    const headingBtn = heading.querySelector<HTMLButtonElement>(':scope > button.dashboard-group-heading-btn')
    expect(headingBtn).not.toBeNull()
    expect(headingBtn?.getAttribute('aria-expanded')).toBe('true')
    expect(headingBtn?.querySelector('button')).toBeNull()
    expect(heading.querySelector(':scope > .dashboard-group-actions')).not.toBeNull()

    // 3. 来源图标使用 dark-safe 类名
    expect(container.querySelector('.dashboard-source-icon.is-pdf')).not.toBeNull()

    // 4. 切换到全部推文加载缓存，再切回分组浏览并新建分组，随后再切到全部推文应重新请求（无脏缓存）
    const allTab = Array.from(container.querySelectorAll('[role="tab"]')).find((el) => el.textContent?.includes('全部推文')) as HTMLElement
    const groupedTab = Array.from(container.querySelectorAll('[role="tab"]')).find((el) => el.textContent?.includes('分组浏览')) as HTMLElement
    await act(async () => {
      allTab.click()
    })
    expect(documentsSpy).toHaveBeenCalledTimes(1)

    await act(async () => {
      groupedTab.click()
    })

    const createGroupBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('新建分组'))!
    await act(async () => {
      createGroupBtn.click()
    })
    const groupInput = document.body.querySelector<HTMLInputElement>('input[placeholder="例如：品牌活动"]')!
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    await act(async () => {
      setter.call(groupInput, '新活动分组')
      groupInput.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => {
      groupInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }))
    })
    expect(createGroupSpy).toHaveBeenCalledWith('新活动分组')

    // 再次切到全部推文，因缓存已失效，应重新发第 2 次请求
    await act(async () => {
      allTab.click()
    })
    expect(documentsSpy).toHaveBeenCalledTimes(2)
  })

  it('WorkboardPage uses div wrapper instead of nested main, protects against stale period responses, and keeps monitor link on compact viewports', async () => {
    let resolveFirst: (value: WorkboardData) => void = () => {}
    let resolveSecond: (value: WorkboardData) => void = () => {}
    const getSpy = vi.spyOn(workboardApi, 'get')
      .mockImplementationOnce(() => new Promise<WorkboardData>((resolve) => { resolveFirst = resolve }))
      .mockImplementationOnce(() => new Promise<WorkboardData>((resolve) => { resolveSecond = resolve }))

    await act(async () => {
      root.render(
        <AppThemeContext.Provider value={{ preference: 'dark', resolvedTheme: 'dark', setPreference: vi.fn() }}>
          <MemoryRouter initialEntries={['/']}>
            <WorkboardPage />
          </MemoryRouter>
        </AppThemeContext.Provider>,
      )
    })

    // 外层是 div.wb-page 而非 main.wb-page
    expect(container.querySelector('main.wb-page')).toBeNull()
    expect(container.querySelector('div.wb-page')).not.toBeNull()

    // 移动端（matchMedia 默认 false -> isCompact=true）依然保留实时监控入口
    const monitorBtn = container.querySelector<HTMLButtonElement>('button[aria-label="实时监控"]')
    expect(monitorBtn).not.toBeNull()

    // 切换周期到“今日”，让后发的快请求先返回，先发的慢请求后返回，不应覆盖最新周期数据
    const todayOption = Array.from(container.querySelectorAll('.ant-segmented-item')).find((el) => el.textContent?.includes('今日')) as HTMLElement
    await act(async () => {
      todayOption.click()
    })
    expect(getSpy).toHaveBeenCalledTimes(2)

    await act(async () => {
      resolveSecond(makeWorkboard(42))
    })
    expect(container.querySelector('.wb-hero-total')?.textContent).toBe('42')

    await act(async () => {
      resolveFirst(makeWorkboard(999))
    })
    // 旧请求被忽略，仍展示 42
    expect(container.querySelector('.wb-hero-total')?.textContent).toBe('42')
  })
})
