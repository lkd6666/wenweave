import type { ComplianceCheckRequestEvent, ComplianceReport, ComplianceViolation, ComplianceViolationItem } from '../types'

export const OFFICIAL_COMPLIANCE_ENGINE_VERSION = '0.2.31'
export const OFFICIAL_COMPLIANCE_ENGINE_COMMIT = '5d0902c5b4c208a4f08c05deeeccf22082447847'
export const OFFICIAL_COMPLIANCE_ENGINE_REPOSITORY = 'https://github.com/wechatjs/verify-article-structure-spec'

export const COMPLIANCE_SANDBOX_ATTR = 'allow-scripts'
export const COMPLIANCE_READY_MESSAGE = 'yiban-wechat-compliance-ready'
export const COMPLIANCE_RUN_MESSAGE = 'yiban-wechat-compliance-run'
export const COMPLIANCE_RESULT_MESSAGE = 'yiban-wechat-compliance-result'

const DEFAULT_TIMEOUT_MS = 12_000

let bundlePromise: Promise<string> | null = null
let executionQueue: Promise<unknown> = Promise.resolve()

export function loadOfficialComplianceBundle(): Promise<string> {
  if (!bundlePromise) {
    bundlePromise = import('virtual:wechat-compliance-bundle').then((mod) => {
      if (typeof mod.default !== 'string' || !mod.default.trim()) {
        throw new Error('官方微信合规规则包加载为空')
      }
      return mod.default
    }).catch((error) => {
      bundlePromise = null
      throw error
    })
  }
  return bundlePromise
}

function escapeInlineScript(source: string): string {
  return source.replace(/<\/script/gi, '<\\/script')
}

function createSandboxToken(): string {
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`
}

function buildSandboxCsp(nonce: string): string {
  return [
    "default-src 'none'",
    "base-uri 'none'",
    `script-src 'nonce-${nonce}'`,
    "style-src 'unsafe-inline'",
    'img-src http: https: data: blob:',
    'font-src data: blob:',
    "connect-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
  ].join('; ')
}

/**
 * Builds an opaque sandboxed iframe document (never add ``allow-same-origin``)
 * that executes the vendored ``verify-article-structure`` IIFE bundle against
 * untrusted article HTML delivered via ``postMessage``.
 */
export function buildComplianceSandboxDocument(bundleSource: string, token: string): string {
  const safeBundle = escapeInlineScript(bundleSource)
  const runner = `
(() => {
  const expectedToken = ${JSON.stringify(token)};
  const readyType = ${JSON.stringify(COMPLIANCE_READY_MESSAGE)};
  const runType = ${JSON.stringify(COMPLIANCE_RUN_MESSAGE)};
  const resultType = ${JSON.stringify(COMPLIANCE_RESULT_MESSAGE)};
  let started = false;

  const toJsonSafe = (value, depth) => {
    if (value === null || value === undefined) return value;
    const t = typeof value;
    if (t === 'boolean' || t === 'number' || t === 'string') return value;
    if (depth >= 3) return String(value);
    if (Array.isArray(value)) return value.slice(0, 32).map((item) => toJsonSafe(item, depth + 1));
    if (t === 'object') {
      const out = {};
      for (const key of Object.keys(value)) {
        if (key === 'node') continue;
        out[key] = toJsonSafe(value[key], depth + 1);
      }
      return out;
    }
    return String(value);
  };

  const serializeRaw = (raw) => {
    if (!raw || typeof raw !== 'object') {
      throw new Error('官方引擎返回了无效结果');
    }
    const invalidInfo = {};
    if (raw.inValidInfo && typeof raw.inValidInfo === 'object') {
      for (const [key, entry] of Object.entries(raw.inValidInfo)) {
        if (!entry || typeof entry !== 'object') continue;
        const items = Array.isArray(entry.items)
          ? entry.items
              .filter((item) => item && typeof item === 'object')
              .map((item) => toJsonSafe(item, 0))
          : [];
        invalidInfo[key] = {
          violateRules: String(entry.violateRules || entry.message || ''),
          items,
        };
      }
    }
    const warnMsgs = Array.isArray(raw.warnMsgs) ? raw.warnMsgs.map((item) => String(item)) : [];
    return {
      isValid: Boolean(raw.isValid),
      inValidInfo: invalidInfo,
      warnMsgs,
    };
  };

  window.addEventListener('message', async (event) => {
    if (started) return;
    const data = event.data;
    if (!data || typeof data !== 'object' || data.type !== runType || data.token !== expectedToken) return;
    if (typeof data.html !== 'string') return;
    started = true;
    try {
      const api = window.VerifyArticleStructure;
      if (!api || typeof api.verifyArticleStructure !== 'function') {
        throw new Error('官方微信合规规则包未正确初始化');
      }
      const container = document.createElement('div');
      const inert = document.createElement('template');
      inert.innerHTML = data.html;
      for (const node of inert.content.querySelectorAll('script, iframe, object, embed, link, meta, base')) {
        node.remove();
      }
      for (const node of inert.content.querySelectorAll('*')) {
        for (const attr of [...node.attributes]) {
          if (attr.localName.toLowerCase().startsWith('on')) {
            node.removeAttributeNode(attr);
          }
        }
      }
      container.append(inert.content);
      const raw = await api.verifyArticleStructure(container);
      parent.postMessage({ type: resultType, token: expectedToken, ok: true, rawResult: serializeRaw(raw) }, '*');
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err || '未知错误');
      parent.postMessage({ type: resultType, token: expectedToken, ok: false, error: detail }, '*');
    }
  });

  parent.postMessage({ type: readyType, token: expectedToken }, '*');
})();`

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="referrer" content="no-referrer" />
  <meta http-equiv="Content-Security-Policy" content="${buildSandboxCsp(token)}" />
  <script nonce="${token}">${safeBundle}</script>
  <script nonce="${token}">${escapeInlineScript(runner)}</script>
</head>
<body></body>
</html>`
}

