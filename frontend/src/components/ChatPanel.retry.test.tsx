// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { AgentRunNotice } from './ChatPanel'

afterEach(() => { vi.useRealTimers() })

it('transitions an expired wait into progress confirmation and shows total request counts', async () => {
  vi.useFakeTimers()
  const container = document.createElement('div')
  const root = createRoot(container)
  const notice = { kind: 'retrying' as const, title: '模型请求：等待重试', detail: '服务限流',
    phase: 'waiting' as const, attempt: 2, maxAttempts: 3, retryDelaySeconds: 2, retryStartedAtMs: Date.now() }
  try {
    await act(async () => { root.render(<AgentRunNotice notice={notice} />) })
    expect(container.textContent).toContain('第 2/3 次请求')
    expect(container.textContent).toContain('2 秒后重试')
    await act(async () => { await vi.advanceTimersByTimeAsync(2100) })
    expect(container.textContent).toContain('等待时间已到，正在确认请求进度')
    expect(container.textContent).not.toContain('0 秒后重试')
    await act(async () => { root.render(<AgentRunNotice notice={{ ...notice, phase: 'attempting', retryDelaySeconds: undefined }} />) })
    expect(container.textContent).toContain('正在请求，等待响应')
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

it('shows friendly upstream guidance with expandable raw details for error notices', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const raw = 'Error code: 502 - Bad Gateway from upstream provider'
  try {
    await act(async () => {
      root.render(<AgentRunNotice notice={{ kind: 'error', title: '对话请求未完成', detail: raw, errorContext: 'chat' }} />)
    })
    expect(container.textContent).toContain('上游模型服务异常（HTTP 502）')
    expect(container.textContent).toContain('建议更换模型或供应商')
    expect(container.textContent).toContain('更换其他模型 / 模型供应商')
    expect(container.textContent).not.toContain('Bad Gateway from upstream provider')

    const toggle = container.querySelector<HTMLButtonElement>('.friendly-error-toggle')
    expect(toggle).toBeTruthy()
    expect(toggle!.textContent).toContain('展开具体错误')
    await act(async () => { toggle!.click() })
    expect(container.textContent).toContain('Bad Gateway from upstream provider')
    expect(toggle!.textContent).toContain('收起具体错误')
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
