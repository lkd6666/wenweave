// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import PromptComposer from './PromptComposer'
import { normalizeMathMarkdown } from './MarkdownContent'
import { AiThinkingReasoning } from './AiOutput'
import CompliancePanel from './CompliancePanel'
import type { ComplianceReport } from '../types'

describe('Stage 3/4/5 core interaction regressions', () => {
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
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('does not submit PromptComposer on Enter during IME composition', async () => {
    const onSubmit = vi.fn()
    await act(async () => {
      root.render(
        <PromptComposer
          value="测试"
          references={[]}
          templates={[]}
          onChange={vi.fn()}
          onSubmit={onSubmit}
          onRemoveReference={vi.fn()}
          onDuplicateReference={vi.fn()}
          onMoveReference={vi.fn()}
          onRemoveTemplate={vi.fn()}
        />,
      )
    })

    const editor = container.querySelector<HTMLDivElement>('.prompt-composer')!
    await act(async () => {
      editor.dispatchEvent(new Event('compositionstart', { bubbles: true }))
      editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expect(onSubmit).not.toHaveBeenCalled()

    await act(async () => {
      editor.dispatchEvent(new Event('compositionend', { bubbles: true }))
      // Immediate Safari-style Enter right after compositionend is also ignored.
      editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('respects ctrl_enter submitKeyMode in PromptComposer', async () => {
    const onSubmit = vi.fn()
    await act(async () => {
      root.render(
        <PromptComposer
          value="长指令"
          references={[]}
          templates={[]}
          submitKeyMode="ctrl_enter"
          onChange={vi.fn()}
          onSubmit={onSubmit}
          onRemoveReference={vi.fn()}
          onDuplicateReference={vi.fn()}
          onMoveReference={vi.fn()}
          onRemoveTemplate={vi.fn()}
        />,
      )
    })

    const editor = container.querySelector<HTMLDivElement>('.prompt-composer')!
    await act(async () => {
      editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expect(onSubmit).not.toHaveBeenCalled()

    await act(async () => {
      editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }))
    })
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('does not turn CSS snake_case identifiers into LaTeX math', () => {
    expect(normalizeMathMarkdown('调整正文 (font_size) 和行高 (line_height) 与 (data_src)')).toBe(
      '调整正文 (font_size) 和行高 (line_height) 与 (data_src)',
    )
    expect(normalizeMathMarkdown('公式 (R_1=10k\\Omega)')).toBe('公式 $R_1=10k\\Omega$')
  })

  it('allows collapsing AiThinkingReasoning while actively thinking and displays live duration', async () => {
    await act(async () => {
      root.render(<AiThinkingReasoning thinking duration="12 秒" content="正在检查版式层级" />)
    })

    const trigger = container.querySelector<HTMLButtonElement>('.aicss-thinking-reasoning-trigger')!
    expect(trigger.disabled).toBe(false)
    expect(trigger.textContent).toContain('正在思考 · 12 秒')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    await act(async () => {
      trigger.click()
    })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('exposes one-click AI fix action in CompliancePanel when violations exist', () => {
    const report: ComplianceReport = {
      isValid: false,
      violations: [
        {
          key: 'disallow-fixed-position',
          message: '禁止使用 position:fixed',
          items: [{ paragraphIndex: 2, rules: '移除固定定位', outerHTML: '<section style="position:fixed">hi</section>', measurements: {} }],
        },
      ],
      warnMsgs: [],
      engine: {
        mode: 'browser',
        available: true,
        version: '1.0.0',
        commit: 'abc',
        repository: 'spec',
        detail: '',
        skippedRules: [],
      },
    }

    const html = renderToStaticMarkup(
      <CompliancePanel report={report} onCheck={vi.fn()} onFixWithAi={vi.fn()} />,
    )
    expect(html).toContain('一键让 AI 修复')
    expect(html).toContain('让 AI 修复此项')
  })
})
