import { ApiError } from '../api/client'

export type ErrorContextKind =
  | 'chat'
  | 'image'
  | 'template'
  | 'theme'
  | 'compaction'
  | 'import'
  | 'layout'
  | 'wechat'
  | 'storage'
  | 'model_test'
  | 'general'

export type UserErrorCategory =
  | 'upstream_rate_limit'
  | 'upstream_quota'
  | 'upstream_auth'
  | 'upstream_model_not_found'
  | 'upstream_unavailable'
  | 'upstream_timeout'
  | 'upstream_connection'
  | 'upstream_context_limit'
  | 'upstream_safety'
  | 'upstream_unsupported'
  | 'upstream_empty'
  | 'upstream_bad_request'
  | 'network'
  | 'auth_session'
  | 'permission'
  | 'conflict'
  | 'wechat'
  | 'storage'
  | 'import'
  | 'service'
  | 'validation'
  | 'generic'

export interface FormattedUserError {
  title: string
  summary: string
  category: UserErrorCategory
  isUpstream: boolean
  suggestSwitchModel: boolean
  statusCode: number | null
  rawDetail: string | null
}

export interface FormatUserErrorOptions {
  context?: ErrorContextKind
  fallbackTitle?: string
  fallbackSummary?: string
  statusCode?: number | null
}

const AI_CONTEXTS = new Set<ErrorContextKind>([
  'chat',
  'image',
  'template',
  'theme',
  'compaction',
  'model_test',
])

const MAX_RAW_DETAIL_LENGTH = 4000
const SHORT_FRIENDLY_THRESHOLD = 140

const WECHAT_ERROR_HINTS: Record<string, string> = {
  '40001': '公众号 AppSecret 无效或 AccessToken 已失效，请联系管理员核对公众号密钥配置。',
  '40007': '公众号素材 media_id 无效或已过期，请重新上传封面/图片后再同步。',
  '40013': '公众号 AppID 无效，请联系管理员检查公众号配置。',
  '40125': '公众号 AppSecret 不正确，请联系管理员更新配置。',
  '40164': '当前服务器 IP 未加入公众号 IP 白名单，请联系管理员在微信公众平台添加后重试。',
  '41001': '缺少公众号授权凭证（access_token），请稍后重试或联系管理员检查配置。',
  '45009': '公众号今日接口调用次数已达上限，请明天再试或在微信公众平台查看配额。',
  '45011': '公众号接口调用过于频繁，请稍等片刻后重试。',
  '45028': '公众号草稿或群发额度已用尽，请稍后再试。',
  '45064': '正文或标题包含微信公众号不支持的内容格式，请调整后重试。',
  '45166': '正文内容不符合微信公众号接口限制（可能含无效标签或外链图片），请先执行合规检测并处理外链图片。',
  '48001': '当前公众号未开通或未授权该接口（通常需已认证公众号），请联系管理员确认账号权限。',
  '48004': '当前公众号接口权限被封禁或受限，请前往微信公众平台核查。',
  '61004': '当前服务器 IP 未加入微信接口白名单，请联系管理员配置后重试。',
}

function flattenUnknownDetail(value: unknown, depth = 0): string {
  if (value == null) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (depth >= 4) return ''
  if (Array.isArray(value)) {
    return value.map((item) => flattenUnknownDetail(item, depth + 1)).filter(Boolean).join('\n')
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    for (const key of ['message', 'msg', 'detail', 'error', 'reason', 'errors']) {
      if (record[key] !== undefined && record[key] !== null) {
        const nested = flattenUnknownDetail(record[key], depth + 1)
        if (nested) return nested
      }
    }
    try {
      return JSON.stringify(record)
    } catch {
      return String(value)
    }
  }
  return String(value)
}

export function extractRawErrorText(error: unknown, fallback = ''): string {
  if (error instanceof ApiError) {
    const text = flattenUnknownDetail(error.detail) || error.message.trim()
    return text || fallback
  }
  if (error instanceof Error) {
    return error.message.trim() || fallback
  }
  if (typeof error === 'string') {
    return error.trim() || fallback
  }
  return flattenUnknownDetail(error) || fallback
}

