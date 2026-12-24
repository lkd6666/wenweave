import { memo, useMemo, useRef, useState } from 'react'
import { Button, Space, Tooltip, Typography } from 'antd'
import { CodeOutlined, CopyOutlined, SaveOutlined, SearchOutlined } from '@ant-design/icons'
import CodeMirror from '@uiw/react-codemirror'
import type { ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { EditorView } from '@codemirror/view'
import { html as htmlLanguage } from '@codemirror/lang-html'
import { githubDark, githubLight } from '@uiw/codemirror-theme-github'
import { useAppTheme } from '../theme/appTheme'
import { appMessage } from '../theme/appFeedback'
import { formatHtml } from '../utils/formatHtml'

const { Text } = Typography

interface CodeViewerProps {
  html: string
  onChange: (html: string) => void
  onSave: () => void
  saving?: boolean
  disabled?: boolean
  hasUnsavedChanges?: boolean
}

function CodeViewer({ html, onChange, onSave, saving, disabled = false, hasUnsavedChanges }: CodeViewerProps) {
  const { resolvedTheme } = useAppTheme()
  const editorRef = useRef<ReactCodeMirrorRef>(null)
  const [lineWrap, setLineWrap] = useState(true)
  const extensions = useMemo(
    () => (lineWrap ? [htmlLanguage(), EditorView.lineWrapping] : [htmlLanguage()]),
    [lineWrap],
  )
  const basicSetup = useMemo(() => ({
    lineNumbers: true,
    foldGutter: true,
    highlightActiveLine: true,
    highlightSelectionMatches: true,
    bracketMatching: true,
  }), [])

  const isSingleLine = useMemo(() => Boolean(html.trim()) && !/[\r\n]/.test(html), [html])
  const lineCount = useMemo(() => (html ? html.split(/\r?\n/).length : 0), [html])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(html)
      appMessage.success('HTML 代码已复制到剪贴板')
    } catch {
      appMessage.error('复制失败，请手动选择复制')
    }
  }

  const handleFormat = () => {
    const formatted = formatHtml(html)
    if (formatted === html) {
      appMessage.info('源码已经是格式化状态')
      return
    }
    onChange(formatted)
    appMessage.success('源码已格式化')
  }

  const triggerSearch = () => {
    const view = editorRef.current?.view
    if (!view) return
    view.focus()
    view.contentDOM.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true }))
  }

  const saveDisabled = disabled || (hasUnsavedChanges === false)

  return (
    <div className="code-viewer">
      <div className="code-viewer-toolbar">
        <Space size={8} wrap>
          <Text type="secondary">HTML 源码（{lineCount} 行 · {html.length.toLocaleString()} 字符）</Text>
          {isSingleLine && !disabled && (
            <Button size="small" type="link" style={{ paddingInline: 4 }} onClick={handleFormat}>
              单行源码，点击美化缩进
            </Button>
          )}
        </Space>
        <Space size={6} wrap>
          <Tooltip title="按 Ctrl/Cmd + F 查找替换">
            <Button size="small" icon={<SearchOutlined />} onClick={triggerSearch}>
              查找
            </Button>
          </Tooltip>
          <Button
            size="small"
            type={lineWrap ? 'primary' : 'default'}
            ghost={lineWrap}
            onClick={() => setLineWrap((v) => !v)}
          >
            {lineWrap ? '已换行' : '自动换行'}
          </Button>
          <Button size="small" icon={<CodeOutlined />} disabled={disabled || !html.trim()} onClick={handleFormat}>
            格式化
          </Button>
          <Button size="small" icon={<CopyOutlined />} onClick={() => void handleCopy()}>
            复制
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<SaveOutlined />}
            loading={saving}
            disabled={saveDisabled}
            onClick={onSave}
          >
            {hasUnsavedChanges === false ? '已保存' : '保存修改'}
          </Button>
        </Space>
      </div>
      <CodeMirror
        ref={editorRef}
        className="code-viewer-editor"
        value={html}
        height="100%"
        extensions={extensions}
        theme={resolvedTheme === 'dark' ? githubDark : githubLight}
        basicSetup={basicSetup}
        editable={!disabled}
        onChange={onChange}
      />
    </div>
  )
}

export default memo(CodeViewer)
