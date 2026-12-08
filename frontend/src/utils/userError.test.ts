import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { formatUserError, friendlyErrorSummary, splitAssistantFailureContent } from './userError'

describe('formatUserError', () => {
  it('recognises upstream rate-limit and capacity errors and suggests switching model or provider', () => {
    const result = formatUserError(
      "Agent 执行失败: Error code: 429 - {'error': {'message': 'Rate limit exceeded for rpm', 'type': 'rate_limit_error'}}",
      { context: 'chat' },
    )
    expect(result.category).toBe('upstream_rate_limit')
    expect(result.isUpstream).toBe(true)
    expect(result.suggestSwitchModel).toBe(true)
    expect(result.statusCode).toBe(429)
    expect(result.title).toContain('繁忙')
    expect(result.summary).toContain('更换其他模型 / 模型供应商')
    expect(result.rawDetail).toContain('Rate limit exceeded')
  })

  it('prioritises quota exhaustion even when upstream gateway returns HTTP 429', () => {
    const result = formatUserError(
      'Error code: 429 - {"error":{"code":"insufficient_quota","message":"You exceeded your current quota"}}',
      { context: 'chat' },
    )
    expect(result.category).toBe('upstream_quota')
    expect(result.isUpstream).toBe(true)
    expect(result.suggestSwitchModel).toBe(true)
    expect(result.summary).toContain('余额或调用额度不足')
    expect(result.summary).toContain('更换其他模型或模型供应商')
  })

  it('distinguishes upstream API key auth error from local login session expiration', () => {
    const upstream = formatUserError(
      'Error code: 401 - {"error":{"type":"authentication_error","message":"invalid x-api-key"}}',
      { context: 'chat' },
    )
    expect(upstream.category).toBe('upstream_auth')
    expect(upstream.isUpstream).toBe(true)
    expect(upstream.suggestSwitchModel).toBe(true)

    const sessionExpired = formatUserError(new ApiError(401, '登录已过期，请重新登录'), { context: 'chat' })
    expect(sessionExpired.category).toBe('auth_session')
    expect(sessionExpired.isUpstream).toBe(false)
    expect(sessionExpired.suggestSwitchModel).toBe(false)
  })

  it('classifies upstream 5xx HTML gateway pages cleanly without dumping raw markup tags', () => {
    const htmlErr = 'Error code: 502 - <!DOCTYPE html><html><head><title>502 Bad Gateway</title><style>body{color:red}</style></head><body>Cloudflare origin error</body></html>'
    const result = formatUserError(htmlErr, { context: 'image' })
    expect(result.category).toBe('upstream_unavailable')
    expect(result.statusCode).toBe(502)
    expect(result.isUpstream).toBe(true)
    expect(result.summary).toContain('更换其他模型 / 模型供应商')
    expect(result.rawDetail).toContain('502 Bad Gateway')
    expect(result.rawDetail).not.toContain('<style>')
    expect(result.rawDetail).toContain('Cloudflare origin error')
  })

  it('classifies context limit, model not found, safety filter, unsupported parameter, timeout and connection drop', () => {
    expect(formatUserError('maximum context length exceeded: 131072 tokens', { context: 'chat' }).category).toBe('upstream_context_limit')
    expect(formatUserError('Error code: 404 - model_not_found: gpt-foo does not exist', { context: 'model_test' }).category).toBe('upstream_model_not_found')
    expect(formatUserError('content_policy_violation: blocked by safety system', { context: 'image' }).category).toBe('upstream_safety')
    expect(formatUserError('Error code: 400 - thinking is not supported for this model', { context: 'template' }).category).toBe('upstream_unsupported')
    expect(formatUserError('APITimeoutError: Request timed out after 300s', { context: 'theme' }).category).toBe('upstream_timeout')
    expect(formatUserError('RemoteProtocolError: peer closed connection without sending complete message body', { context: 'chat' }).category).toBe('upstream_connection')
  })

  it('keeps local theme validation and document conflicts non-upstream', () => {
    const themeValidation = formatUserError(
      '主题严格校验未通过，未保存本次全文替换：第 3 处使用了不允许的 div 容器',
      { context: 'theme' },
    )
    expect(themeValidation.isUpstream).toBe(false)
    expect(themeValidation.suggestSwitchModel).toBe(false)
    expect(themeValidation.rawDetail).toContain('div 容器')

    const conflict = formatUserError(new ApiError(409, '当前推文正在由 AI 编辑，完成或停止后才能执行此操作'), { context: 'chat' })
    expect(conflict.category).toBe('conflict')
    expect(conflict.isUpstream).toBe(false)
    expect(conflict.rawDetail).toBeNull()
  })

  it('translates common WeChat errcodes into actionable hints with expandable raw detail', () => {
    const result = formatUserError('微信接口失败: {"errcode": 40164, "errmsg": "invalid ip 1.2.3.4 not in whitelist"}', {
      context: 'wechat',
    })
    expect(result.category).toBe('wechat')
    expect(result.isUpstream).toBe(false)
    expect(result.title).toContain('40164')
    expect(result.summary).toContain('IP 白名单')
    expect(result.rawDetail).toContain('1.2.3.4')
  })

  it('handles browser network failures and preserves short clear Chinese validation errors without noisy toggles', () => {
    const net = formatUserError(new TypeError('Failed to fetch'), { context: 'general' })
    expect(net.category).toBe('network')
    expect(net.summary).toContain('网络连接')
    expect(net.rawDetail).toBe('Failed to fetch')

    const shortBiz = formatUserError('单张图片不能超过 10MB', { context: 'storage' })
    expect(shortBiz.summary).toBe('单张图片不能超过 10MB')
    expect(shortBiz.rawDetail).toBeNull()

    expect(friendlyErrorSummary('Error code: 503 - Service Unavailable', '失败', 'compaction')).toContain('更换其他模型 / 模型供应商')
  })
})