function normalizeViolationItem(raw: Record<string, unknown>): ComplianceViolationItem {
  const measurements: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (key === 'paragraphIndex' || key === 'outerHTML' || key === 'rules' || key === 'node') continue
    measurements[key] = value
  }
  const rawIdx = raw.paragraphIndex
  const paragraphIndex = typeof rawIdx === 'number' || typeof rawIdx === 'string' ? rawIdx : null
  return {
    paragraphIndex,
    outerHTML: typeof raw.outerHTML === 'string' ? raw.outerHTML : String(raw.outerHTML ?? ''),
    rules: typeof raw.rules === 'string' ? raw.rules : String(raw.rules ?? ''),
    measurements,
  }
}

export function parseOfficialComplianceRawResult(raw: unknown): ComplianceReport {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('官方微信合规引擎返回了无效结果')
  }
  const record = raw as Record<string, unknown>
  const invalidInfo = record.inValidInfo
  const violations: ComplianceViolation[] = []
  if (invalidInfo && typeof invalidInfo === 'object' && !Array.isArray(invalidInfo)) {
    for (const [key, entry] of Object.entries(invalidInfo as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
      const group = entry as Record<string, unknown>
      const rawItems = Array.isArray(group.items) ? group.items : []
      const items = rawItems
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
        .map(normalizeViolationItem)
      violations.push({
        key,
        message: String(group.violateRules ?? group.message ?? ''),
        items,
      })
    }
  }
  const warnMsgs = Array.isArray(record.warnMsgs) ? record.warnMsgs.map((item) => String(item)) : []
  return {
    engine: {
      version: OFFICIAL_COMPLIANCE_ENGINE_VERSION,
      commit: OFFICIAL_COMPLIANCE_ENGINE_COMMIT,
      repository: OFFICIAL_COMPLIANCE_ENGINE_REPOSITORY,
      available: true,
      detail: '已在当前浏览器隔离沙箱完成微信官方全量规则检测。',
      mode: 'browser',
      skippedRules: [],
    },
    isValid: Boolean(record.isValid) && violations.length === 0,
    violations,
    warnMsgs,
  }
}

