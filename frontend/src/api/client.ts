import { accessTokenSessionId, useAuthStore } from '../store/authStore'

const API_BASE = '/api'
const API_TIMEOUT_MS = 30_000
const WRITE_TIMEOUT_MS = 60_000
const UPLOAD_TIMEOUT_MS = 180_000
export const LONG_REQUEST = { timeoutMs: 900_000 }

function requestSignal(timeoutMs: number, signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

export async function* readEventStream(
  input: string, init: RequestInit, idleTimeoutMs = 45_000,
): AsyncGenerator<string> {
  const controller = new AbortController()
  const signal = init.signal ? AbortSignal.any([init.signal, controller.signal]) : controller.signal
  const onTimeout = () => controller.abort(new DOMException('实时连接等待超时', 'TimeoutError'))
  let timer = globalThis.setTimeout(onTimeout, API_TIMEOUT_MS)
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  try {
    const response = await authenticatedFetch(input, { ...init, signal })
    if (!response.ok) {
      let detail: unknown = response.statusText
      try {
        const data = await response.json()
        detail = data.detail ?? data
      } catch {
        signal.throwIfAborted()
      }
      throw new ApiError(response.status, detail, response.headers)
    }
    if (!response.body) throw new ApiError(response.status, '实时连接未建立')
    reader = response.body.getReader()
    const decoder = new TextDecoder()
    while (true) {
      globalThis.clearTimeout(timer)
      timer = globalThis.setTimeout(onTimeout, idleTimeoutMs)
      const { value, done } = await reader.read()
      globalThis.clearTimeout(timer)
      signal.throwIfAborted()
      if (done) {
        const tail = decoder.decode()
        if (tail) yield tail
        return
      }
      yield decoder.decode(value, { stream: true })
    }
  } finally {
    globalThis.clearTimeout(timer)
    if (reader) {
      await reader.cancel().catch(() => undefined)
      reader.releaseLock()
    }
  }
}

function apiErrorMessage(detail: unknown): string {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map(apiErrorMessage).filter(Boolean).join('\n')
  if (detail && typeof detail === 'object') {
    const fields = detail as Record<string, unknown>
    for (const key of ['message', 'msg', 'detail', 'error', 'reason', 'errors']) {
      if (fields[key] !== undefined && fields[key] !== null) {
        const text = apiErrorMessage(fields[key])
        if (text) return text
      }
    }
    return JSON.stringify(detail)
  }
  return detail == null ? '请求失败' : String(detail)
}

export class ApiError extends Error {
  status: number
  detail: unknown
  headers: Headers

  constructor(status: number, detail: unknown, headers?: HeadersInit) {
    super(apiErrorMessage(detail))
    this.status = status
    this.detail = detail
    this.headers = new Headers(headers)
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  isFormData?: boolean
  signal?: AbortSignal
  timeoutMs?: number
}

type RequestControl = Pick<RequestOptions, 'signal' | 'timeoutMs'>

export interface UploadProgress {
  loaded: number
  total: number
}

export interface UploadOptions {
  onProgress?: (progress: UploadProgress) => void
  signal?: AbortSignal
}

interface EventStreamOptions {
  method?: 'POST'
  idleTimeoutMs?: number
  body?: unknown
  signal?: AbortSignal
  onEvent: (event: string, data: unknown) => void
}

interface TokenResponse {
  access_token: string
  user_id: number
  password_change_required?: boolean
}

interface RequestIdentity {
  userId: number | undefined
  sessionId: string | undefined
}

function requestIdentity(): RequestIdentity {
  const { user, token } = useAuthStore.getState()
  return { userId: user?.id, sessionId: accessTokenSessionId(token) }
}

function sameIdentity(left: RequestIdentity, right: RequestIdentity): boolean {
  return left.userId !== undefined && left.userId === right.userId && left.sessionId === right.sessionId
}

let pendingRefresh: { identity: RequestIdentity; result: Promise<boolean> } | undefined

function requestWithCurrentAccessToken(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = useAuthStore.getState().token
  if (token) headers.set('Authorization', `Bearer ${token}`)
  else headers.delete('Authorization')
  return fetch(input, { ...init, headers })
}

async function refreshAccessToken(identity: RequestIdentity): Promise<boolean> {
  if (!sameIdentity(identity, requestIdentity())) return false
  if (pendingRefresh && sameIdentity(identity, pendingRefresh.identity)) return pendingRefresh.result

  const result = (async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'same-origin',
        ...(identity.sessionId && { headers: { 'X-Auth-Session': identity.sessionId } }),
      })
      if (!response.ok) {
        if ([401, 403].includes(response.status) && sameIdentity(identity, requestIdentity())) {
          useAuthStore.getState().clearAuth()
        }
        return false
      }
      const payload = await response.json() as TokenResponse
      if (!payload.access_token || !sameIdentity(identity, requestIdentity())
        || payload.user_id !== identity.userId || accessTokenSessionId(payload.access_token) !== identity.sessionId) return false

      const { user, setAuth } = useAuthStore.getState()
      if (!user) return false
      setAuth(payload.access_token, {
        ...user,
        password_change_required: payload.password_change_required ?? user.password_change_required ?? false,
      })
      return true
    } catch {
      return false
    }
  })()

  pendingRefresh = { identity, result }
  try {
    return await result
  } finally {
    if (pendingRefresh?.result === result) pendingRefresh = undefined
  }
}