function extractStatusCode(error: unknown, raw: string, explicitStatus?: number | null): number | null {
  if (typeof explicitStatus === 'number' && Number.isFinite(explicitStatus) && explicitStatus > 0) {
    return explicitStatus
  }
  const patterns = [
    /Error code:\s*(\d{3})\b/i,
    /\bHTTP\s*(?:status\s*)?(\d{3})\b/i,
    /\bstatus(?:_code)?["'\s:=]+(\d{3})\b/i,
    /\bupstream_(\d{3})\b/i,
    /\b([45]\d{2})\s+(?:Bad Request|Unauthorized|Payment Required|Forbidden|Not Found|Request Timeout|Conflict|Payload Too Large|Unprocessable|Too Many Requests|Internal Server Error|Bad Gateway|Service Unavailable|Gateway Time-?out|Overloaded|Web Server Is Down|Origin)/i,
    /<title>\s*(\d{3})\b/i,
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(raw)
    if (match) {
      const code = Number(match[1])
      if (code >= 400 && code <= 599) return code
    }
  }
  if (error instanceof ApiError && error.status >= 400 && error.status <= 599) {
    return error.status
  }
  return null
}

function stripLeadingErrorPrefixes(raw: string): string {
  let current = raw.trim()
  for (let i = 0; i < 3; i += 1) {
    const next = current
      .replace(/^(?:Agent\s*执行失败|执行失败|对话请求失败|模型请求失败|请求失败)\s*[:：]\s*/i, '')
      .trim()
    if (next === current) break
    current = next
  }
  return current
}

function cleanRawDetail(raw: string): string {
  const normalized = raw.replace(/\r\n?/g, '\n').trim()
  if (!normalized) return ''
  // Avoid dumping giant Cloudflare/Nginx HTML error pages verbatim while preserving useful diagnostic text.
  if (/<(?:!doctype\s+html|html|head|body)\b/i.test(normalized)) {
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(normalized)
    const stripped = normalized
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    const parts: string[] = []
    if (titleMatch?.[1]?.trim()) {
      parts.push(`页面标题：${titleMatch[1].trim()}`)
    }
    if (stripped) {
      parts.push(stripped.slice(0, 1200))
    }
    const prefixEnd = normalized.search(/<(?:!doctype\s+html|html)\b/i)
    const prefix = prefixEnd > 0 ? normalized.slice(0, prefixEnd).trim() : ''
    const combined = [prefix, ...parts].filter(Boolean).join('\n')
    return combined.length > MAX_RAW_DETAIL_LENGTH
      ? `${combined.slice(0, MAX_RAW_DETAIL_LENGTH)}…（已截断）`
      : combined
  }
  return normalized.length > MAX_RAW_DETAIL_LENGTH
    ? `${normalized.slice(0, MAX_RAW_DETAIL_LENGTH)}…（已截断）`
    : normalized
}

function looksTechnical(text: string): boolean {
  if (!text) return false
  if (/Error code:|status_code|Traceback|Exception|Error:|HTTP\s*[45]\d{2}|upstream_\d{3}|\berrcode\b/i.test(text)) {
    return true
  }
  if (/<(?:!doctype|html|body|div|title)\b/i.test(text)) return true
  if (/[{[][\s\S]*["'](?:error|message|code|type|detail)["']\s*:/i.test(text)) return true
  if (/\b(?:APIConnectionError|APITimeoutError|APIStatusError|BadRequestError|RateLimitError|AuthenticationError|PermissionDeniedError|InternalServerError|RemoteProtocolError|ReadTimeout|ConnectTimeout|SQLAlchemy|OperationalError|ValidationError|TypeError|RuntimeError|ValueError)\b/.test(text)) {
    return true
  }
  const chineseChars = (text.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latinWords = (text.match(/[A-Za-z]{3,}/g) ?? []).length
  if (chineseChars === 0 && latinWords >= 2) return true
  if (latinWords >= 6 && latinWords > chineseChars) return true
  return false
}

function hasExplicitUpstreamMarker(text: string): boolean {
  return (
    /Error code:\s*\d{3}/i.test(text)
    || /\b(?:openai|anthropic|claude|gemini|deepseek|qwen|doubao|volcengine|moonshot|zhipu|dashscope|openrouter|litellm|bedrock|vertex|azure)\b/i.test(text)
    || /\b(?:rate_limit_error|overloaded_error|authentication_error|invalid_request_error|api_error|permission_error|billing_hard_limit|insufficient_quota|model_not_found|context_length_exceeded|content_policy_violation|data_inspection_failed)\b/i.test(text)
    || /\b(?:APIConnectionError|APITimeoutError|APIStatusError|BadRequestError|RateLimitError|AuthenticationError|PermissionDeniedError|InternalServerError|RemoteProtocolError|Provider rejected)\b/i.test(text)
    || /上游(?:模型|服务|接口|网关)|模型供应商|模型服务|API\s*Key|api[_ ]key|x-api-key|upstream_\d{3}/i.test(text)
  )
}

function isLocalBusinessMessage(text: string): boolean {
  return (
    /主题严格校验未通过|HTML\s*结构检查|组件缺少|运行期间文档已被手动或外部修改|当前推文正在由\s*AI\s*编辑|已被其他操作|已停止本轮操作|服务已重启，未完成的\s*Agent\s*已停止|Agent\s*工作进程心跳已超时|服务重启中断了图片生成|本轮使用的模型已被删除|请先恢复该对话|请先保存正文|单张图片不能超过|每次可上传|不支持的文件|文件大小|请选择.*模型|没有获取到可添加的模型|并发上限|每分钟最多|终态保存暂时不可用|运行所有权已失效|无法暂停本轮排版|请先配置/i.test(text)
  )
}

function hasReadableRawDetail(raw: string, summary: string): string | null {
  const cleaned = cleanRawDetail(raw)
  if (!cleaned) return null
  if (cleaned === summary.trim()) return null
  const stripped = stripLeadingErrorPrefixes(cleaned)
  if (stripped === summary.trim()) return null
  return cleaned
}

function upstreamResult(
  category: UserErrorCategory,
  title: string,
  summary: string,
  raw: string,
  statusCode: number | null,
  suggestSwitchModel = true,
): FormattedUserError {
  return {
    title,
    summary,
    category,
    isUpstream: true,
    suggestSwitchModel,
    statusCode,
    rawDetail: hasReadableRawDetail(raw, summary),
  }
}

function defaultTitleForContext(context: ErrorContextKind, fallbackTitle?: string): string {
  if (fallbackTitle?.trim()) return fallbackTitle.trim()
  switch (context) {
    case 'chat':
      return '对话请求未完成'
    case 'image':
      return '图片生成失败'
    case 'template':
      return '组件生成失败'
    case 'theme':
      return '主题生成失败'
    case 'compaction':
      return '上下文压缩失败'
    case 'import':
      return '导入失败'
    case 'layout':
      return '参考排版提取失败'
    case 'wechat':
      return '公众号同步失败'
    case 'storage':
      return '文件存储操作失败'
    case 'model_test':
      return '模型连接测试失败'
    default:
      return '操作未完成'
  }
}

export function formatUserError(error: unknown, options: FormatUserErrorOptions = {}): FormattedUserError {
  const context = options.context ?? 'general'
  const fallbackTitle = defaultTitleForContext(context, options.fallbackTitle)
  const fallbackSummary = options.fallbackSummary?.trim() || '操作未能完成，请稍后重试。'
  const raw = extractRawErrorText(error, '')
  const core = stripLeadingErrorPrefixes(raw)
  const statusCode = extractStatusCode(error, raw, options.statusCode)
  const isAiContext = AI_CONTEXTS.has(context)
  const explicitUpstream = hasExplicitUpstreamMarker(core)
  const localBusiness = isLocalBusinessMessage(core)

  if (!core) {
    return {
      title: fallbackTitle,
      summary: fallbackSummary,
      category: 'generic',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: null,
    }
  }

  // 1. Browser / client-side transport failure (user <-> this app server)
  if (
    (error instanceof ApiError && error.status === 0)
    || /^(?:TypeError:\s*)?(?:Failed to fetch|Load failed|NetworkError when attempting to fetch resource|The Internet connection appears to be offline|cancelled|请求被中止)\.?$/i.test(core)
    || /\bERR_NETWORK\b|\bnet::ERR_|上传连接中断|状态检查暂时未连通|推送进度连接未建立|实时输出多次无法恢复/i.test(core)
  ) {
    const summary = '与服务器的网络连接不稳定或已中断，请检查网络后稍后重试。'
    return {
      title: '网络连接异常',
      summary,
      category: 'network',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: hasReadableRawDetail(raw, summary),
    }
  }

  // 2. Document conflict / concurrent AI editing lock
  if (
    statusCode === 409
    || /运行期间文档已被手动或外部修改|当前推文正在由\s*AI\s*编辑|部分修改未自动保存，原因是文档冲突|文档已被其他修改更新|文档冲突/i.test(core)
  ) {
    const summary = !looksTechnical(core) && core.length <= SHORT_FRIENDLY_THRESHOLD
      ? core
      : '文档状态已发生变化或正在由其他任务编辑，请刷新页面确认最新内容后重试。'
    return {
      title: '内容状态冲突',
      summary,
      category: 'conflict',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: hasReadableRawDetail(raw, summary),
    }
  }

  // 3. Local app service restart / explicit cancellation / deleted model / theme strict validation
  if (localBusiness && !explicitUpstream) {
    if (/主题严格校验未通过/.test(core)) {
      const summary = '生成的主题 HTML 未通过公众号严格规范校验，未自动覆盖正文。请调整要求后重新生成，或展开查看具体违规项。'
      return {
        title: '主题未通过规范检查',
        summary,
        category: 'validation',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: hasReadableRawDetail(raw, summary),
      }
    }
    if (/Agent\s*工作进程心跳已超时/.test(core)) {
      const summary = core.length <= SHORT_FRIENDLY_THRESHOLD
        ? core
        : '后台执行进程心跳超时，未完成的操作已自动停止，请重新执行本轮操作。'
      return {
        title: '任务心跳超时已中断',
        summary,
        category: 'service',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: hasReadableRawDetail(raw, summary),
      }
    }
    if (/服务已重启|服务重启中断/.test(core)) {
      const summary = core.length <= SHORT_FRIENDLY_THRESHOLD
        ? core
        : '后台服务在任务执行期间发生重启，已自动停止当前任务，请重新发起。'
      return {
        title: '任务因服务重启中断',
        summary,
        category: 'service',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: hasReadableRawDetail(raw, summary),
      }
    }
    if (core.length <= SHORT_FRIENDLY_THRESHOLD && !looksTechnical(core)) {
      return {
        title: fallbackTitle,
        summary: core,
        category: 'validation',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: null,
      }
    }
  }

  // 4. WeChat Official Account API errors
  if (context === 'wechat' || /\berrcode["'\s:=]+\d{4,6}\b|微信公众号接口|草稿箱/i.test(core)) {
    const codeMatch = /\berrcode["'\s:=]+(\d{4,6})\b/i.exec(core) ?? /错误码\s*[:：]?\s*(\d{4,6})/.exec(core)
    const wechatCode = codeMatch?.[1]
    const knownHint = wechatCode ? WECHAT_ERROR_HINTS[wechatCode] : undefined
    if (knownHint) {
      return {
        title: `微信接口返回错误（${wechatCode}）`,
        summary: knownHint,
        category: 'wechat',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: hasReadableRawDetail(raw, knownHint),
      }
    }
    if (context === 'wechat' && (looksTechnical(core) || core.length > SHORT_FRIENDLY_THRESHOLD)) {
      const summary = '微信公众号接口返回异常，请检查公众号配置、素材图片与正文格式后重试。'
      return {
        title: fallbackTitle,
        summary,
        category: 'wechat',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: hasReadableRawDetail(raw, summary),
      }
    }
  }

  // 5. Upstream AI model / provider errors (explicit marker OR AI task context)
  const treatAsUpstream = explicitUpstream || (isAiContext && !localBusiness)
  if (treatAsUpstream) {
    // 5a. Quota / balance exhausted (check BEFORE rate limit because some gateways return 429 with insufficient_quota)
    if (/insufficient_quota|insufficient[_ ](?:balance|credit|funds)|billing_hard_limit|credit balance.*(?:low|too low)|exceeded.*(?:monthly|daily|spending|current).*?(?:limit|quota)|quota.*(?:exhausted|depleted|exceeded)|(?:daily|monthly).*quota.*exceed|payment required|余额不足|欠费|额度已用尽|配额不足|套餐已用完/i.test(core) || statusCode === 402) {
      return upstreamResult(
        'upstream_quota',
        '模型额度或余额不足',
        '当前模型供应商账户余额或调用额度不足，请更换其他模型或模型供应商，或联系管理员充值后再试。',
        raw,
        statusCode,
      )
    }

    // 5b. Context / token length exceeded
    if (/context(?:[_ -]?length)?[_ ]?exceeded|maximum context length|prompt is too long|input.*too (?:long|large)|too many tokens|token limit|exceeds the maximum.*tokens|上下文(?:长度|窗口)?(?:不足|超出|超限)/i.test(core) || (statusCode === 413 && isAiContext)) {
      return upstreamResult(
        'upstream_context_limit',
        '输入内容超出模型上下文上限',
        '当前文章、附件与历史对话总长度超过了所选模型的处理上限。请先压缩上下文、精简附件，或更换支持更大上下文的模型。',
        raw,
        statusCode,
      )
    }

    // 5c. Rate limit / concurrency / overloaded
    if (
      statusCode === 429
      || statusCode === 529
      || /rate.?limit|too many requests|overloaded|concurren(?:cy|t).*?(?:limit|exceed|busy|requests)|account.*busy|service(?:[_ ]is)? too busy|requests per minute|tokens per minute|\brpm\b|\btpm\b|服务繁忙|并发已满|触发限流|服务限流|请求过于频繁/i.test(core)
    ) {
      return upstreamResult(
        'upstream_rate_limit',
        '上游模型服务繁忙',
        '当前模型或供应商请求过多、并发已满，请稍后重试，或更换其他模型 / 模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5d. Upstream API key / auth error (in AI context distinguish from app login 401)
    const isAppSession401 =
      error instanceof ApiError
      && error.status === 401
      && !/api[_ ]?key|x-api-key|upstream|provider|供应商|模型/i.test(core)
      && (/未登录|登录已过期|凭证无效|Not authenticated|Could not validate credentials|token/i.test(core) || core === 'Unauthorized')
    if (
      !isAppSession401
      && (
        /invalid[_ ]api[_ ]key|incorrect api key|authentication_error|invalid x-api-key|api key.*(?:invalid|expired|missing|disabled)|permission_error|access denied.*model|unauthorized.*(?:provider|model|key)|密钥无效|API\s*Key|鉴权失败|认证失败/i.test(core)
        || (explicitUpstream && (statusCode === 401 || statusCode === 403))
        || (context === 'model_test' && (statusCode === 401 || statusCode === 403))
      )
    ) {
      return upstreamResult(
        'upstream_auth',
        '模型供应商鉴权失败',
        '当前模型供应商的 API Key 无效、已过期或无调用权限。请更换其他模型 / 模型供应商，或联系管理员检查供应商密钥配置。',
        raw,
        statusCode,
      )
    }

    // 5e. Model not found / disabled on upstream
    if (
      /model_not_found|model .*does not exist|no such model|unknown model|could not find model|invalid model|model is not supported|模型不存在|未开通该模型|无权访问该模型|模型已下线|not found for api version/i.test(core)
      || (statusCode === 404 && (explicitUpstream || context === 'model_test'))
    ) {
      return upstreamResult(
        'upstream_model_not_found',
        '模型不可用或不存在',
        '当前供应商未找到或未开通所选模型，请更换其他可用模型或模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5f. Content safety / moderation rejection
    if (/content_filter|content_policy_violation|safety(?:_system|_check)?|moderation|policy violation|data_inspection_failed|prohibited_content|blocked by safety|unsafe content|inappropriate content|敏感内容|内容审核|安全策略|违规内容/i.test(core)) {
      return upstreamResult(
        'upstream_safety',
        '内容未通过模型安全审核',
        '上游模型供应商的安全策略拦截了本次内容。请调整提示词、正文或参考图片后重试，或尝试更换其他模型 / 模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5g. Unsupported capability / parameter (thinking, tools, vision, json schema, etc.)
    if (
      /unsupported[_ ]parameter|not support(?:ed)?.*(?:thinking|reasoning|vision|image|tool|function|stream|cache|schema|format)|(?:thinking|reasoning_effort|tool_choice|tools|response_format|json_schema|image_url|multimodal).*(?:not supported|unsupported|invalid|unknown)|不支持(?:深度思考|思考模式|工具调用|图片|多模态|该参数|该功能)/i.test(core)
    ) {
      return upstreamResult(
        'upstream_unsupported',
        '当前模型不支持该功能或参数',
        '所选模型或供应商网关不兼容当前请求参数（如深度思考、工具调用或图片输入）。请关闭相关选项后重试，或更换其他模型 / 模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5h. Timeout
    if (
      statusCode === 408
      || statusCode === 504
      || statusCode === 524
      || /timeout|timed out|APITimeoutError|ReadTimeout|ConnectTimeout|PoolTimeout|stream_first_progress_timeout|stream_progress_idle_timeout|未产生新输出|等待(?:模型|响应).*超时|响应超时|请求超时/i.test(core)
    ) {
      return upstreamResult(
        'upstream_timeout',
        '模型响应超时',
        '等待上游模型返回结果超时，可能是供应商负载较高或本次内容较长。请稍后重试，或更换响应更快的模型 / 模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5i. Upstream server 5xx / gateway error / Cloudflare HTML
    if (
      (statusCode !== null && statusCode >= 500 && statusCode <= 599)
      || /bad gateway|service unavailable|internal server error|internal_error|api_error|server_error|temporarily unavailable|upstream.*(?:error|fail|unavailable|timeout)|上游(?:错误|服务|接口).*?(?:异常|不可用|失败)|网关错误|<(?:!doctype\s+html|html)\b/i.test(core)
    ) {
      const codeSuffix = statusCode ? `（HTTP ${statusCode}）` : ''
      return upstreamResult(
        'upstream_unavailable',
        `上游模型服务异常${codeSuffix}`,
        '模型供应商服务暂时不可用或返回错误，通常由上游服务波动引起。请稍后重试，或更换其他模型 / 模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5j. Upstream connection dropped / SSL / DNS
    if (/APIConnectionError|RemoteProtocolError|ConnectError|ReadError|WriteError|connection (?:error|reset|aborted|refused|closed)|peer closed|incomplete (?:chunked|message)|end of stream|broken pipe|econnreset|econnrefused|eai_again|ssl|tls|handshake|certificate|连接中断|连接重置|网络中断|无法连接/i.test(core)) {
      return upstreamResult(
        'upstream_connection',
        '与模型供应商连接中断',
        '请求上游模型服务时连接意外断开，请稍后重试；若反复出现，建议更换其他模型或模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5k. Empty or unparseable model output
    if (/stream_empty_response|empty response|未返回有效输出|模型未返回|返回结果为空|未输出有效|JSON 解析失败|格式不完整/i.test(core)) {
      return upstreamResult(
        'upstream_empty',
        '模型未返回有效结果',
        '上游模型本次未输出有效或可解析的内容，请重试；若多次出现，建议更换其他模型或模型供应商。',
        raw,
        statusCode,
      )
    }

    // 5l. Other 400 / bad request / technical error in AI context
    if (
      statusCode === 400
      || /BadRequestError|invalid_request_error|Provider rejected|上游错误/i.test(core)
      || explicitUpstream
      || looksTechnical(core)
    ) {
      const codeSuffix = statusCode ? `（HTTP ${statusCode}）` : ''
      return upstreamResult(
        'upstream_bad_request',
        `上游模型请求失败${codeSuffix}`,
        '当前模型供应商拒绝了本次请求或返回异常。请稍后重试，或更换其他模型 / 模型供应商。',
        raw,
        statusCode,
      )
    }
  }

  // 6. Non-upstream auth / permission
  if (statusCode === 401 || /未登录|登录已过期|Not authenticated|Could not validate credentials/i.test(core)) {
    const summary = '登录状态已失效，请重新登录后再试。'
    return {
      title: '需要重新登录',
      summary,
      category: 'auth_session',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: hasReadableRawDetail(raw, summary),
    }
  }

  if (statusCode === 403 || /权限不足|无权(?:操作|访问|查看)|forbidden/i.test(core)) {
    const summary = !looksTechnical(core) && core.length <= SHORT_FRIENDLY_THRESHOLD
      ? core
      : '当前账号没有执行该操作的权限，如需访问请联系管理员。'
    return {
      title: '没有操作权限',
      summary,
      category: 'permission',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: hasReadableRawDetail(raw, summary),
    }
  }

  // 7. Storage / OSS errors
  if (context === 'storage' || /对象存储|阿里云\s*OSS|腾讯云\s*COS|华为云\s*OBS|火山引擎\s*TOS|七牛云|NoSuchBucket|NoSuchKey|InvalidAccessKeyId|SignatureDoesNotMatch/i.test(core)) {
    const summary = !looksTechnical(core) && core.length <= SHORT_FRIENDLY_THRESHOLD
      ? core
      : '文件或图片存储服务返回异常，请稍后重试；若持续失败请联系管理员检查对象存储配置。'
    return {
      title: '文件存储异常',
      summary,
      category: 'storage',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: hasReadableRawDetail(raw, summary),
    }
  }

  // 8. Import / layout capture errors
  if (context === 'import' || context === 'layout') {
    if (/timeout|timed out|超时/i.test(core)) {
      const summary = '读取目标文件或网页超时，请检查链接可访问性或稍后重试。'
      return {
        title: context === 'layout' ? '提取参考排版超时' : '导入超时',
        summary,
        category: 'import',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: hasReadableRawDetail(raw, summary),
      }
    }
    if (looksTechnical(core) || core.length > SHORT_FRIENDLY_THRESHOLD) {
      const summary = context === 'layout'
        ? '提取参考排版时遇到异常，请确认链接可正常打开或改用「粘贴内容」模式后重试。'
        : '解析或导入内容失败，请检查文件格式/链接是否有效后重试。'
      return {
        title: fallbackTitle,
        summary,
        category: 'import',
        isUpstream: false,
        suggestSwitchModel: false,
        statusCode,
        rawDetail: hasReadableRawDetail(raw, summary),
      }
    }
  }

  // 9. Backend 5xx / DB / unexpected internal error
  if (
    (statusCode !== null && statusCode >= 500 && statusCode <= 599)
    || /SQLAlchemy|OperationalError|IntegrityError|pymysql|sqlite3|Traceback|Internal Server Error/i.test(core)
  ) {
    const summary = '系统处理请求时暂时遇到异常，请稍后重试；若反复出现，可展开具体错误反馈给管理员。'
    return {
      title: '服务暂时不可用',
      summary,
      category: 'service',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: hasReadableRawDetail(raw, summary),
    }
  }

  // 10. Short, clear Chinese business message: display directly without noisy toggle
  if (!looksTechnical(core) && core.length <= SHORT_FRIENDLY_THRESHOLD && !core.includes('\n')) {
    return {
      title: fallbackTitle,
      summary: core,
      category: statusCode && statusCode >= 400 && statusCode < 500 ? 'validation' : 'generic',
      isUpstream: false,
      suggestSwitchModel: false,
      statusCode,
      rawDetail: null,
    }
  }

  // 11. Long Chinese message or technical non-AI message: show concise friendly text + expandable raw detail
  const summary = looksTechnical(core)
    ? (options.fallbackSummary?.trim() || '操作处理失败，请稍后重试；如需排查可展开查看具体错误。')
    : `${core.split('\n')[0].slice(0, SHORT_FRIENDLY_THRESHOLD).trimEnd()}…`

  return {
    title: fallbackTitle,
    summary,
    category: statusCode && statusCode >= 400 && statusCode < 500 ? 'validation' : 'generic',
    isUpstream: false,
    suggestSwitchModel: false,
    statusCode,
    rawDetail: hasReadableRawDetail(raw, summary),
  }
}

export function friendlyErrorSummary(
  error: unknown,
  fallback = '操作失败，请稍后重试',
  context: ErrorContextKind = 'general',
): string {
  const formatted = formatUserError(error, { context, fallbackSummary: fallback })
  return formatted.summary
}

export interface SplitAssistantFailureResult {
  bodyContent: string
  failureMessage: string | null
}

/**
 * Splits terminal failure text appended to persisted assistant messages
 * (e.g. ``执行失败：...`` or standalone ``Agent 执行失败: ...``) so history
 * turns render the same friendly collapsible error notice as live errors.
 */
export function splitAssistantFailureContent(content: string): SplitAssistantFailureResult {
  const trimmed = content.trim()
  if (!trimmed) return { bodyContent: '', failureMessage: null }

  const markerMatch = /(?:^|\n\n)执行失败：\s*([\s\S]+)$/.exec(trimmed)
  if (markerMatch) {
    const failureMessage = markerMatch[1].trim()
    let bodyContent = trimmed.slice(0, markerMatch.index).trim()
    // Older/current chat runs prepend the same raw message or generic capacity hint right before "执行失败：...".
    const strippedFailure = stripLeadingErrorPrefixes(failureMessage)
    const strippedBody = stripLeadingErrorPrefixes(bodyContent)
    if (
      bodyContent === failureMessage
      || (strippedBody && strippedBody === strippedFailure)
      || /^当前模型服务繁忙或并发已满。请稍后重试，或更换其他可用模型后重新发送本轮请求。$/.test(bodyContent)
    ) {
      bodyContent = ''
    } else {
      bodyContent = bodyContent
        .replace(
          /(?:^|\n\n)当前模型服务繁忙或并发已满。请稍后重试，或更换其他可用模型后重新发送本轮请求。$/,
          '',
        )
        .trim()
      if (strippedFailure && bodyContent.endsWith(failureMessage)) {
        bodyContent = bodyContent.slice(0, bodyContent.length - failureMessage.length).trim()
      } else if (strippedFailure && bodyContent.endsWith(`Agent 执行失败: ${strippedFailure}`)) {
        bodyContent = bodyContent.slice(0, bodyContent.length - (`Agent 执行失败: ${strippedFailure}`).length).trim()
      }
    }
    return { bodyContent, failureMessage: failureMessage || null }
  }

  if (/^Agent\s*执行失败\s*[:：]\s*/i.test(trimmed)) {
    return { bodyContent: '', failureMessage: trimmed }
  }

  const recoveryMatch = /(?:^|\n\n)((?:Agent\s*工作进程心跳已超时|服务已重启，未完成的\s*Agent\s*已停止)[\s\S]+)$/.exec(trimmed)
  if (recoveryMatch) {
    const failureMessage = recoveryMatch[1].trim()
    const bodyContent = trimmed.slice(0, recoveryMatch.index).trim()
    return { bodyContent, failureMessage: failureMessage || null }
  }

  return { bodyContent: trimmed, failureMessage: null }
}