export interface BrowserComplianceCheckOptions {
  timeoutMs?: number
  signal?: AbortSignal
  bundleLoader?: () => Promise<string>
}

export interface BrowserComplianceCheckOutcome {
  report: ComplianceReport
  rawResult: Record<string, unknown>
}

async function executeInSandbox(
  html: string,
  options: BrowserComplianceCheckOptions,
): Promise<BrowserComplianceCheckOutcome> {
  if (typeof document === 'undefined' || !document.body) {
    throw new Error('当前环境不支持浏览器沙箱检测')
  }
  options.signal?.throwIfAborted()
  const loader = options.bundleLoader ?? loadOfficialComplianceBundle
  const bundleSource = await loader()
  options.signal?.throwIfAborted()

  const token = createSandboxToken()
  const timeoutMs = Math.max(1_000, Math.round(options.timeoutMs ?? DEFAULT_TIMEOUT_MS))

  return await new Promise<BrowserComplianceCheckOutcome>((resolve, reject) => {
    const iframe = document.createElement('iframe')
    iframe.setAttribute('sandbox', COMPLIANCE_SANDBOX_ATTR)
    iframe.setAttribute('aria-hidden', 'true')
    iframe.setAttribute('tabindex', '-1')
    iframe.referrerPolicy = 'no-referrer'
    Object.assign(iframe.style, {
      position: 'fixed',
      left: '-9999px',
      top: '-9999px',
      width: '677px',
      height: '800px',
      visibility: 'hidden',
      pointerEvents: 'none',
      border: '0',
      zIndex: '-1',
    })

    let settled = false
    let dispatched = false

    const cleanup = () => {
      window.clearTimeout(timer)
      window.removeEventListener('message', onMessage)
      options.signal?.removeEventListener('abort', onAbort)
      iframe.remove()
    }

    const finishError = (err: Error) => {
      if (settled) return
      settled = true
      cleanup()
      reject(err)
    }

    const finishSuccess = (rawResult: Record<string, unknown>) => {
      if (settled) return
      try {
        const report = parseOfficialComplianceRawResult(rawResult)
        settled = true
        cleanup()
        resolve({ report, rawResult })
      } catch (err) {
        finishError(err instanceof Error ? err : new Error(String(err)))
      }
    }

    const onAbort = () => {
      finishError(new Error('合规检测已取消'))
    }

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return
      const data = event.data
      if (!data || typeof data !== 'object' || data.token !== token) return
      if (data.type === COMPLIANCE_READY_MESSAGE && !dispatched) {
        dispatched = true
        iframe.contentWindow?.postMessage({ type: COMPLIANCE_RUN_MESSAGE, token, html }, '*')
        return
      }
      if (data.type === COMPLIANCE_RESULT_MESSAGE) {
        if (data.ok && data.rawResult && typeof data.rawResult === 'object' && !Array.isArray(data.rawResult)) {
          finishSuccess(data.rawResult as Record<string, unknown>)
        } else {
          finishError(new Error(typeof data.error === 'string' && data.error ? data.error : '浏览器沙箱合规检测失败'))
        }
      }
    }

    const timer = window.setTimeout(() => {
      finishError(new Error(`浏览器沙箱合规检测超时（>${Math.round(timeoutMs / 1000)} 秒）`))
    }, timeoutMs)

    window.addEventListener('message', onMessage)
    options.signal?.addEventListener('abort', onAbort, { once: true })
    iframe.srcdoc = buildComplianceSandboxDocument(bundleSource, token)
    document.body.appendChild(iframe)
  })
}

export interface DelegatedComplianceDeps {
  fetchPendingHtml: (documentId: number, runId: string, requestId: string, signal?: AbortSignal) => Promise<string | null>
  submitResult: (
    documentId: number,
    runId: string,
    requestId: string,
    payload: {
      html_sha256: string
      available: boolean
      detail?: string
      engine_version?: string
      engine_commit?: string
      raw_result?: Record<string, unknown> | null
    },
  ) => Promise<unknown>
  runBrowserCheck?: (html: string, options?: BrowserComplianceCheckOptions) => Promise<BrowserComplianceCheckOutcome>
}