export async function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const tokenUsedForRequest = useAuthStore.getState().token
  const identity = requestIdentity()
  const response = await requestWithCurrentAccessToken(input, init)
  if (response.status !== 401 || !tokenUsedForRequest || !sameIdentity(identity, requestIdentity())) return response

  // A concurrent request may have renewed the session while this request was
  // in flight. Reuse that token without issuing a second refresh request.
  if (useAuthStore.getState().token !== tokenUsedForRequest) {
    return requestWithCurrentAccessToken(input, init)
  }
  if (!await refreshAccessToken(identity) || !sameIdentity(identity, requestIdentity())) return response
  return requestWithCurrentAccessToken(input, init)
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, isFormData, timeoutMs } = options
  const signal = requestSignal(
    timeoutMs ?? (isFormData ? UPLOAD_TIMEOUT_MS : method === 'GET' ? API_TIMEOUT_MS : WRITE_TIMEOUT_MS),
    options.signal,
  )

  const headers: Record<string, string> = {}

  let payload: BodyInit | undefined
  if (body !== undefined) {
    if (isFormData) {
      payload = body as FormData
    } else {
      headers['Content-Type'] = 'application/json'
      payload = JSON.stringify(body)
    }
  }

  const res = await authenticatedFetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: payload,
    signal,
  })

  if (!res.ok) {
    let detail: unknown = res.statusText
    try {
      const data = await res.json()
      detail = data.detail ?? data
    } catch {
      signal.throwIfAborted()
    }
    throw new ApiError(res.status, detail, res.headers)
  }

  if (res.status === 204) {
    return undefined as T
  }
  return (await res.json()) as T
}

function uploadWithCurrentAccessToken(path: string, body: FormData, options: UploadOptions): Promise<Response> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    const signal = options.signal
    const onAbort = () => request.abort()
    const cleanup = () => signal?.removeEventListener('abort', onAbort)
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException('上传已取消', 'AbortError'))
      return
    }
    request.open('POST', `${API_BASE}${path}`)
    request.timeout = UPLOAD_TIMEOUT_MS
    const token = useAuthStore.getState().token
    if (token) request.setRequestHeader('Authorization', `Bearer ${token}`)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) options.onProgress?.({ loaded: event.loaded, total: event.total })
    }
    request.upload.onload = () => options.onProgress?.({ loaded: 1, total: 1 })
    request.onload = () => {
      cleanup()
      if (!request.status) {
        reject(new ApiError(0, '上传连接中断，请重试'))
        return
      }
      resolve(new Response(request.status === 204 ? null : request.responseText, {
        status: request.status,
        statusText: request.statusText,
      }))
    }
    request.ontimeout = () => { cleanup(); reject(new ApiError(0, '上传超时，请重试')) }
    request.onerror = () => { cleanup(); reject(new ApiError(0, '上传连接中断，请重试')) }
    request.onabort = () => { cleanup(); reject(signal?.reason ?? new DOMException('上传已取消', 'AbortError')) }
    signal?.addEventListener('abort', onAbort, { once: true })
    try {
      request.send(body)
    } catch (error) {
      cleanup()
      reject(error)
    }
  })
}