describe('splitAssistantFailureContent', () => {
  it('extracts trailing 执行失败 details while keeping preceding partial body text', () => {
    const split = splitAssistantFailureContent(
      '已优化前两段标题层级。\n\n本轮排版部分完成，已保留修改。\n\n执行失败：Error code: 502 - Bad Gateway',
    )
    expect(split.bodyContent).toBe('已优化前两段标题层级。\n\n本轮排版部分完成，已保留修改。')
    expect(split.failureMessage).toBe('Error code: 502 - Bad Gateway')
  })

  it('deduplicates repeated capacity/raw message prefixes before 执行失败', () => {
    const dup = splitAssistantFailureContent(
      '当前模型服务繁忙或并发已满。请稍后重试，或更换其他可用模型后重新发送本轮请求。\n\n执行失败：Error code: 503 - Service is too busy',
    )
    expect(dup.bodyContent).toBe('')
    expect(dup.failureMessage).toBe('Error code: 503 - Service is too busy')

    const standalone = splitAssistantFailureContent('Agent 执行失败: Connection error.')
    expect(standalone.bodyContent).toBe('')
    expect(standalone.failureMessage).toBe('Agent 执行失败: Connection error.')
  })

  it('extracts standalone and trailing worker lease timeout notices and classifies them as service errors', () => {
    const raw = 'Agent 工作进程心跳已超时，未完成的操作已停止；请重新执行本轮操作。'
    const standalone = splitAssistantFailureContent(raw)
    expect(standalone.bodyContent).toBe('')
    expect(standalone.failureMessage).toBe(raw)

    const trailing = splitAssistantFailureContent(`已先完成开头调整。\n\n${raw}`)
    expect(trailing.bodyContent).toBe('已先完成开头调整。')
    expect(trailing.failureMessage).toBe(raw)

    const formatted = formatUserError(raw, { context: 'chat' })
    expect(formatted.category).toBe('service')
    expect(formatted.isUpstream).toBe(false)
    expect(formatted.suggestSwitchModel).toBe(false)
    expect(formatted.title).toBe('任务心跳超时已中断')
  })

  it('leaves normal assistant replies untouched', () => {
    const normal = splitAssistantFailureContent('已完成全文排版优化。')
    expect(normal.bodyContent).toBe('已完成全文排版优化。')
    expect(normal.failureMessage).toBeNull()
  })
})