/**
 * Handles one transient ``compliance_check_request`` SSE event without
 * throwing into the caller's stream loop. On version mismatch or sandbox
 * failure, proactively reports ``available: false`` so the backend falls back
 * to static rules immediately instead of waiting for the full timeout.
 */
export async function executeDelegatedComplianceCheck(
  request: ComplianceCheckRequestEvent,
  deps: DelegatedComplianceDeps,
  signal?: AbortSignal,
): Promise<void> {
  const { document_id: documentId, run_id: runId, request_id: requestId, html_sha256: htmlSha256 } = request
  if (!requestId || !runId || !Number.isFinite(documentId) || !htmlSha256) return
  if (signal?.aborted) return

  const versionMismatch =
    (Boolean(request.engine_version) && request.engine_version !== OFFICIAL_COMPLIANCE_ENGINE_VERSION)
    || (Boolean(request.engine_commit) && request.engine_commit !== OFFICIAL_COMPLIANCE_ENGINE_COMMIT)
  if (versionMismatch) {
    await deps.submitResult(documentId, runId, requestId, {
      html_sha256: htmlSha256,
      available: false,
      detail: '浏览器端规则包版本与服务端不一致（请刷新页面）',
      engine_version: OFFICIAL_COMPLIANCE_ENGINE_VERSION,
      engine_commit: OFFICIAL_COMPLIANCE_ENGINE_COMMIT,
    }).catch(() => undefined)
    return
  }

  let html: string | null = null
  try {
    html = await deps.fetchPendingHtml(documentId, runId, requestId, signal)
  } catch (error) {
    if (signal?.aborted) return
    const detail = error instanceof Error ? error.message : '拉取待检测 HTML 失败'
    await deps.submitResult(documentId, runId, requestId, {
      html_sha256: htmlSha256,
      available: false,
      detail,
      engine_version: OFFICIAL_COMPLIANCE_ENGINE_VERSION,
      engine_commit: OFFICIAL_COMPLIANCE_ENGINE_COMMIT,
    }).catch(() => undefined)
    return
  }
  if (html === null || signal?.aborted) return

  const requestedTimeoutMs = typeof request.timeout_ms === 'number' && Number.isFinite(request.timeout_ms)
    ? request.timeout_ms
    : DEFAULT_TIMEOUT_MS
  const sandboxTimeoutMs = Math.max(2_000, Math.min(DEFAULT_TIMEOUT_MS, requestedTimeoutMs - 1_500))
  const runCheck = deps.runBrowserCheck ?? runBrowserComplianceCheck

  try {
    const { rawResult } = await runCheck(html, { timeoutMs: sandboxTimeoutMs, signal })
    if (signal?.aborted) return
    await deps.submitResult(documentId, runId, requestId, {
      html_sha256: htmlSha256,
      available: true,
      engine_version: OFFICIAL_COMPLIANCE_ENGINE_VERSION,
      engine_commit: OFFICIAL_COMPLIANCE_ENGINE_COMMIT,
      raw_result: rawResult,
    }).catch(() => undefined)
  } catch (error) {
    if (signal?.aborted) return
    const detail = error instanceof Error ? error.message : '浏览器沙箱合规检测失败'
    await deps.submitResult(documentId, runId, requestId, {
      html_sha256: htmlSha256,
      available: false,
      detail,
      engine_version: OFFICIAL_COMPLIANCE_ENGINE_VERSION,
      engine_commit: OFFICIAL_COMPLIANCE_ENGINE_COMMIT,
    }).catch(() => undefined)
  }
}

/**
 * Serializes isolated browser compliance checks so concurrent SSE/manual
 * triggers never spin up multiple heavy multi-screen layout sandboxes at once.
 */
export function runBrowserComplianceCheck(
  html: string,
  options: BrowserComplianceCheckOptions = {},
): Promise<BrowserComplianceCheckOutcome> {
  const run = executionQueue.then(
    () => executeInSandbox(html, options),
    () => executeInSandbox(html, options),
  )
  executionQueue = run.then(() => undefined, () => undefined)
  return run
}