export async function apiUpload<T>(path: string, body: FormData, options: UploadOptions = {}): Promise<T> {
  if (!options.onProgress) return apiRequest<T>(path, { method: 'POST', body, isFormData: true, signal: options.signal })
  const tokenUsedForRequest = useAuthStore.getState().token
  const identity = requestIdentity()
  let response = await uploadWithCurrentAccessToken(path, body, options)
  if (response.status === 401 && tokenUsedForRequest && sameIdentity(identity, requestIdentity())) {
    const refreshed = useAuthStore.getState().token !== tokenUsedForRequest || await refreshAccessToken(identity)
    if (refreshed && sameIdentity(identity, requestIdentity())) {
      options.onProgress({ loaded: 0, total: 0 })
      response = await uploadWithCurrentAccessToken(path, body, options)
    }
  }
  if (!response.ok) {
    let detail: unknown = response.statusText
    try {
      const data = await response.json()
      detail = data.detail ?? data
    } catch {
      // Reverse proxies may return a non-JSON upload error.
    }
    throw new ApiError(response.status, detail, response.headers)
  }
  return response.status === 204 ? undefined as T : await response.json() as T
}

export async function apiBlob(path: string, options: RequestControl = {}): Promise<Blob> {
  const res = await authenticatedFetch(`${API_BASE}${path}`, {
    method: 'GET',
    signal: requestSignal(options.timeoutMs ?? API_TIMEOUT_MS, options.signal),
  })

  if (!res.ok) {
    let detail: unknown = res.statusText
    try {
      const data = await res.json()
      detail = data.detail ?? data
    } catch {
      // Image proxy failures may return an empty or non-JSON body.
    }
    throw new ApiError(res.status, detail, res.headers)
  }
  return res.blob()
}

export async function apiEventStream(path: string, options: EventStreamOptions): Promise<void> {
  const { method = 'POST', body, signal, onEvent } = options
  const headers: Record<string, string> = { Accept: 'text/event-stream' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const chunks = readEventStream(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  }, options.idleTimeoutMs ?? 900_000)
  let buffer = ''
  const consumeEvent = (rawEvent: string) => {
    const lines = rawEvent.split('\n')
    let event = 'message'
    const dataLines: string[] = []
    for (const line of lines) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart())
    }
    if (dataLines.length === 0) return
    try {
      onEvent(event, JSON.parse(dataLines.join('\n')))
    } catch {
      throw new ApiError(200, '推送进度数据格式无效')
    }
  }

  for await (const chunk of chunks) {
    buffer = (buffer + chunk).replace(/\r\n/g, '\n')
    let separator = buffer.indexOf('\n\n')
    while (separator >= 0) {
      consumeEvent(buffer.slice(0, separator))
      buffer = buffer.slice(separator + 2)
      separator = buffer.indexOf('\n\n')
    }
  }
  if (buffer.trim()) consumeEvent(buffer)
}

export const api = {
  get: <T>(path: string, options?: RequestControl) => apiRequest<T>(path, options),
  blob: apiBlob,
  post: <T>(path: string, body?: unknown, options?: RequestControl) => apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: RequestControl) => apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestControl) => apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: RequestControl) => apiRequest<T>(path, { ...options, method: 'DELETE' }),
  upload: apiUpload,
}
