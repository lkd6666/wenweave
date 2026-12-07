// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import {
  COMPLIANCE_READY_MESSAGE,
  COMPLIANCE_RESULT_MESSAGE,
  COMPLIANCE_RUN_MESSAGE,
  COMPLIANCE_SANDBOX_ATTR,
  OFFICIAL_COMPLIANCE_ENGINE_COMMIT,
  OFFICIAL_COMPLIANCE_ENGINE_VERSION,
  buildComplianceSandboxDocument,
  executeDelegatedComplianceCheck,
  parseOfficialComplianceRawResult,
  runBrowserComplianceCheck,
} from './wechatCompliance'

describe('wechatCompliance browser sandbox', () => {
  it('builds an opaque CSP sandbox document without allow-same-origin or unescaped script tags', () => {
    expect(COMPLIANCE_SANDBOX_ATTR).toBe('allow-scripts')
    expect(COMPLIANCE_SANDBOX_ATTR).not.toContain('allow-same-origin')

    const doc = buildComplianceSandboxDocument('console.log("</script>");', 'nonce123')
    expect(doc).toContain("script-src 'nonce-nonce123'")
    expect(doc).toContain("default-src 'none'")
    expect(doc).toContain("connect-src 'none'")
    expect(doc).toContain('<\\/script>')
    expect(doc).not.toContain('console.log("</script>")')
  })

  it('normalizes official raw output into a browser-mode ComplianceReport', () => {
    const report = parseOfficialComplianceRawResult({
      isValid: false,
      inValidInfo: {
        width: {
          violateRules: '宽度规则',
          items: [
            { paragraphIndex: 1, outerHTML: '<section style="width:900px">x</section>', rules: '存在溢出问题', thIndex: 3 },
          ],
        },
      },
      warnMsgs: ['提示'],
    })

    expect(report.isValid).toBe(false)
    expect(report.engine.available).toBe(true)
    expect(report.engine.mode).toBe('browser')
    expect(report.engine.version).toBe(OFFICIAL_COMPLIANCE_ENGINE_VERSION)
    expect(report.engine.commit).toBe(OFFICIAL_COMPLIANCE_ENGINE_COMMIT)
    expect(report.engine.skippedRules).toEqual([])
    expect(report.violations).toHaveLength(1)
    expect(report.violations[0].key).toBe('width')
    expect(report.violations[0].items[0].measurements).toEqual({ thIndex: 3 })
    expect(report.warnMsgs).toEqual(['提示'])
  })

  it('runs a token-verified postMessage handshake and removes the hidden iframe afterward', async () => {
    const sentToIframe: unknown[] = []
    let createdIframe: HTMLIFrameElement | null = null
    const fakeWindow = {
      postMessage: (msg: unknown) => {
        sentToIframe.push(msg)
        const payload = msg as { type: string; token: string; html: string }
        if (payload.type === COMPLIANCE_RUN_MESSAGE) {
          window.dispatchEvent(new MessageEvent('message', {
            source: fakeWindow as unknown as Window,
            data: { type: COMPLIANCE_RESULT_MESSAGE, token: 'wrong-token', ok: true, rawResult: { isValid: false } },
          }))
          window.dispatchEvent(new MessageEvent('message', {
            source: fakeWindow as unknown as Window,
            data: {
              type: COMPLIANCE_RESULT_MESSAGE,
              token: payload.token,
              ok: true,
              rawResult: { isValid: true, inValidInfo: {}, warnMsgs: [] },
            },
          }))
        }
      },
    }

    const originalCreate = document.createElement.bind(document)
    const createSpy = vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = originalCreate(tagName)
      if (tagName.toLowerCase() === 'iframe') {
        createdIframe = el as HTMLIFrameElement
        Object.defineProperty(createdIframe, 'contentWindow', { value: fakeWindow, configurable: true })
        queueMicrotask(() => {
          const match = /nonce-([a-f0-9]+)/i.exec(createdIframe?.srcdoc ?? '')
          if (match) {
            window.dispatchEvent(new MessageEvent('message', {
              source: fakeWindow as unknown as Window,
              data: { type: COMPLIANCE_READY_MESSAGE, token: match[1] },
            }))
          }
        })
      }
      return el
    }) as typeof document.createElement)

    try {
      const outcome = await runBrowserComplianceCheck('<p>测试</p>', {
        bundleLoader: async () => 'window.VerifyArticleStructure = {};',
        timeoutMs: 3_000,
      })
      expect(outcome.report.isValid).toBe(true)
      expect(outcome.report.engine.mode).toBe('browser')
      expect(sentToIframe).toHaveLength(1)
      expect(createdIframe).not.toBeNull()
      expect(createdIframe!.getAttribute('sandbox')).toBe('allow-scripts')
      expect(document.body.contains(createdIframe)).toBe(false)
    } finally {
      createSpy.mockRestore()
    }
  })

  it('delegates SSE requests: submits raw_result, skips 404, and signals immediate fallback on errors/version drift', async () => {
    const submitOk = vi.fn().mockResolvedValue({ accepted: true, reason: 'accepted' })
    await executeDelegatedComplianceCheck(
      {
        request_id: 'req-1',
        run_id: 'run-1',
        document_id: 5,
        html_sha256: 'a'.repeat(64),
        engine_version: OFFICIAL_COMPLIANCE_ENGINE_VERSION,
        engine_commit: OFFICIAL_COMPLIANCE_ENGINE_COMMIT,
        timeout_ms: 15_000,
      },
      {
        fetchPendingHtml: vi.fn().mockResolvedValue('<p>hi</p>'),
        submitResult: submitOk,
        runBrowserCheck: vi.fn().mockResolvedValue({
          report: parseOfficialComplianceRawResult({ isValid: true, inValidInfo: {}, warnMsgs: [] }),
          rawResult: { isValid: true, inValidInfo: {}, warnMsgs: [] },
        }),
      },
    )
    expect(submitOk).toHaveBeenCalledWith(5, 'run-1', 'req-1', expect.objectContaining({
      available: true,
      html_sha256: 'a'.repeat(64),
      raw_result: { isValid: true, inValidInfo: {}, warnMsgs: [] },
    }))

    // 404 -> already expired/resolved by another tab -> do not submit
    const submitSkip = vi.fn()
    await executeDelegatedComplianceCheck(
      {
        request_id: 'req-2',
        run_id: 'run-1',
        document_id: 5,
        html_sha256: 'b'.repeat(64),
        timeout_ms: 15_000,
      },
      {
        fetchPendingHtml: vi.fn().mockResolvedValue(null),
        submitResult: submitSkip,
      },
    )
    expect(submitSkip).not.toHaveBeenCalled()

    // Stale version -> immediate available:false without fetching HTML
    const fetchNever = vi.fn()
    const submitMismatch = vi.fn().mockResolvedValue({ accepted: false, reason: 'engine_version_mismatch' })
    await executeDelegatedComplianceCheck(
      {
        request_id: 'req-3',
        run_id: 'run-1',
        document_id: 5,
        html_sha256: 'c'.repeat(64),
        engine_version: '9.9.9',
        timeout_ms: 15_000,
      },
      {
        fetchPendingHtml: fetchNever,
        submitResult: submitMismatch,
      },
    )
    expect(fetchNever).not.toHaveBeenCalled()
    expect(submitMismatch).toHaveBeenCalledWith(5, 'run-1', 'req-3', expect.objectContaining({ available: false }))

    // Sandbox failure -> immediate available:false so server falls back to static rules right away
    const submitErr = vi.fn().mockResolvedValue({ accepted: true, reason: 'fallback_static' })
    await executeDelegatedComplianceCheck(
      {
        request_id: 'req-4',
        run_id: 'run-1',
        document_id: 5,
        html_sha256: 'd'.repeat(64),
        timeout_ms: 15_000,
      },
      {
        fetchPendingHtml: vi.fn().mockResolvedValue('<p>boom</p>'),
        submitResult: submitErr,
        runBrowserCheck: vi.fn().mockRejectedValue(new Error('sandbox boom')),
      },
    )
    expect(submitErr).toHaveBeenCalledWith(5, 'run-1', 'req-4', expect.objectContaining({
      available: false,
      detail: 'sandbox boom',
    }))
  })
})
