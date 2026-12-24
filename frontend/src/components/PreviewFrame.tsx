import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Button, ColorPicker, Drawer, Image, InputNumber, Modal, Popover, Segmented, Select, Spin, Tooltip, message } from 'antd'
import BarsOutlined from '@ant-design/icons/BarsOutlined'
import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  BgColorsOutlined,
  BoldOutlined,
  CheckOutlined,
  CopyOutlined,
  DeleteOutlined,
  DragOutlined,
  ItalicOutlined,
  MoreOutlined,
  PictureOutlined,
  PlusOutlined,
  RedoOutlined,
  RobotOutlined,
  StarOutlined,
  UndoOutlined,
  UnderlineOutlined,
  ClearOutlined,
  CloseOutlined,
  ZoomInOutlined,
} from '@ant-design/icons'
import type { PreviewImageTarget, SelectedElementContext } from '../types'
import {
  BLOCK_EDITING_TRANSIENT_CLASS,
  BLOCK_HOVER_TRANSIENT_CLASS,
  BLOCK_HANDLE_ATTRIBUTE,
  TEXT_BLOCK_SELECTOR,
  areConsecutiveSiblingBlocks,
  findEditableBlock,
  isInsideTableCell,
  nextBlockSelection,
  sortBlocksInDocumentOrder,
  stripBlockEditingMarkup,
} from '../utils/blockEditing'
import { sanitizeSelectedElement } from '../utils/selectedElements'
import { collectSvgImageLayers } from '../utils/svgImageLayers'
import { normalizeSvgTextBreaks } from '../utils/svgTextEditing'
import type { SvgImageLayer } from '../utils/svgImageLayers'
import { frameDocumentWithNewWindowLinks, markLinksToOpenInNewWindow, SANDBOX_SAME_ORIGIN_ALLOW_NEW_WINDOW } from '../utils/frameLinks'
import { ARTICLE_RENDER_CSS, ARTICLE_RENDER_ROOT_CLASS, ARTICLE_RENDER_VIEWPORT } from '../utils/articleFrame'
import { buildDarkModePreviewDocument, DARK_MODE_PREVIEW_SANDBOX, DARK_MODE_PREVIEW_UPDATE_MESSAGE, isDarkModePreviewHeightMessage } from '../utils/darkModePreview'
import { articleHtmlWithNewWindowLinks } from '../utils/frameLinks'
import { appMessage } from '../theme/appFeedback'
import { documentsApi } from '../api/documents'
import ImageCropModal from './ImageCropModal'
import type { CropRect } from '../utils/imageCrop'
import { ImageCropError, cropImageBlob, isFullCropRect, parseCropRect, serializeCropRect } from '../utils/imageCrop'
import { normalizeImageRotationDegrees } from '../utils/imageTransform'
import { applyLibraryImageToDom, resolveImageApplicationTarget, stepEditHistory } from '../utils/editorImageApplication'

export type PreviewMode = 'browse' | 'select' | 'edit'
type MobileEditTarget = 'text' | 'block'
type MobileEditorPanel = 'text-style' | 'block-style' | 'block-actions' | 'image-actions' | null

export interface PreviewFrameHandle {
  flushPendingChange: () => void
  copyArticle: () => Promise<'copied' | 'empty' | 'failed'>
  openImagePickerForInsert: () => void
  insertTemplateHtml: (html: string, placement: 'prepend' | 'append' | 'caret') => boolean
  insertImageAfter: (anchorPath: string, nextUrl: string, alt: string) => string | null
  replaceImageSource: (target: PreviewImageTarget, nextUrl: string) => string | null
  getImageApplicationTarget: () => 'image' | 'block' | 'caret' | null
  applyLibraryImage: (url: string, alt: string) => 'replace' | 'insert' | null
  undo: () => boolean
  redo: () => boolean
}

interface PreviewFrameProps {
  html: string
  revision: number
  active: boolean
  mode: PreviewMode
  brightness: number
  darkMode: boolean
  compact: boolean
  selectedElements: SelectedElementContext[]
  onHtmlChange: (html: string) => void
  onUploadImage: (file: File) => Promise<string>
  onToggleSelection: (element: SelectedElementContext, selected: boolean) => void
  onAttachSelectedBlocks: (elements: SelectedElementContext[]) => void
  onCollectTemplateHtml: (html: string) => void
  onHistoryStateChange: (state: { canUndo: boolean; canRedo: boolean }) => void
  onCaretAvailabilityChange: (available: boolean) => void
  onCaretTargetChange: (target: SelectedElementContext | null) => void
  onImageApplicationTargetChange: (target: 'image' | 'block' | 'caret' | null) => void
  onActiveImageChange: (target: PreviewImageTarget | null) => void
  onAiImageAction: (mode: 'generate' | 'edit', target: PreviewImageTarget) => void
  onExternalImagesPasted: () => void
  onClearSelection?: () => void
  onSaveShortcut?: () => void
}

interface SelectedImageFormatState {
  width: '100%' | '75%' | '50%' | null
  align: 'left' | 'center' | 'right' | null
  rounded: boolean
}

function readSelectedImageFormat(img: HTMLImageElement): SelectedImageFormatState {
  const view = img.ownerDocument?.defaultView
  const computed = view ? view.getComputedStyle(img) : null

  const inlineWidth = img.style.width.trim()
  let width: SelectedImageFormatState['width'] =
    inlineWidth === '100%' || inlineWidth === '75%' || inlineWidth === '50%' ? inlineWidth : null
  if (!width && img.parentElement) {
    const parentComputed = view ? view.getComputedStyle(img.parentElement) : null
    const padL = parseFloat(parentComputed?.paddingLeft || '0') || 0
    const padR = parseFloat(parentComputed?.paddingRight || '0') || 0
    const parentInnerWidth = img.parentElement.clientWidth - padL - padR
    const imgWidth = img.getBoundingClientRect().width
    if (parentInnerWidth > 0 && imgWidth > 0) {
      const ratio = imgWidth / parentInnerWidth
      if (ratio >= 0.96) width = '100%'
      else if (ratio >= 0.72 && ratio <= 0.78) width = '75%'
      else if (ratio >= 0.47 && ratio <= 0.53) width = '50%'
    }
  }

  let align: SelectedImageFormatState['align'] = null
  const ml = img.style.marginLeft.trim()
  const mr = img.style.marginRight.trim()
  if (ml === 'auto' && mr === 'auto') align = 'center'
  else if (ml === 'auto' && (mr === '0px' || mr === '0')) align = 'right'
  else if ((ml === '0px' || ml === '0') && mr === 'auto') align = 'left'
  else if (img.parentElement && view) {
    const ta = view.getComputedStyle(img.parentElement).textAlign
    if (ta === 'center') align = 'center'
    else if (ta === 'right' || ta === 'end') align = 'right'
    else if (ta === 'left' || ta === 'start') align = 'left'
  }

  const rawRadius = img.style.borderRadius.trim() || computed?.borderTopLeftRadius || computed?.borderRadius || ''
  const rounded = (parseFloat(rawRadius) || 0) > 0

  return { width, align, rounded }
}

const EMPTY_PREVIEW_HTML = '<p style="color:#999;text-align:center;margin-top:40px;">暂无内容，可通过对话让 AI 生成排版</p>'
const MAX_EDIT_HISTORY_ENTRIES = 100
const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp'])
const BLOCK_SELECTOR = TEXT_BLOCK_SELECTOR
const SYSTEM_FONT_FAMILY = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif"
const MIXED_VALUE = '__mixed__'
const TEXT_TOOLBAR_GAP = 10
const DARK_MODE_PREVIEW_TRANSITION_MS = 180
const PREVIEW_LOADING_DELAY_MS = 120
const PREVIEW_LOADING_TIMEOUT_MS = 12_000
// Give the pointer enough time to travel from the content to the drag handle.
// The handle sits just outside the iframe content, so a short timeout makes it
// disappear before the user can reach it.
const BLOCK_HANDLE_HIDE_DELAY_MS = 600
const FONT_OPTIONS = [
  { value: SYSTEM_FONT_FAMILY, label: '系统默认' },
  { value: 'Microsoft YaHei', label: '微软雅黑' },
  { value: 'SimSun', label: '宋体' },
  { value: 'KaiTi', label: '楷体' },
  { value: 'Arial', label: 'Arial' },
]
const LINE_HEIGHT_OPTIONS = ['1', '1.2', '1.4', '1.5', '1.6', '1.8', '2', '2.4']
const DISALLOWED_PASTE_URI = /^\s*(?:javascript|vbscript):/i

function sanitizePastedFragment(fragment: DocumentFragment): void {
  fragment.querySelectorAll('script, style, iframe, object, embed, link, meta, title, head').forEach((node) => node.remove())
  fragment.querySelectorAll<HTMLElement>('*').forEach((element) => {
    element.getAttributeNames().forEach((name) => {
      const lower = name.toLowerCase()
      if (lower.startsWith('on') || lower === 'id' || lower.startsWith('data-spm')) {
        element.removeAttribute(name)
        return
      }
      if ((lower === 'href' || lower === 'src') && DISALLOWED_PASTE_URI.test(element.getAttribute(name) ?? '')) {
        element.removeAttribute(name)
      }
    })
    const rawStyle = element.getAttribute('style')
    if (rawStyle) {
      const cleaned = rawStyle
        .split(';')
        .map((rule) => rule.trim())
        .filter((rule) => {
          if (!rule) return false
          const [prop, ...rest] = rule.split(':')
          if (!prop || !rest.length) return false
          const p = prop.trim().toLowerCase()
          const v = rest.join(':').trim().toLowerCase()
          if (p.startsWith('mso-') || p === 'position' && (v === 'fixed' || v === 'sticky')) return false
          if (p === 'width' && /^\d{4,}px$/.test(v)) return false
          return true
        })
        .join('; ')
      if (cleaned) element.setAttribute('style', cleaned)
      else element.removeAttribute('style')
    }
  })
}

function createDarkModePreviewToken(): string {
  const values = new Uint32Array(4)
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(values)
    return Array.from(values, (value) => value.toString(36)).join('')
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
}

function isTransferablePastedImageSource(value: string): boolean {
  const source = value.trim().toLowerCase()
  return source.startsWith('data:image/') || source.startsWith('//') || source.startsWith('http://') || source.startsWith('https://')
}

function pastedHtmlContainsTransferableImage(html: string): boolean {
  const parser = new DOMParser()
  const fragment = parser.parseFromString(html, 'text/html')
  for (const element of Array.from(fragment.body.querySelectorAll<HTMLElement>('[src], [srcset], [style]'))) {
    if (isTransferablePastedImageSource(element.getAttribute('src') ?? '')) return true
    const srcset = element.getAttribute('srcset') ?? ''
    if (/(?:^|[\s,])(?:data:image\/|\/\/|https?:\/\/)/i.test(srcset)) return true
    const style = element.getAttribute('style') ?? ''
    for (const match of style.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/gi)) {
      if (isTransferablePastedImageSource(match[1])) return true
    }
  }
  return false
}

function isCrossOriginHttpSource(source: string): boolean {
  try {
    const parsed = new URL(source, window.location.href)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== window.location.origin
  } catch {
    return false
  }
}

async function readCropSource(source: string): Promise<Blob> {
  // A displayed cross-origin image can be perfectly valid while its bytes are
  // unreadable to fetch/canvas. Prefer the authenticated same-origin proxy,
  // then retain a direct fallback for sources whose server already allows CORS
  // but cannot be reached by the application server.
  let proxyError: unknown
  const crossOrigin = isCrossOriginHttpSource(source)
  if (crossOrigin) {
    try {
      return await documentsApi.fetchCropSource(source)
    } catch (error) {
      proxyError = error
      // Fall through to the browser request below.
    }
  }

  try {
    const response = await fetch(source, {
      mode: 'cors',
      credentials: crossOrigin ? 'omit' : 'same-origin',
    })
    if (!response.ok) throw new ImageCropError('无法读取原图')
    return response.blob()
  } catch (error) {
    if (proxyError instanceof Error) throw new ImageCropError(proxyError.message)
    if (error instanceof ImageCropError) throw error
    throw new ImageCropError('无法读取原图')
  }
}

interface BlockStyleValues {
  alignment: string
  background: string | null
  borderRadius: number | null
  borderWidth: number | null
  color: string | null
  fontFamily: string
  fontSize: number | null
  lineHeight: string
  margin: number | null
  padding: number | null
  textIndent: number | null
}

interface ImageCropSession {
  source: string
  sourceBlob: Blob
  initialRect: CropRect | null
  initialRotationDegrees: number
  hasExistingCrop: boolean
}

const EMPTY_BLOCK_STYLE: BlockStyleValues = {
  alignment: 'left',
  background: null,
  borderRadius: null,
  borderWidth: null,
  color: null,
  fontFamily: SYSTEM_FONT_FAMILY,
  fontSize: null,
  lineHeight: '2',
  margin: null,
  padding: null,
  textIndent: null,
}

function normaliseFontFamily(value: string): string {
  return value.replace(/["']/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
}

function toolbarFontValue(value: string): string {
  const match = FONT_OPTIONS.find((option) => normaliseFontFamily(option.value) === normaliseFontFamily(value))
  return match?.value ?? value
}

function toolbarFontLabel(value: string): string {
  return value.split(',')[0].replace(/["']/g, '').trim() || '系统默认'
}

function toolbarLineHeight(style: CSSStyleDeclaration | null): string {
  if (!style) return '2'
  const lineHeight = Number.parseFloat(style.lineHeight)
  const fontSize = Number.parseFloat(style.fontSize)
  if (!Number.isFinite(lineHeight) || !Number.isFinite(fontSize) || fontSize <= 0) return 'normal'
  return Number((lineHeight / fontSize).toFixed(2)).toString()
}

function toolbarTextIndent(style: CSSStyleDeclaration): number {
  const indent = Number.parseFloat(style.textIndent)
  const fontSize = Number.parseFloat(style.fontSize)
  if (!Number.isFinite(indent) || !Number.isFinite(fontSize) || fontSize <= 0) return 0
  return Number((indent / fontSize).toFixed(1))
}

function commonValue<T>(values: T[]): T | null {
  if (values.length === 0) return null
  return values.every((value) => value === values[0]) ? values[0] : null
}

function toolbarAlignment(value: string): string {
  if (value === 'start') return 'left'
  if (value === 'end') return 'right'
  return value || 'left'
}

function extensionForImageType(contentType: string): string {
  const extensionByType: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/bmp': 'bmp',
  }
  return extensionByType[contentType] ?? 'png'
}

/**
 * 公众号文章画布：选择模式只建立多个源码引用，直接编辑模式才允许修改 iframe 内容。
 * 选中 class 仅用于预览，序列化和发给 AI 的 HTML 都会自动剥离该 class。
 */
const PreviewFrame = forwardRef<PreviewFrameHandle, PreviewFrameProps>(function PreviewFrame({
  html,
  revision,
  active,
  mode,
  brightness,
  darkMode,
  compact,
  selectedElements,
  onHtmlChange,
  onUploadImage,
  onToggleSelection,
  onAttachSelectedBlocks,
  onCollectTemplateHtml,
  onHistoryStateChange,
  onCaretAvailabilityChange,
  onCaretTargetChange,
  onImageApplicationTargetChange,
  onActiveImageChange,
  onAiImageAction,
  onExternalImagesPasted,
  onClearSelection,
  onSaveShortcut,
}, ref) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const darkModeIframeRef = useRef<HTMLIFrameElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const textToolbarRef = useRef<HTMLDivElement>(null)
  const blockToolbarRef = useRef<HTMLDivElement>(null)
  const resizeObserverRef = useRef<ResizeObserver | null>(null)
  const heightFrameRef = useRef<number | null>(null)
  const heightMeasurementPendingRef = useRef(false)
  const previewLoadGenerationRef = useRef(0)
  const previewLoadingDelayRef = useRef<number | null>(null)
  const previewLoadingTimeoutRef = useRef<number | null>(null)
  const previewLoadingFrameRef = useRef<number | null>(null)
  const previewResourceCleanupRef = useRef<(() => void) | null>(null)
  const activeRef = useRef(active)
  const selectedNodesRef = useRef<Element[]>([])
  const svgPickerCleanupRef = useRef<(() => void) | null>(null)
  const selectedBlocksRef = useRef<HTMLElement[]>([])
  const activeBlockRef = useRef<HTMLElement | null>(null)
  const activeCaretBlockRef = useRef<HTMLElement | null>(null)
  const hoveredBlockRef = useRef<HTMLElement | null>(null)
  const blockHandleRef = useRef<HTMLButtonElement | null>(null)
  const blockDropIndicatorRef = useRef<HTMLDivElement | null>(null)
  const blockHandleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const blockDragCleanupRef = useRef<(() => void) | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const imageActionRef = useRef<HTMLDivElement | null>(null)
  const activeImageRef = useRef<HTMLImageElement | null>(null)
  const cropTargetRef = useRef<HTMLImageElement | null>(null)
  const cropSourceLoadingRef = useRef(false)
  const imageInputModeRef = useRef<'replace' | 'insert'>('replace')
  const pendingInsertRangeRef = useRef<Range | null>(null)
  const pendingBlockImageInsertionRef = useRef<HTMLElement | null>(null)
  const uploadingImageRef = useRef(false)
  const pendingImageUploadsRef = useRef(new Map<string, string>())
  const nextPendingImageUploadIdRef = useRef(1)
  const editUndoStackRef = useRef<string[]>([])
  const editRedoStackRef = useRef<string[]>([])
  const pendingInputHistoryRef = useRef<string | null>(null)
  const lastInputHistoryAtRef = useRef(0)
  const imeComposingRef = useRef(false)
  const imeBaselineHtmlRef = useRef<string | null>(null)
  const frameListenersCleanupRef = useRef<(() => void) | null>(null)
  const selectHoveredNodeRef = useRef<Element | null>(null)
  const selectedElementsRef = useRef(selectedElements)
  const onSaveShortcutRef = useRef(onSaveShortcut)
  const onClearSelectionRef = useRef(onClearSelection)
  const contentHeightRef = useRef(240)
  const textSelectionRangeRef = useRef<Range | null>(null)
  const pendingTextFormatRangeRef = useRef<Range | null>(null)
  const textColorPickerOpenRef = useRef(false)
  const textColorUndoSnapshotRef = useRef<string | null>(null)
  const blockColorUndoSnapshotRef = useRef<string | null>(null)
  const textToolbarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const textToolbarBasePositionRef = useRef({ top: 0, left: 0 })
  const textToolbarOffsetRef = useRef({ top: 0, left: 0 })
  const textToolbarAnchorRef = useRef<{ top: number; bottom: number; left: number } | null>(null)
  const selectionNodeIdsRef = useRef(new WeakMap<Node, number>())
  const nextSelectionNodeIdRef = useRef(1)
  const selectionSignatureRef = useRef('')
  const srcDocRef = useRef<string | null>(null)
  const renderedHtmlRef = useRef(html)
  const htmlRef = useRef(html)
  const previewReadyRef = useRef(false)
  const modeRef = useRef(mode)
  const compactRef = useRef(compact)
  const mobileEditTargetRef = useRef<MobileEditTarget>('text')
  const mobileBlockMultiSelectRef = useRef(false)
  const mobileEditorPanelRef = useRef<MobileEditorPanel>(null)
  const onHtmlChangeRef = useRef(onHtmlChange)
  const onUploadImageRef = useRef(onUploadImage)
  const onToggleSelectionRef = useRef(onToggleSelection)
  const onAttachSelectedBlocksRef = useRef(onAttachSelectedBlocks)
  const onCollectTemplateHtmlRef = useRef(onCollectTemplateHtml)
  const onHistoryStateChangeRef = useRef(onHistoryStateChange)
  const onCaretAvailabilityChangeRef = useRef(onCaretAvailabilityChange)
  const onCaretTargetChangeRef = useRef(onCaretTargetChange)
  const onImageApplicationTargetChangeRef = useRef(onImageApplicationTargetChange)
  const onActiveImageChangeRef = useRef(onActiveImageChange)
  const onAiImageActionRef = useRef(onAiImageAction)
  const onExternalImagesPastedRef = useRef(onExternalImagesPasted)
  const pendingExternalImagePasteRef = useRef(false)
  const inputTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [contentHeight, setContentHeight] = useState(240)
  const [darkModeContentHeight, setDarkModeContentHeight] = useState(240)
  const [previewLoading, setPreviewLoading] = useState(true)
  const [textToolbarPosition, setTextToolbarPosition] = useState<{ top: number; left: number } | null>(null)
  const [blockToolbarPosition, setBlockToolbarPosition] = useState<{ top: number; left: number } | null>(null)
  const [blockSelectionCount, setBlockSelectionCount] = useState(0)
  const [blockSvgImageCount, setBlockSvgImageCount] = useState(0)
  const [svgImageLayers, setSvgImageLayers] = useState<SvgImageLayer[]>([])
  const [zoomedSvgImage, setZoomedSvgImage] = useState<{ layer: SvgImageLayer; index: number } | null>(null)
  const [blockStyle, setBlockStyle] = useState<BlockStyleValues>(EMPTY_BLOCK_STYLE)
  const [textToolbarColor, setTextToolbarColor] = useState<string | null>('#1f1f1f')
  const [textToolbarFontFamily, setTextToolbarFontFamily] = useState(SYSTEM_FONT_FAMILY)
  const [textToolbarFontSize, setTextToolbarFontSize] = useState<number | null>(null)
  const [textToolbarLetterSpacing, setTextToolbarLetterSpacing] = useState<number | null>(null)
  const [textToolbarLineHeight, setTextToolbarLineHeight] = useState('2')
  const [textToolbarTextIndent, setTextToolbarTextIndent] = useState<number | null>(null)
  const [textToolbarMarginLeft, setTextToolbarMarginLeft] = useState<number | null>(null)
  const [textToolbarMarginRight, setTextToolbarMarginRight] = useState<number | null>(null)
  const [textToolbarAlignment, setTextToolbarAlignment] = useState('left')
  const [textToolbarBold, setTextToolbarBold] = useState<boolean | null>(false)
  const [textToolbarItalic, setTextToolbarItalic] = useState<boolean | null>(false)
  const [textToolbarUnderline, setTextToolbarUnderline] = useState<boolean | null>(false)
  const [imageCropSession, setImageCropSession] = useState<ImageCropSession | null>(null)
  const [croppingImage, setCroppingImage] = useState(false)
  const [mobileEditTarget, setMobileEditTarget] = useState<MobileEditTarget>('text')
  const [mobileBlockMultiSelect, setMobileBlockMultiSelect] = useState(false)
  const [mobileEditorPanel, setMobileEditorPanel] = useState<MobileEditorPanel>(null)
  const [canUndoState, setCanUndoState] = useState(false)
  const [canRedoState, setCanRedoState] = useState(false)
  const [hasSelectedImageState, setHasSelectedImageState] = useState(false)
  const [selectedImageFormat, setSelectedImageFormat] = useState<SelectedImageFormatState | null>(null)
  const [imageToolbarAnchor, setImageToolbarAnchor] = useState<{ top: number; left: number; maxWidth: number } | null>(null)

  modeRef.current = mode
  activeRef.current = active
  compactRef.current = compact
  mobileEditTargetRef.current = mobileEditTarget
  mobileBlockMultiSelectRef.current = mobileBlockMultiSelect
  mobileEditorPanelRef.current = mobileEditorPanel
  htmlRef.current = html
  onHtmlChangeRef.current = onHtmlChange
  onUploadImageRef.current = onUploadImage
  onToggleSelectionRef.current = onToggleSelection
  onAttachSelectedBlocksRef.current = onAttachSelectedBlocks
  onCollectTemplateHtmlRef.current = onCollectTemplateHtml
  onHistoryStateChangeRef.current = onHistoryStateChange
  onCaretAvailabilityChangeRef.current = onCaretAvailabilityChange
  onCaretTargetChangeRef.current = onCaretTargetChange
  onImageApplicationTargetChangeRef.current = onImageApplicationTargetChange
  onActiveImageChangeRef.current = onActiveImageChange
  onAiImageActionRef.current = onAiImageAction
  onExternalImagesPastedRef.current = onExternalImagesPasted
  selectedElementsRef.current = selectedElements
  onSaveShortcutRef.current = onSaveShortcut
  onClearSelectionRef.current = onClearSelection
  contentHeightRef.current = contentHeight

  const darkModeInitialHtmlRef = useRef<string>(html || EMPTY_PREVIEW_HTML)
  const activeDarkModePreviewDocument = useMemo(() => {
    if (!darkMode) return null
    const token = createDarkModePreviewToken()
    const initialHtml = htmlRef.current || EMPTY_PREVIEW_HTML
    darkModeInitialHtmlRef.current = initialHtml
    return {
      token,
      srcDoc: buildDarkModePreviewDocument({ html: initialHtml, token }),
    }
  }, [darkMode])
  const [retainedDarkModePreviewDocument, setRetainedDarkModePreviewDocument] = useState<{
    token: string
    srcDoc: string
  } | null>(null)
  const [darkModeReadyToken, setDarkModeReadyToken] = useState<string | null>(null)
  const darkModePreviewDocument = activeDarkModePreviewDocument ?? retainedDarkModePreviewDocument
  const darkModePreviewVisible = Boolean(
    darkMode
    && activeDarkModePreviewDocument
    && darkModeReadyToken === activeDarkModePreviewDocument.token,
  )
  const displayedPreviewHeight = darkModePreviewVisible ? darkModeContentHeight : contentHeight

  useLayoutEffect(() => {
    if (activeDarkModePreviewDocument) setRetainedDarkModePreviewDocument(activeDarkModePreviewDocument)
  }, [activeDarkModePreviewDocument])

  useEffect(() => {
    if (darkMode || !retainedDarkModePreviewDocument) return
    const timer = window.setTimeout(() => setRetainedDarkModePreviewDocument(null), DARK_MODE_PREVIEW_TRANSITION_MS)
    return () => window.clearTimeout(timer)
  }, [darkMode, retainedDarkModePreviewDocument])

  // Register before the browser gets a chance to deliver the srcDoc frame's
  // initial postMessage; do not depend on contentHeight so light-frame layout
  // jitter never unbinds the listener or flashes the dark frame.
  useLayoutEffect(() => {
    if (!darkMode || !activeDarkModePreviewDocument) return
    setDarkModeContentHeight(contentHeightRef.current)
    const expectedToken = activeDarkModePreviewDocument.token
    const receiveHeight = (event: MessageEvent<unknown>) => {
      if (event.source !== darkModeIframeRef.current?.contentWindow) return
      if (!isDarkModePreviewHeightMessage(event.data) || event.data.token !== expectedToken) return
      const nextHeight = Math.ceil(event.data.height)
      if (nextHeight < 160 || nextHeight > 100_000) return
      setDarkModeContentHeight((current) => current === nextHeight ? current : nextHeight)
      setDarkModeReadyToken(expectedToken)
    }
    window.addEventListener('message', receiveHeight)
    return () => window.removeEventListener('message', receiveHeight)
  }, [activeDarkModePreviewDocument, darkMode])

  // Incrementally update persistent dark-mode frame via postMessage when HTML changes.
  useEffect(() => {
    if (!darkMode || !activeDarkModePreviewDocument || darkModeReadyToken !== activeDarkModePreviewDocument.token) return
    const nextHtml = html || EMPTY_PREVIEW_HTML
    if (nextHtml === darkModeInitialHtmlRef.current) return
    darkModeInitialHtmlRef.current = nextHtml
    darkModeIframeRef.current?.contentWindow?.postMessage(
      {
        type: DARK_MODE_PREVIEW_UPDATE_MESSAGE,
        token: activeDarkModePreviewDocument.token,
        html: articleHtmlWithNewWindowLinks(nextHtml),
      },
      '*',
    )
  }, [activeDarkModePreviewDocument, darkMode, darkModeReadyToken, html])

  useEffect(
    () => () => {
      resizeObserverRef.current?.disconnect()
      if (inputTimerRef.current) clearTimeout(inputTimerRef.current)
      if (textToolbarTimerRef.current) clearTimeout(textToolbarTimerRef.current)
      if (blockHandleTimerRef.current) clearTimeout(blockHandleTimerRef.current)
      if (previewLoadingDelayRef.current) clearTimeout(previewLoadingDelayRef.current)
      if (previewLoadingTimeoutRef.current) clearTimeout(previewLoadingTimeoutRef.current)
      if (previewLoadingFrameRef.current !== null) window.cancelAnimationFrame(previewLoadingFrameRef.current)
      frameListenersCleanupRef.current?.()
      previewResourceCleanupRef.current?.()
      svgPickerCleanupRef.current?.()
      imageActionRef.current?.remove()
      blockHandleRef.current?.remove()
      blockDropIndicatorRef.current?.remove()
      blockDragCleanupRef.current?.()
      pendingImageUploadsRef.current.forEach((url) => URL.revokeObjectURL(url))
      pendingImageUploadsRef.current.clear()
    },
    [],
  )

  useLayoutEffect(() => {
    const shell = shellRef.current
    const toolbar = textToolbarRef.current
    const anchor = textToolbarAnchorRef.current
    if (!shell || !toolbar || !anchor || !textToolbarPosition) return
    if (textToolbarOffsetRef.current.top !== 0 || textToolbarOffsetRef.current.left !== 0) return
    const toolbarHeight = toolbar.offsetHeight
    if (!toolbarHeight) return
    const viewportTop = shell.scrollTop + 8
    const viewportBottom = shell.scrollTop + shell.clientHeight - 8
    const spaceAbove = anchor.top - viewportTop
    const spaceBelow = viewportBottom - anchor.bottom
    const top = spaceBelow >= toolbarHeight + TEXT_TOOLBAR_GAP || spaceBelow >= spaceAbove
      ? anchor.bottom + TEXT_TOOLBAR_GAP
      : anchor.top - toolbarHeight - TEXT_TOOLBAR_GAP
    const nextPosition = { top: Math.max(8, top), left: anchor.left }
    if (
      Math.abs(textToolbarPosition.top - nextPosition.top) < 1
      && Math.abs(textToolbarPosition.left - nextPosition.left) < 1
    ) return
    textToolbarBasePositionRef.current = nextPosition
    setTextToolbarPosition(nextPosition)
  }, [textToolbarPosition])

  useLayoutEffect(() => {
    if (!active || compact || mode !== 'edit' || !hasSelectedImageState) {
      setImageToolbarAnchor(null)
      return
    }
    const shell = shellRef.current
    if (!shell) return
    const syncAnchor = () => {
      const rect = shell.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) {
        setImageToolbarAnchor(null)
        return
      }
      const next = {
        top: Math.max(8, Math.round(rect.top + 8)),
        left: Math.round(rect.left + rect.width / 2),
        maxWidth: Math.max(200, Math.round(rect.width - 16)),
      }
      setImageToolbarAnchor((prev) => (
        prev && prev.top === next.top && prev.left === next.left && prev.maxWidth === next.maxWidth
          ? prev
          : next
      ))
    }
    syncAnchor()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncAnchor) : null
    observer?.observe(shell)
    const columns = shell.closest('.editor-columns')
    if (columns) {
      observer?.observe(columns)
      Array.from(columns.children).forEach((child) => observer?.observe(child))
    }
    window.addEventListener('resize', syncAnchor)
    window.addEventListener('scroll', syncAnchor, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', syncAnchor)
      window.removeEventListener('scroll', syncAnchor, true)
    }
  }, [active, compact, mode, hasSelectedImageState])

  useEffect(() => {
    if (blockSelectionCount === 0) return
    const shell = shellRef.current
    if (!shell) return
    const reposition = () => updateBlockToolbarPosition()
    shell.addEventListener('scroll', reposition, { passive: true })
    window.addEventListener('resize', reposition)
    return () => {
      shell.removeEventListener('scroll', reposition)
      window.removeEventListener('resize', reposition)
    }
  }, [blockSelectionCount])

  const clearDomSelection = () => {
    selectedNodesRef.current.forEach((element) => element.classList.remove('ai-element-selected'))
    selectedNodesRef.current = []
  }

  const updateEditingState = () => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    const editable = modeRef.current === 'edit'
    const mobileBlockEditing = compactRef.current && editable && mobileEditTargetRef.current === 'block'
    // 显式写 attribute，且在选择模式继续拦截输入事件，防止浏览器保留上一轮 contenteditable 状态。
    body.contentEditable = editable ? 'true' : 'false'
    body.setAttribute('contenteditable', editable ? 'true' : 'false')
    body.classList.toggle('ai-preview-editing', editable)
    body.classList.toggle('ai-preview-selecting', modeRef.current === 'select')
    body.classList.toggle('ai-preview-mobile-block-editing', mobileBlockEditing)
  }

  useEffect(() => {
    updateEditingState()
    closeSvgImagePicker()
    if (mode !== 'edit') {
      pendingExternalImagePasteRef.current = false
      onCaretAvailabilityChangeRef.current(false)
      onCaretTargetChangeRef.current(null)
      removeImageAction()
      removeBlockHandle()
      clearBlockSelection()
      textSelectionRangeRef.current = null
      pendingTextFormatRangeRef.current = null
      setTextToolbarPosition(null)
    }
    if (mode !== 'select') {
      clearDomSelection()
    }
    if (!compact || mode !== 'edit') {
      setMobileEditTarget('text')
      setMobileBlockMultiSelect(false)
      setMobileEditorPanel(null)
    }
  }, [compact, mode, revision])

  useEffect(() => {
    if (!selectedElements.length) {
      clearDomSelection()
      return
    }
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    const activeSelectors = new Set(selectedElements.map((item) => item.selector))
    const remaining: Element[] = []
    for (const node of selectedNodesRef.current) {
      if (!body.contains(node)) continue
      const selector = makeSelector(node, body)
      if (activeSelectors.has(selector)) {
        remaining.push(node)
      } else {
        node.classList.remove('ai-element-selected')
      }
    }
    selectedNodesRef.current = remaining
  }, [selectedElements])

  if (srcDocRef.current === null) {
    srcDocRef.current = frameDocumentWithNewWindowLinks(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="${ARTICLE_RENDER_VIEWPORT}"/>
  <meta name="referrer" content="no-referrer" />
  <style>
    html, body {
      width: 100%;
      box-sizing: border-box;
      overflow: hidden;
    }
    ${ARTICLE_RENDER_CSS}
    .ai-preview-selecting * { cursor: pointer !important; }
    .ai-preview-selecting .ai-select-hovered { outline: 1.5px dashed #1677ff !important; outline-offset: 2px; background-color: rgba(22, 119, 255, 0.04); }
    .ai-preview-editing img[data-preview-upload-id] { opacity: 0.55; outline: 2px dashed #1677ff; }
    .ai-preview-editing { cursor: text; caret-color: #1677ff; }
    .ai-preview-editing:not(.ai-preview-mobile-block-editing),
    .ai-preview-editing:not(.ai-preview-mobile-block-editing) * {
      /* Imported article markup can disable user selection. Text
         mode must always leave the native long-press and drag selection free. */
      -webkit-touch-callout: default !important;
      -webkit-user-select: text !important;
      user-select: text !important;
    }
    .ai-preview-editing img { cursor: pointer; }
    .ai-preview-editing img:hover { outline: 2px solid #91caff; outline-offset: 2px; }
    .ai-preview-editing img.ai-preview-image-selected { outline: 2px solid #1677ff; outline-offset: 2px; }
    .ai-preview-mobile-block-editing,
    .ai-preview-mobile-block-editing * {
      cursor: pointer !important;
      -webkit-user-select: none !important;
      user-select: none !important;
    }
    .ai-element-selected { outline: 2px solid #1677ff !important; outline-offset: 2px; }
    .ai-preview-editing .ai-block-hovered { outline: 1px solid #91caff; outline-offset: 2px; }
    .ai-preview-editing .ai-block-selected { outline: 2px solid #1677ff !important; outline-offset: 3px; }
    .ai-preview-block-handle {
      position: fixed;
      z-index: 2147483646;
      display: grid;
      width: 20px;
      height: 28px;
      padding: 0;
      place-items: center;
      border: 1px solid #91caff;
      border-radius: 3px;
      background: #fff;
      box-shadow: 0 2px 6px rgba(22, 119, 255, 0.2);
      color: #1677ff;
      font: 700 13px/1 monospace;
      cursor: grab;
    }
    /* Keep a transparent bridge over the small gap between the content and
       the handle so moving the pointer onto it does not trigger a hide. */
    .ai-preview-block-handle::before {
      position: absolute;
      inset: -6px;
      content: '';
    }
    .ai-preview-block-handle:active { cursor: grabbing; }
    .ai-preview-block-drop-indicator {
      position: fixed;
      z-index: 2147483647;
      height: 2px;
      border-radius: 2px;
      background: #1677ff;
      box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.8);
      pointer-events: none;
    }
    .ai-preview-image-actions {
      position: fixed;
      z-index: 2147483647;
      display: flex;
      flex-wrap: wrap;
      gap: 2px;
      width: max-content;
      max-width: calc(100vw - 16px);
      height: auto;
      box-sizing: border-box;
      padding: 3px;
      overflow: visible;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 7px;
      background: rgba(15, 23, 42, 0.94);
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.28);
    }
    .ai-preview-image-action {
      box-sizing: border-box !important;
      flex: 0 0 46px !important;
      width: 46px !important;
      min-width: 0 !important;
      height: 28px !important;
      margin: 0 !important;
      padding: 0 5px !important;
      border: 1px solid transparent !important;
      border-radius: 4px !important;
      background: transparent !important;
      color: #fff !important;
      font: 600 12px/26px -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif !important;
      text-align: center !important;
      white-space: nowrap !important;
      cursor: pointer;
    }
    .ai-preview-image-action--ai {
      flex-basis: 72px !important;
      width: 72px !important;
      background: #1677ff !important;
    }
    .ai-preview-image-action:hover { background: rgba(255, 255, 255, 0.16) !important; }
    .ai-preview-image-action--ai:hover { background: #4096ff !important; }
    .ai-preview-image-action--danger:hover { background: #ff4d4f !important; }
    .ai-preview-image-action:disabled { cursor: wait; opacity: 0.75; }
  </style>
</head>
<body class="${ARTICLE_RENDER_ROOT_CLASS}">${html || EMPTY_PREVIEW_HTML}</body>
</html>`)
  }

  const syncHeight = () => {
    heightMeasurementPendingRef.current = true
    if (!activeRef.current || document.visibilityState !== 'visible' || heightFrameRef.current !== null) return
    heightFrameRef.current = window.requestAnimationFrame(() => {
      heightFrameRef.current = null
      if (!activeRef.current || document.visibilityState !== 'visible') return
      heightMeasurementPendingRef.current = false
      const frameDocument = iframeRef.current?.contentDocument
      if (!frameDocument) return
      const body = frameDocument.body
      const view = frameDocument.defaultView
      const bodyTop = body.getBoundingClientRect().top
      const bodyPaddingBottom = Number.parseFloat(view?.getComputedStyle(body).paddingBottom ?? '0') || 0
      let contentBottom = 0

      // scrollHeight is never smaller than an iframe's viewport. After a full
      // rewrite replaces a long article with a short one, using it would retain
      // the old iframe height and leave a large blank area at the bottom.
      for (const element of body.querySelectorAll<HTMLElement>('*')) {
        if (element.dataset.previewImageAction || view?.getComputedStyle(element).position === 'fixed') continue
        const bounds = element.getBoundingClientRect()
        if (bounds.width || bounds.height) contentBottom = Math.max(contentBottom, bounds.bottom - bodyTop)
      }
      const height = Math.max(160, contentBottom + bodyPaddingBottom)
      const nextHeight = Math.ceil(height) + 2
      // Keep the iframe a few pixels taller than its measured document so the
      // browser never creates a second scrollbar because of rounding.
      setContentHeight((current) => current === nextHeight ? current : nextHeight)
    })
  }

  const clearPreviewLoadTracking = () => {
    if (previewLoadingDelayRef.current) {
      window.clearTimeout(previewLoadingDelayRef.current)
      previewLoadingDelayRef.current = null
    }
    if (previewLoadingTimeoutRef.current) {
      window.clearTimeout(previewLoadingTimeoutRef.current)
      previewLoadingTimeoutRef.current = null
    }
    if (previewLoadingFrameRef.current !== null) {
      window.cancelAnimationFrame(previewLoadingFrameRef.current)
      previewLoadingFrameRef.current = null
    }
    previewResourceCleanupRef.current?.()
    previewResourceCleanupRef.current = null
  }

  const finishPreviewLoading = (generation: number) => {
    if (generation !== previewLoadGenerationRef.current) return
    clearPreviewLoadTracking()
    previewLoadingFrameRef.current = window.requestAnimationFrame(() => {
      previewLoadingFrameRef.current = null
      if (generation === previewLoadGenerationRef.current) setPreviewLoading(false)
    })
  }

  const trackPreviewResources = (generation: number) => {
    const frameDocument = iframeRef.current?.contentDocument
    const body = frameDocument?.body
    if (!frameDocument || !body) {
      finishPreviewLoading(generation)
      return
    }

    let remaining = 1
    const listeners: Array<() => void> = []
    const settle = () => {
      remaining -= 1
      if (remaining === 0) finishPreviewLoading(generation)
    }
    const settleResource = () => {
      syncHeight()
      settle()
    }

    for (const image of body.querySelectorAll<HTMLImageElement>('img')) {
      if (image.complete) continue
      remaining += 1
      const onSettled = () => settleResource()
      image.addEventListener('load', onSettled, { once: true })
      image.addEventListener('error', onSettled, { once: true })
      listeners.push(() => {
        image.removeEventListener('load', onSettled)
        image.removeEventListener('error', onSettled)
      })
    }

    const fonts = frameDocument.fonts
    if (fonts?.ready) {
      remaining += 1
      void fonts.ready.then(settleResource, settleResource)
    }

    previewResourceCleanupRef.current = () => listeners.forEach((remove) => remove())
    syncHeight()
    window.requestAnimationFrame(settle)
  }

  const startPreviewLoading = (immediate: boolean) => {
    previewLoadGenerationRef.current += 1
    const generation = previewLoadGenerationRef.current
    clearPreviewLoadTracking()
    if (immediate) {
      setPreviewLoading(true)
    } else {
      previewLoadingDelayRef.current = window.setTimeout(() => {
        if (generation === previewLoadGenerationRef.current) setPreviewLoading(true)
      }, PREVIEW_LOADING_DELAY_MS)
    }
    previewLoadingTimeoutRef.current = window.setTimeout(
      () => finishPreviewLoading(generation),
      PREVIEW_LOADING_TIMEOUT_MS,
    )
    return generation
  }

  useEffect(() => {
    const resumeMeasurement = () => {
      if (document.visibilityState === 'visible' && heightMeasurementPendingRef.current) syncHeight()
    }
    document.addEventListener('visibilitychange', resumeMeasurement)
    if (active) syncHeight()
    return () => {
      document.removeEventListener('visibilitychange', resumeMeasurement)
      if (heightFrameRef.current !== null) {
        window.cancelAnimationFrame(heightFrameRef.current)
        heightFrameRef.current = null
      }
    }
  }, [active])

  const resetMobileEditingUi = () => {
    mobileEditTargetRef.current = 'text'
    mobileBlockMultiSelectRef.current = false
    mobileEditorPanelRef.current = null
    setMobileEditTarget('text')
    setMobileBlockMultiSelect(false)
    setMobileEditorPanel(null)
  }

  const replacePreviewBody = (nextHtml: string) => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return false
    closeSvgImagePicker()
    const previousScrollTop = shellRef.current?.scrollTop ?? 0
    clearDomSelection()
    clearBlockSelection()
    removeImageAction()
    cropTargetRef.current = null
    setImageCropSession(null)
    removeBlockHandle()
    textSelectionRangeRef.current = null
    pendingTextFormatRangeRef.current = null
    setTextToolbarPosition(null)
    onCaretTargetChangeRef.current(null)
    onImageApplicationTargetChangeRef.current(null)
    onActiveImageChangeRef.current(null)
    activeCaretBlockRef.current = null
    resetMobileEditingUi()
    const previewLoadGeneration = startPreviewLoading(false)
    body.innerHTML = nextHtml || EMPTY_PREVIEW_HTML
    markLinksToOpenInNewWindow(body)
    renderedHtmlRef.current = nextHtml
    trackPreviewResources(previewLoadGeneration)
    window.requestAnimationFrame(() => {
      const shell = shellRef.current
      if (shell) shell.scrollTop = previousScrollTop
    })
    return true
  }

  const ensureRenderedHtml = () => {
    if (!previewReadyRef.current || renderedHtmlRef.current === htmlRef.current) return
    replacePreviewBody(htmlRef.current)
  }

  useLayoutEffect(() => {
    if (!active || !previewReadyRef.current || renderedHtmlRef.current === html) return
    editUndoStackRef.current = []
    editRedoStackRef.current = []
    pendingInputHistoryRef.current = null
    setCanUndoState(false)
    setCanRedoState(false)
    onHistoryStateChangeRef.current({ canUndo: false, canRedo: false })
    replacePreviewBody(html)
  }, [active, html])

  const cleanClone = (element: Element) => {
    const clone = element.cloneNode(true) as HTMLElement
    normalizeSvgTextBreaks(clone)
    clone.classList.remove('ai-element-selected')
    clone.querySelectorAll('.ai-element-selected').forEach((node) => node.classList.remove('ai-element-selected'))
    clone.classList.remove('ai-preview-image-selected')
    clone.querySelectorAll('.ai-preview-image-selected').forEach((node) => node.classList.remove('ai-preview-image-selected'))
    stripBlockEditingMarkup(clone)
    return clone
  }

  const serialiseBody = (body: HTMLElement) => {
    const clone = body.cloneNode(true) as HTMLElement
    normalizeSvgTextBreaks(clone)
    clone.querySelectorAll('.ai-element-selected').forEach((node) => node.classList.remove('ai-element-selected'))
    clone.querySelectorAll('.ai-preview-image-selected').forEach((node) => node.classList.remove('ai-preview-image-selected'))
    clone.querySelectorAll('[data-preview-image-action]').forEach((node) => node.remove())
    stripBlockEditingMarkup(clone)
    return clone.innerHTML
  }

  const serialiseBodyForDraft = (body: HTMLElement) => {
    const clone = body.cloneNode(true) as HTMLElement
    clone.querySelectorAll<HTMLImageElement>('img[data-preview-upload-id]').forEach((image) => {
      const parent = image.parentElement
      image.remove()
      if (parent?.tagName === 'P' && !parent.textContent?.trim() && parent.children.length === 0) parent.remove()
    })
    return serialiseBody(clone)
  }

  const copyArticle = async (): Promise<'copied' | 'empty' | 'failed'> => {
    ensureRenderedHtml()
    const frameDocument = iframeRef.current?.contentDocument
    const body = frameDocument?.body
    if (!frameDocument || !body) return 'failed'

    const html = serialiseBodyForDraft(body).trim()
    if (!html || html === EMPTY_PREVIEW_HTML) return 'empty'

    const plainTextContainer = frameDocument.createElement('div')
    plainTextContainer.innerHTML = html
    const plainText = plainTextContainer.textContent?.trim() ?? ''

    try {
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plainText], { type: 'text/plain' }),
          }),
        ])
        return 'copied'
      }
    } catch {
      // Some embedded browsers reject asynchronous clipboard writes. Use the
      // native selection path below, which preserves a rich HTML fragment.
    }

    const selection = frameDocument.defaultView?.getSelection()
    if (!selection) return 'failed'
    const previousRanges = Array.from(
      { length: selection.rangeCount },
      (_, index) => selection.getRangeAt(index).cloneRange(),
    )
    const copyContainer = frameDocument.createElement('div')
    copyContainer.contentEditable = 'true'
    copyContainer.tabIndex = -1
    copyContainer.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;'
    copyContainer.innerHTML = html

    let copied = false
    try {
      body.append(copyContainer)
      copyContainer.focus({ preventScroll: true })
      const range = frameDocument.createRange()
      range.selectNodeContents(copyContainer)
      selection.removeAllRanges()
      selection.addRange(range)
      copied = frameDocument.execCommand('copy')
    } catch {
      copied = false
    } finally {
      copyContainer.remove()
      selection.removeAllRanges()
      for (const range of previousRanges) {
        if (range.commonAncestorContainer.isConnected) selection.addRange(range)
      }
    }

    return copied ? 'copied' : 'failed'
  }

  const recordEditChange = (previousHtml: string, coalesceWindowMs = 0) => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body || previousHtml === serialiseBody(body)) return
    const now = Date.now()
    if (coalesceWindowMs > 0 && editUndoStackRef.current.length > 0 && now - lastInputHistoryAtRef.current < coalesceWindowMs) {
      lastInputHistoryAtRef.current = now
      return
    }
    lastInputHistoryAtRef.current = now
    if (editUndoStackRef.current.at(-1) === previousHtml) return
    editUndoStackRef.current.push(previousHtml)
    if (editUndoStackRef.current.length > MAX_EDIT_HISTORY_ENTRIES) editUndoStackRef.current.shift()
    editRedoStackRef.current = []
    setCanUndoState(true)
    setCanRedoState(false)
    onHistoryStateChangeRef.current({ canUndo: true, canRedo: false })
  }

  const restoreEditHistory = (direction: 'undo' | 'redo') => {
    if (modeRef.current !== 'edit') return false
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return false
    const currentHtml = serialiseBodyForDraft(body)
    const targetHtml = stepEditHistory(direction, currentHtml, editUndoStackRef.current, editRedoStackRef.current)
    if (targetHtml === null) return false
    pendingInputHistoryRef.current = null
    const nextCanUndo = editUndoStackRef.current.length > 0
    const nextCanRedo = editRedoStackRef.current.length > 0
    setCanUndoState(nextCanUndo)
    setCanRedoState(nextCanRedo)
    onHistoryStateChangeRef.current({
      canUndo: nextCanUndo,
      canRedo: nextCanRedo,
    })
    replacePreviewBody(targetHtml)
    const persistedHtml = serialiseBodyForDraft(body)
    renderedHtmlRef.current = persistedHtml
    onHtmlChangeRef.current(persistedHtml)
    return true
  }

  const makeSelector = (element: Element, body: HTMLElement) => {
    const segments: string[] = []
    let current: Element | null = element
    while (current && current !== body) {
      const tag = current.tagName.toLowerCase()
      const siblings = Array.from(current.parentElement?.children ?? []).filter((node) => node.tagName === current?.tagName)
      segments.unshift(`${tag}:nth-of-type(${Math.max(1, siblings.indexOf(current) + 1)})`)
      current = current.parentElement
    }
    return segments.join(' > ')
  }

  const selectionStableAttributes = (element: Element) => {
    const attributes: Record<string, string> = {}
    element.getAttributeNames().forEach((name) => {
      const key = name.toLowerCase()
      if (!/^(id|src|srcset|href|xlink:href|name|data-[a-z0-9_-]+)$/.test(key)) return
      const value = element.getAttribute(name)
      if (value) attributes[key] = value
    })
    return attributes
  }

  const selectionFingerprintText = (clone: Element) => {
    // Match the source-side parser's text normalisation. `textContent` alone
    // joins adjacent inline nodes, while replacing tags with whitespace keeps
    // a span/a selection stable across browser and source parsing.
    const container = clone.ownerDocument.createElement('div')
    container.innerHTML = clone.outerHTML.replace(/<[^>]+>/g, ' ')
    return (container.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 1000)
  }

  const selectionSiblingIndex = (element: Element) => {
    const siblings = Array.from(element.parentElement?.children ?? [])
      .filter((node) => node.tagName === element.tagName)
    const index = siblings.indexOf(element)
    return index >= 0 ? index + 1 : 0
  }

  const selectionTarget = (element: Element, body: HTMLElement): Element | null => {
    const svg = element.closest('svg')
    if (svg && body.contains(svg)) return svg

    const image = element.closest('img, image')
    if (image && body.contains(image)) return image
    return element
  }

  const selectionContext = (element: Element, body: HTMLElement): SelectedElementContext => {
    const clone = cleanClone(element)
    const selector = makeSelector(element, body)
    const parent = element.parentElement && element.parentElement !== body ? element.parentElement : null
    const text = (clone.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 2000)
    const fingerprintText = selectionFingerprintText(clone)
    const tagName = element.tagName.toLowerCase()
    const isImage = tagName === 'img' || tagName === 'image'
    const sourceAttribute = tagName === 'img'
      ? 'src'
      : element.getAttribute('href')?.trim()
        ? 'href'
        : element.getAttribute('xlink:href')?.trim()
          ? 'xlink:href'
          : undefined
    return sanitizeSelectedElement({
      selector,
      tag_name: tagName,
      html: clone.outerHTML,
      text,
      kind: isImage ? 'image' : 'element',
      source_attribute: sourceAttribute,
      locator: {
        path: selector,
        parent_path: parent ? makeSelector(parent, body) : '',
        sibling_index: selectionSiblingIndex(element),
        fingerprint: {
          tag_name: tagName,
          stable_attributes: selectionStableAttributes(element),
          text: fingerprintText,
        },
      },
    })
  }

  const toggleSelection = (element: Element, body: HTMLElement) => {
    const context = selectionContext(element, body)
    const index = selectedNodesRef.current.indexOf(element)
    if (index >= 0) {
      element.classList.remove('ai-element-selected')
      selectedNodesRef.current.splice(index, 1)
      onToggleSelectionRef.current(context, false)
    } else {
      if (selectedElementsRef.current.length >= 12) {
        appMessage.warning('最多同时引用 12 个元素，请先移除部分引用')
        return
      }
      element.classList.add('ai-element-selected')
      selectedNodesRef.current.push(element)
      onToggleSelectionRef.current(context, true)
    }
  }

  const selectedBlocks = (body: HTMLElement) => sortBlocksInDocumentOrder(
    selectedBlocksRef.current.filter((block) => body.contains(block)),
  )

  const closeSvgImagePicker = () => {
    svgPickerCleanupRef.current?.()
    svgPickerCleanupRef.current = null
    setSvgImageLayers([])
    setZoomedSvgImage(null)
  }

  const openSvgImagePicker = () => {
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    if (!document || !body) return
    const roots: Element[] = modeRef.current === 'edit'
      ? selectedBlocks(body)
      : selectedNodesRef.current.filter((element) => body.contains(element))
    const layers = collectSvgImageLayers(roots)
    if (!layers.length) return

    closeSvgImagePicker()
    const style = document.createElement('style')
    style.textContent = '.preview-svg-layer-picking, .preview-svg-layer-picking * { animation-play-state: paused !important; transition-duration: 0s !important; }'
    document.head.appendChild(style)
    document.documentElement.classList.add('preview-svg-layer-picking')
    const pausedSvgs: SVGSVGElement[] = []
    for (const svg of new Set(layers.map((layer) => layer.element.closest('svg')))) {
      if (!svg || typeof svg.pauseAnimations !== 'function' || typeof svg.animationsPaused !== 'function') continue
      try {
        if (!svg.animationsPaused()) {
          svg.pauseAnimations()
          pausedSvgs.push(svg)
        }
      } catch {
        continue
      }
    }
    svgPickerCleanupRef.current = () => {
      pausedSvgs.forEach((svg) => {
        try { svg.unpauseAnimations() } catch { /* detached svg */ }
      })
      document.documentElement.classList.remove('preview-svg-layer-picking')
      style.remove()
    }
    setSvgImageLayers(layers)
  }

  const selectSvgImageLayer = (layer: SvgImageLayer) => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body?.contains(layer.element)) {
      closeSvgImagePicker()
      message.warning('预览已更新，请重新展开选图')
      return
    }
    const context = selectionContext(layer.element, body)
    const alreadyAttached = selectedElementsRef.current.some((selected) => selected.selector === context.selector && selected.html === context.html)
    if (!alreadyAttached && selectedElementsRef.current.length >= 12) {
      appMessage.warning('最多引用 12 个元素，请先移除其他引用')
      return
    }
    onAttachSelectedBlocksRef.current([context])
    closeSvgImagePicker()
    appMessage.success('已加入这张 SVG 图片，之前的引用已保留')
  }

  const updateBlockToolbarPosition = () => {
    const iframe = iframeRef.current
    const shell = shellRef.current
    const block = activeBlockRef.current
    if (!iframe || !shell || !block?.isConnected) {
      setBlockToolbarPosition(null)
      return
    }
    const iframeBounds = iframe.getBoundingClientRect()
    const shellBounds = shell.getBoundingClientRect()
    const bounds = block.getBoundingClientRect()
    const toolbarHeight = blockToolbarRef.current?.offsetHeight || 38
    const blockTop = iframeBounds.top - shellBounds.top + shell.scrollTop + bounds.top
    const blockBottom = iframeBounds.top - shellBounds.top + shell.scrollTop + bounds.bottom
    const viewportTop = shell.scrollTop + 8
    const viewportBottom = shell.scrollTop + shell.clientHeight - 8
    const above = blockTop - toolbarHeight - 8
    const below = blockBottom + 8
    const top = above >= viewportTop || below > viewportBottom ? Math.max(viewportTop, above) : below
    const halfWidth = Math.min(190, Math.max(70, shell.clientWidth / 2 - 8))
    const left = Math.max(
      halfWidth,
      Math.min(
        shell.clientWidth - halfWidth,
        iframeBounds.left - shellBounds.left + shell.scrollLeft + bounds.left + bounds.width / 2,
      ),
    )
    setBlockToolbarPosition({ top, left })
  }

  const readBlockStyle = (blocks: HTMLElement[]) => {
    const document = iframeRef.current?.contentDocument
    const view = document?.defaultView
    if (!view || blocks.length === 0) {
      setBlockStyle(EMPTY_BLOCK_STYLE)
      return
    }
    const styles = blocks.map((block) => view.getComputedStyle(block))
    const pixel = (value: string) => {
      const parsed = Number.parseFloat(value)
      return Number.isFinite(parsed) ? Math.round(parsed) : null
    }
    const uniformPixel = (style: CSSStyleDeclaration, properties: string[]) => {
      const values = properties.map((property) => pixel(style.getPropertyValue(property)))
      return values.every((value) => value !== null && value === values[0]) ? values[0] : null
    }
    const background = commonValue(styles.map((style) => {
      const value = style.backgroundColor
      return value === 'transparent' || value === 'rgba(0, 0, 0, 0)' ? '' : value
    }))
    const fontFamily = commonValue(styles.map((style) => toolbarFontValue(style.fontFamily)))
    const lineHeight = commonValue(styles.map(toolbarLineHeight))
    const alignment = commonValue(styles.map((style) => toolbarAlignment(style.textAlign)))
    setBlockStyle({
      alignment: alignment ?? MIXED_VALUE,
      background: background || null,
      borderRadius: commonValue(styles.map((style) => uniformPixel(style, ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius']))),
      borderWidth: commonValue(styles.map((style) => uniformPixel(style, ['border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width']))),
      color: commonValue(styles.map((style) => style.color)),
      fontFamily: fontFamily ?? MIXED_VALUE,
      fontSize: commonValue(styles.map((style) => pixel(style.fontSize))),
      lineHeight: lineHeight ?? MIXED_VALUE,
      margin: commonValue(styles.map((style) => uniformPixel(style, ['margin-top', 'margin-right', 'margin-bottom', 'margin-left']))),
      padding: commonValue(styles.map((style) => uniformPixel(style, ['padding-top', 'padding-right', 'padding-bottom', 'padding-left']))),
      textIndent: commonValue(styles.map(toolbarTextIndent)),
    })
  }

  const setBlockSelection = (blocks: HTMLElement[], activeBlock: HTMLElement | null = blocks.at(-1) ?? null) => {
    selectedBlocksRef.current.forEach((block) => block.classList.remove(BLOCK_EDITING_TRANSIENT_CLASS))
    const body = iframeRef.current?.contentDocument?.body
    const nextBlocks = body ? blocks.filter((block) => body.contains(block)) : []
    const ordered = sortBlocksInDocumentOrder(nextBlocks)
    ordered.forEach((block) => block.classList.add(BLOCK_EDITING_TRANSIENT_CLASS))
    selectedBlocksRef.current = ordered
    activeBlockRef.current = activeBlock && ordered.includes(activeBlock) ? activeBlock : ordered.at(-1) ?? null
    setBlockSelectionCount(ordered.length)
    setBlockSvgImageCount(collectSvgImageLayers(ordered).length)
    onImageApplicationTargetChangeRef.current(ordered.length ? 'block' : activeCaretBlockRef.current?.isConnected ? 'caret' : null)
    if (ordered.length === 0) {
      setBlockToolbarPosition(null)
      setBlockStyle(EMPTY_BLOCK_STYLE)
      return
    }
    readBlockStyle(ordered)
    updateBlockToolbarPosition()
  }

  const clearBlockSelection = () => {
    selectedBlocksRef.current.forEach((block) => block.classList.remove(BLOCK_EDITING_TRANSIENT_CLASS))
    selectedBlocksRef.current = []
    activeBlockRef.current = null
    setBlockSelectionCount(0)
    setBlockSvgImageCount(0)
    setBlockToolbarPosition(null)
    setBlockStyle(EMPTY_BLOCK_STYLE)
    onImageApplicationTargetChangeRef.current(activeCaretBlockRef.current?.isConnected ? 'caret' : null)
  }

  const changeMobileEditTarget = (target: MobileEditTarget) => {
    if (!compactRef.current || mobileEditTargetRef.current === target) return
    clearBlockSelection()
    removeImageAction()
    iframeRef.current?.contentDocument?.defaultView?.getSelection()?.removeAllRanges()
    textSelectionRangeRef.current = null
    setTextToolbarPosition(null)
    onCaretAvailabilityChangeRef.current(false)
    onCaretTargetChangeRef.current(null)
    mobileEditTargetRef.current = target
    mobileBlockMultiSelectRef.current = false
    mobileEditorPanelRef.current = null
    setMobileEditTarget(target)
    setMobileBlockMultiSelect(false)
    setMobileEditorPanel(null)
    updateEditingState()
  }

  const finishMobileBlockEditing = () => {
    clearBlockSelection()
    changeMobileEditTarget('text')
  }

  const closeMobileEditorPanel = () => {
    if (mobileEditorPanelRef.current === 'image-actions') removeImageAction()
    mobileEditorPanelRef.current = null
    setMobileEditorPanel(null)
  }

  const openMobileEditorPanel = (panel: Exclude<MobileEditorPanel, null>) => {
    mobileEditorPanelRef.current = panel
    setMobileEditorPanel(panel)
  }

  const removeBlockHandle = () => {
    if (blockHandleTimerRef.current) clearTimeout(blockHandleTimerRef.current)
    blockHandleTimerRef.current = null
    hoveredBlockRef.current?.classList.remove(BLOCK_HOVER_TRANSIENT_CLASS)
    blockHandleRef.current?.remove()
    blockHandleRef.current = null
    hoveredBlockRef.current = null
  }

  const scheduleBlockHandleHide = () => {
    if (blockHandleTimerRef.current) clearTimeout(blockHandleTimerRef.current)
    blockHandleTimerRef.current = setTimeout(() => {
      blockHandleTimerRef.current = null
      // Some browsers report the short move from the iframe content to the
      // fixed handle as relatedTarget=null. Re-check the actual hover state so
      // that event does not remove a handle the pointer is already over.
      const handle = blockHandleRef.current
      const block = hoveredBlockRef.current
      if (handle?.matches(':hover') || block?.matches(':hover')) {
        scheduleBlockHandleHide()
        return
      }
      removeBlockHandle()
    }, BLOCK_HANDLE_HIDE_DELAY_MS)
  }

  const clearBlockDropIndicator = () => {
    blockDropIndicatorRef.current?.remove()
    blockDropIndicatorRef.current = null
  }

  const showBlockDropIndicator = (target: HTMLElement, before: boolean) => {
    const document = target.ownerDocument
    const bounds = target.getBoundingClientRect()
    let indicator = blockDropIndicatorRef.current
    if (!indicator || !indicator.isConnected) {
      indicator = document.createElement('div')
      indicator.dataset.previewBlockDropIndicator = 'true'
      indicator.className = 'ai-preview-block-drop-indicator'
      indicator.setAttribute('contenteditable', 'false')
      document.body.append(indicator)
      blockDropIndicatorRef.current = indicator
    }
    indicator.style.left = `${Math.max(4, Math.round(bounds.left))}px`
    indicator.style.top = `${Math.round((before ? bounds.top : bounds.bottom) - 1)}px`
    indicator.style.width = `${Math.max(16, Math.round(bounds.width))}px`
  }

  const showBlockHandle = (block: HTMLElement) => {
    if (modeRef.current !== 'edit' || !block.isConnected) return
    const document = block.ownerDocument
    if (blockHandleTimerRef.current) clearTimeout(blockHandleTimerRef.current)
    blockHandleTimerRef.current = null
    let handle = blockHandleRef.current
    if (!handle || !handle.isConnected) {
      handle = document.createElement('button')
      handle.type = 'button'
      handle.dataset.previewBlockHandle = 'true'
      handle.className = 'ai-preview-block-handle'
      handle.setAttribute('contenteditable', 'false')
      handle.setAttribute('aria-label', '拖动块')
      handle.title = '拖动块调整顺序'
      handle.textContent = '::'
      handle.addEventListener('pointerdown', (event) => {
        const target = hoveredBlockRef.current
        if (target) beginBlockDrag(event, target)
      })
      handle.addEventListener('pointerenter', () => {
        if (blockHandleTimerRef.current) clearTimeout(blockHandleTimerRef.current)
      })
      handle.addEventListener('pointerleave', scheduleBlockHandleHide)
      document.body.append(handle)
      blockHandleRef.current = handle
    }
    if (hoveredBlockRef.current !== block) {
      hoveredBlockRef.current?.classList.remove(BLOCK_HOVER_TRANSIENT_CLASS)
      block.classList.add(BLOCK_HOVER_TRANSIENT_CLASS)
    }
    const bounds = block.getBoundingClientRect()
    // Keep the handle flush to the left edge & slightly compact so it does not cover body text's first character.
    const handleLeft = bounds.left >= 24 ? Math.round(bounds.left - 22) : 0
    handle.style.width = bounds.left >= 24 ? '18px' : '11px'
    handle.style.left = `${handleLeft}px`
    handle.style.top = `${Math.max(4, Math.round(bounds.top + Math.min(8, Math.max(0, bounds.height / 2 - 14))))}px`
    hoveredBlockRef.current = block
  }

  const selectEditableBlock = (
    block: HTMLElement,
    event?: Pick<PointerEvent, 'ctrlKey' | 'metaKey' | 'shiftKey'>,
    change: 'replace' | 'toggle' | null = null,
  ) => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body || !body.contains(block)) return
    const current = selectedBlocks(body)
    const toggling = change === 'toggle' || Boolean(event?.ctrlKey || event?.metaKey)
    if (event?.shiftKey && activeBlockRef.current?.parentElement === block.parentElement && block.parentElement) {
      const candidates = Array.from(block.parentElement.children).filter((node): node is HTMLElement => (
        node.nodeType === 1 && findEditableBlock(node as HTMLElement, body) === node
      ))
      const start = candidates.indexOf(activeBlockRef.current)
      const end = candidates.indexOf(block)
      if (start >= 0 && end >= 0) {
        setBlockSelection(candidates.slice(Math.min(start, end), Math.max(start, end) + 1), block)
        return
      }
    }
    if (toggling) {
      const next = nextBlockSelection(current, block, 'toggle')
      setBlockSelection(next, next.includes(block) ? block : next.at(-1) ?? null)
      return
    }
    setBlockSelection(nextBlockSelection(current, block, 'replace'), block)
  }

  const commitBlockMutation = (mutate: (blocks: HTMLElement[], body: HTMLElement) => HTMLElement[] | null) => {
    if (modeRef.current !== 'edit') return
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    const blocks = selectedBlocks(body)
    if (blocks.length === 0) return
    const previousHtml = serialiseBody(body)
    const nextSelection = mutate(blocks, body)
    if (!nextSelection || serialiseBody(body) === previousHtml) return
    recordEditChange(previousHtml)
    emitCurrentHtmlChange()
    syncHeight()
    setBlockSelection(nextSelection)
  }

  const selectionCanReorder = (blocks: HTMLElement[]) => (
    blocks.length > 0 && areConsecutiveSiblingBlocks(blocks) && !blocks.some(isInsideTableCell)
  )

  const moveSelectedBlocks = (direction: 'up' | 'down') => {
    commitBlockMutation((blocks) => {
      if (!selectionCanReorder(blocks)) return null
      const parent = blocks[0].parentElement
      if (!parent) return null
      const ordered = sortBlocksInDocumentOrder(blocks)
      const boundary = direction === 'up' ? ordered[0].previousElementSibling : ordered.at(-1)?.nextElementSibling ?? null
      if (!boundary || ordered.includes(boundary as HTMLElement)) return null
      const fragment = parent.ownerDocument.createDocumentFragment()
      ordered.forEach((block) => fragment.append(block))
      if (direction === 'up') parent.insertBefore(fragment, boundary)
      else parent.insertBefore(fragment, boundary.nextSibling)
      return ordered
    })
  }

  const selectParentEditableBlock = () => {
    const body = iframeRef.current?.contentDocument?.body
    const current = activeBlockRef.current
    if (!body || !current || !current.parentElement || current.parentElement === body) return
    let candidate: HTMLElement | null = current.parentElement
    while (candidate && candidate !== body) {
      if (candidate.matches('section, article, figure, table, ul, ol, blockquote, div')) {
        setBlockSelection([candidate], candidate)
        return
      }
      candidate = candidate.parentElement
    }
  }

  const duplicateSelectedBlocks = () => {
    commitBlockMutation((blocks) => {
      const ordered = sortBlocksInDocumentOrder(blocks)
      const parent = ordered[0]?.parentElement
      if (!parent || ordered.some((block) => block.parentElement !== parent)) return null
      const copies = ordered.map((block) => {
        const cloned = cleanClone(block)
        cloned.removeAttribute('id')
        cloned.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
        return cloned
      })
      const after = ordered.at(-1)?.nextSibling ?? null
      const fragment = parent.ownerDocument.createDocumentFragment()
      copies.forEach((copy) => fragment.append(copy))
      parent.insertBefore(fragment, after)
      return copies
    })
  }

  const deleteSelectedBlocks = () => {
    commitBlockMutation((blocks, body) => {
      blocks.forEach((block) => block.remove())
      if (!Array.from(body.children).some((node) => !node.hasAttribute(BLOCK_HANDLE_ATTRIBUTE))) {
        const paragraph = body.ownerDocument.createElement('p')
        paragraph.append(body.ownerDocument.createElement('br'))
        body.append(paragraph)
        return [paragraph]
      }
      return []
    })
  }

  const insertAdjacentParagraph = (direction: 'before' | 'after') => {
    commitBlockMutation((blocks) => {
      if (!selectionCanReorder(blocks)) return null
      const ordered = sortBlocksInDocumentOrder(blocks)
      const parent = ordered[0].parentElement
      if (!parent) return null
      const paragraph = parent.ownerDocument.createElement('p')
      paragraph.append(parent.ownerDocument.createElement('br'))
      const reference = direction === 'before' ? ordered[0] : ordered.at(-1)?.nextSibling ?? null
      parent.insertBefore(paragraph, reference)
      return [paragraph]
    })
  }

  const applySelectedBlockStyle = (property: string, value: string) => {
    commitBlockMutation((blocks) => {
      blocks.forEach((block) => block.style.setProperty(property, value))
      return blocks
    })
  }

  const applySelectedBlockBorderWidth = (width: number) => {
    commitBlockMutation((blocks) => {
      blocks.forEach((block) => {
        block.style.borderWidth = `${width}px`
        if (width > 0 && !block.style.borderStyle) block.style.borderStyle = 'solid'
        if (width > 0 && !block.style.borderColor) block.style.borderColor = '#d9d9d9'
      })
      return blocks
    })
  }

  const attachSelectedBlocksToAi = () => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    const contexts = selectedBlocks(body).map((block) => selectionContext(block, body))
    if (contexts.length) onAttachSelectedBlocksRef.current(contexts)
  }

  const collectSelectedBlocks = () => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    const html = selectedBlocks(body).map((block) => cleanClone(block).outerHTML).join('')
    if (html) onCollectTemplateHtmlRef.current(html)
  }

  const collectImage = (image: HTMLImageElement) => {
    const body = image.ownerDocument.body
    if (!body || !body.contains(image)) return
    const link = image.closest('a')
    const source = link && body.contains(link) ? link : image
    onCollectTemplateHtmlRef.current(cleanClone(source).outerHTML)
  }

  const beginBlockDrag = (event: PointerEvent, block: HTMLElement) => {
    if (modeRef.current !== 'edit') return
    event.preventDefault()
    event.stopPropagation()
    selectEditableBlock(block, event)
    const document = block.ownerDocument
    const body = document.body
    const movingBlocks = selectedBlocks(body)
    if (!selectionCanReorder(movingBlocks)) return
    blockDragCleanupRef.current?.()
    const origin = { x: event.clientX, y: event.clientY }
    let dragging = false
    let drop: { before: boolean; target: HTMLElement } | null = null
    const onMove = (moveEvent: PointerEvent) => {
      if (!dragging && Math.hypot(moveEvent.clientX - origin.x, moveEvent.clientY - origin.y) < 5) return
      dragging = true
      const rawTarget = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)
      const target = rawTarget && rawTarget.nodeType === Node.ELEMENT_NODE
        ? findEditableBlock(rawTarget as HTMLElement, body)
        : null
      if (!target || target.parentElement !== movingBlocks[0].parentElement || movingBlocks.includes(target) || isInsideTableCell(target)) {
        drop = null
        clearBlockDropIndicator()
        return
      }
      const bounds = target.getBoundingClientRect()
      drop = { target, before: moveEvent.clientY < bounds.top + bounds.height / 2 }
      showBlockDropIndicator(target, drop.before)
    }
    const finish = () => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', finish)
      document.removeEventListener('pointercancel', finish)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      window.removeEventListener('blur', finish)
      blockDragCleanupRef.current = null
      clearBlockDropIndicator()
      if (!dragging || !drop) return
      commitBlockMutation((blocks) => {
        if (!selectionCanReorder(blocks) || !blocks.includes(block) || drop === null) return null
        const ordered = sortBlocksInDocumentOrder(blocks)
        const parent = ordered[0].parentElement
        if (!parent || drop.target.parentElement !== parent) return null
        const reference = drop.before ? drop.target : drop.target.nextSibling
        if (reference && ordered.includes(reference as HTMLElement)) return null
        const fragment = parent.ownerDocument.createDocumentFragment()
        ordered.forEach((item) => fragment.append(item))
        parent.insertBefore(fragment, reference)
        return ordered
      })
    }
    blockDragCleanupRef.current = finish
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', finish)
    document.addEventListener('pointercancel', finish)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    window.addEventListener('blur', finish)
  }

  const notifyExternalImagesPasted = () => {
    if (!pendingExternalImagePasteRef.current) return
    pendingExternalImagePasteRef.current = false
    // onHtmlChange updates the parent's draft ref synchronously. Start
    // localization only after that snapshot is available to persistence.
    window.setTimeout(() => onExternalImagesPastedRef.current(), 0)
  }

  const emitCurrentHtmlChange = () => {
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    markLinksToOpenInNewWindow(body)
    // Pending pasted images use temporary blob URLs. They are visible in the
    // frame, but must not be persisted before their upload returns a real URL.
    const nextHtml = serialiseBodyForDraft(body)
    // 父组件以草稿作为输入时，标记 iframe 已渲染到同一版本，避免输入后被回写重置。
    renderedHtmlRef.current = nextHtml
    onHtmlChangeRef.current(nextHtml)
    notifyExternalImagesPasted()
  }

  const emitHtmlChange = () => {
    if (modeRef.current !== 'edit') return
    if (inputTimerRef.current) clearTimeout(inputTimerRef.current)
    inputTimerRef.current = setTimeout(() => {
      inputTimerRef.current = null
      emitCurrentHtmlChange()
    }, 180)
  }

  const updateTextToolbar = () => {
    if (modeRef.current !== 'edit') {
      textSelectionRangeRef.current = null
      setTextToolbarPosition(null)
      return
    }
    const iframe = iframeRef.current
    const shell = shellRef.current
    const document = iframe?.contentDocument
    const body = document?.body
    const selection = document?.defaultView?.getSelection()
    if (!iframe || !shell || !body || !selection?.rangeCount || selection.isCollapsed) {
      textSelectionRangeRef.current = null
      setTextToolbarPosition(null)
      return
    }
    const range = selection.getRangeAt(0)
    if (!body.contains(range.commonAncestorContainer)) {
      textSelectionRangeRef.current = null
      setTextToolbarPosition(null)
      return
    }
    const bounds = range.getBoundingClientRect()
    if (!bounds.width && !bounds.height) return
    const iframeBounds = iframe.getBoundingClientRect()
    const shellBounds = shell.getBoundingClientRect()
    const textSource = range.startContainer.nodeType === Node.ELEMENT_NODE
      ? range.startContainer as HTMLElement
      : range.startContainer.parentElement
    const paragraph = textSource?.closest<HTMLElement>(BLOCK_SELECTOR)
      ?? Array.from(body.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)).find((block) => range.intersectsNode(block))
    const computedStyle = textSource ? document.defaultView?.getComputedStyle(textSource) : null
    const textStyles: CSSStyleDeclaration[] = []
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if ((node.textContent ?? '').trim() && range.intersectsNode(node) && node.parentElement) {
        textStyles.push(document.defaultView?.getComputedStyle(node.parentElement) ?? computedStyle ?? document.defaultView!.getComputedStyle(body))
      }
    }
    if (textStyles.length === 0 && computedStyle) textStyles.push(computedStyle)
    const paragraphNodes = Array.from(body.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)).filter((block) => range.intersectsNode(block))
    if (paragraphNodes.length === 0 && paragraph) paragraphNodes.push(paragraph)
    const paragraphStyles = paragraphNodes.map((block) => document.defaultView?.getComputedStyle(block)).filter((style): style is CSSStyleDeclaration => Boolean(style))
    if (paragraphStyles.length === 0 && computedStyle) paragraphStyles.push(computedStyle)
    const fontFamily = commonValue(textStyles.map((style) => toolbarFontValue(style.fontFamily)))
    const color = commonValue(textStyles.map((style) => style.color))
    const fontSize = commonValue(textStyles.map((style) => Math.round(Number.parseFloat(style.fontSize))))
    const letterSpacing = commonValue(textStyles.map((style) => {
      const value = Number.parseFloat(style.letterSpacing)
      return Number.isFinite(value) ? Number(value.toFixed(1)) : 0
    }))
    const fontWeight = commonValue(textStyles.map((style) => style.fontWeight === 'bold' || Number.parseInt(style.fontWeight, 10) >= 600))
    const fontStyle = commonValue(textStyles.map((style) => style.fontStyle === 'italic'))
    const textDecoration = commonValue(textStyles.map((style) => style.textDecorationLine.includes('underline')))
    const lineHeight = commonValue(paragraphStyles.map((style) => toolbarLineHeight(style)))
    const textIndent = commonValue(paragraphStyles.map(toolbarTextIndent))
    const marginLeft = commonValue(paragraphStyles.map((style) => Math.round(Number.parseFloat(style.marginLeft))))
    const marginRight = commonValue(paragraphStyles.map((style) => Math.round(Number.parseFloat(style.marginRight))))
    const alignment = commonValue(paragraphStyles.map((style) => toolbarAlignment(style.textAlign)))
    setTextToolbarColor(color)
    setTextToolbarFontFamily(fontFamily ?? MIXED_VALUE)
    setTextToolbarFontSize(Number.isFinite(fontSize ?? Number.NaN) ? fontSize : null)
    setTextToolbarLetterSpacing(Number.isFinite(letterSpacing ?? Number.NaN) ? letterSpacing : null)
    setTextToolbarLineHeight(lineHeight ?? MIXED_VALUE)
    setTextToolbarTextIndent(Number.isFinite(textIndent ?? Number.NaN) ? textIndent : null)
    setTextToolbarMarginLeft(Number.isFinite(marginLeft ?? Number.NaN) ? marginLeft : null)
    setTextToolbarMarginRight(Number.isFinite(marginRight ?? Number.NaN) ? marginRight : null)
    setTextToolbarAlignment(alignment ?? MIXED_VALUE)
    setTextToolbarBold(fontWeight)
    setTextToolbarItalic(fontStyle)
    setTextToolbarUnderline(textDecoration)
    textSelectionRangeRef.current = range.cloneRange()
    pendingTextFormatRangeRef.current = null
    const toolbarHalfWidth = Math.min(200, Math.max(16, shell.clientWidth / 2 - 8))
    const selectionTop = iframeBounds.top - shellBounds.top + shell.scrollTop + bounds.top
    const selectionBottom = iframeBounds.top - shellBounds.top + shell.scrollTop + bounds.bottom
    const basePosition = {
      top: selectionBottom + TEXT_TOOLBAR_GAP,
      left: Math.max(toolbarHalfWidth, Math.min(shell.clientWidth - toolbarHalfWidth, iframeBounds.left - shellBounds.left + shell.scrollLeft + bounds.left + bounds.width / 2)),
    }
    textToolbarAnchorRef.current = { top: selectionTop, bottom: selectionBottom, left: basePosition.left }
    const hasCustomPosition = textToolbarOffsetRef.current.top !== 0 || textToolbarOffsetRef.current.left !== 0
    if (!hasCustomPosition) textToolbarBasePositionRef.current = basePosition
    const nextPosition = hasCustomPosition
      ? {
          top: textToolbarBasePositionRef.current.top + textToolbarOffsetRef.current.top,
          left: textToolbarBasePositionRef.current.left + textToolbarOffsetRef.current.left,
        }
      : basePosition
    setTextToolbarPosition({
      top: Math.max(8, nextPosition.top),
      left: Math.max(toolbarHalfWidth, Math.min(shell.clientWidth - toolbarHalfWidth, nextPosition.left)),
    })
  }

  const nodeSelectionId = (node: Node) => {
    let id = selectionNodeIdsRef.current.get(node)
    if (!id) {
      id = nextSelectionNodeIdRef.current++
      selectionNodeIdsRef.current.set(node, id)
    }
    return id
  }

  const scheduleTextToolbarUpdate = () => {
    const document = iframeRef.current?.contentDocument
    const selection = document?.defaultView?.getSelection()
    if (!selection?.rangeCount || selection.isCollapsed) {
      // Opening a mobile formatting drawer, ColorPicker popover, or typing in a
      // toolbar numeric input moves focus out of the iframe. Keep the last real
      // text range until that control finishes so it still acts on the selection.
      if (compactRef.current && mobileEditorPanelRef.current === 'text-style' && textSelectionRangeRef.current) return
      if ((textColorPickerOpenRef.current || Boolean(textToolbarRef.current?.contains(window.document.activeElement))) && (pendingTextFormatRangeRef.current || textSelectionRangeRef.current)) return
      if (textToolbarTimerRef.current) clearTimeout(textToolbarTimerRef.current)
      textToolbarTimerRef.current = null
      textSelectionRangeRef.current = null
      setTextToolbarPosition(null)
      return
    }
    const range = selection.getRangeAt(0)
    const signature = `${nodeSelectionId(range.startContainer)}:${range.startOffset}-${nodeSelectionId(range.endContainer)}:${range.endOffset}`
    if (signature !== selectionSignatureRef.current) {
      selectionSignatureRef.current = signature
      textToolbarOffsetRef.current = { top: 0, left: 0 }
    }
    if (textToolbarTimerRef.current) clearTimeout(textToolbarTimerRef.current)
    textToolbarTimerRef.current = setTimeout(() => {
      textToolbarTimerRef.current = null
      updateTextToolbar()
    }, 180)
  }

  const beginTextToolbarDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const shell = shellRef.current
    const position = textToolbarPosition
    if (!shell || !position) return
    event.preventDefault()
    const origin = { x: event.clientX, y: event.clientY, top: position.top, left: position.left }
    const onMove = (moveEvent: PointerEvent) => {
      const toolbarHalfWidth = Math.min(200, Math.max(16, shell.clientWidth / 2 - 8))
      const next = {
        top: Math.max(8, Math.min(shell.scrollHeight - 8, origin.top + moveEvent.clientY - origin.y)),
        left: Math.max(toolbarHalfWidth, Math.min(shell.clientWidth - toolbarHalfWidth, origin.left + moveEvent.clientX - origin.x)),
      }
      textToolbarOffsetRef.current = {
        top: next.top - textToolbarBasePositionRef.current.top,
        left: next.left - textToolbarBasePositionRef.current.left,
      }
      setTextToolbarPosition(next)
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const preserveMobileTextSelection = (event: ReactPointerEvent<HTMLElement>) => {
    if (
      compactRef.current
      && mobileEditTargetRef.current === 'text'
      && textSelectionRangeRef.current
    ) event.preventDefault()
  }

  const preserveTextSelectionForFormatter = (event: { target: EventTarget | null; preventDefault: () => void }) => {
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    const selection = document?.defaultView?.getSelection()
    if (!body) return
    const selectedRange = selection?.rangeCount && !selection.isCollapsed
      ? selection.getRangeAt(0)
      : null
    const range = selectedRange && body.contains(selectedRange.commonAncestorContainer)
      ? selectedRange
      : textSelectionRangeRef.current
    if (!range || !body.contains(range.commonAncestorContainer)) return
    const savedRange = range.cloneRange()
    textSelectionRangeRef.current = savedRange
    pendingTextFormatRangeRef.current = savedRange.cloneRange()
    // Formatting controls live outside the iframe. Avoid letting button/trigger
    // focus collapse the article selection, while still allowing text/number
    // inputs inside the toolbar to receive keyboard focus.
    const target = event.target instanceof HTMLElement ? event.target : null
    if (!target?.closest('input, textarea')) {
      event.preventDefault()
    }
  }

  const applyTextCommand = (command: string, value?: string) => {
    if (modeRef.current !== 'edit') return
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    const range = pendingTextFormatRangeRef.current ?? textSelectionRangeRef.current
    if (!document || !body || !range || !body.contains(range.commonAncestorContainer)) {
      pendingTextFormatRangeRef.current = null
      return
    }
    const previousHtml = serialiseBody(body)
    const selectedLinks = command === 'foreColor'
      ? Array.from(body.querySelectorAll<HTMLAnchorElement>('a')).filter((link) => range.intersectsNode(link))
      : []
    const selection = document.defaultView?.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    body.focus()
    if (['foreColor', 'fontName', 'fontSize'].includes(command)) {
      document.execCommand('styleWithCSS', false, 'true')
    }
    const commandApplied = document.execCommand(command, false, value)
    // Native foreColor wraps the link in a colored span. A link's own default
    // color takes precedence over that inherited span color, so persist the
    // selected color on the anchor itself as well.
    if (command === 'foreColor' && value) {
      selectedLinks.forEach((link) => {
        link.style.color = value
      })
    }
    if (!commandApplied && selectedLinks.length === 0) {
      pendingTextFormatRangeRef.current = null
      return
    }
    pendingTextFormatRangeRef.current = null
    recordEditChange(previousHtml)
    emitCurrentHtmlChange()
    syncHeight()
    window.requestAnimationFrame(updateTextToolbar)
  }

  const applyBlockStyle = (property: 'textAlign' | 'lineHeight' | 'textIndent' | 'fontFamily' | 'fontSize' | 'letterSpacing' | 'marginLeft' | 'marginRight', value: string) => {
    if (modeRef.current !== 'edit') return
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    const range = textSelectionRangeRef.current
    if (!document || !body || !range || !body.contains(range.commonAncestorContainer)) return
    const previousHtml = serialiseBody(body)
    const blocks = Array.from(body.querySelectorAll<HTMLElement>(BLOCK_SELECTOR))
      .filter((block) => range.intersectsNode(block))
    const targets = blocks.length > 0
      ? blocks
      : [range.startContainer.parentElement?.closest<HTMLElement>(BLOCK_SELECTOR)].filter(Boolean) as HTMLElement[]
    if (targets.length === 0) return
    targets.forEach((target) => { target.style[property] = value })
    recordEditChange(previousHtml)
    emitCurrentHtmlChange()
    syncHeight()
    window.requestAnimationFrame(updateTextToolbar)
  }

  const commitPendingTextColor = () => {
    const body = iframeRef.current?.contentDocument?.body
    const snapshot = textColorUndoSnapshotRef.current
    textColorUndoSnapshotRef.current = null
    if (!body || snapshot === null) return
    if (serialiseBody(body) === snapshot) return
    recordEditChange(snapshot)
    emitCurrentHtmlChange()
    syncHeight()
  }

  const applyTextColor = (color: string, commit: boolean) => {
    if (modeRef.current !== 'edit' || !color) return
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    const range = pendingTextFormatRangeRef.current ?? textSelectionRangeRef.current
    if (!document || !body || !range || range.collapsed || !body.contains(range.commonAncestorContainer)) {
      if (commit) commitPendingTextColor()
      return
    }
    if (textColorUndoSnapshotRef.current === null) {
      textColorUndoSnapshotRef.current = serialiseBody(body)
    }

    const applyColorToDescendants = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>('[style], a, font').forEach((el) => {
        if (el.tagName === 'FONT') el.removeAttribute('color')
        if (el.tagName === 'A' || el.style.color) el.style.color = color
      })
    }

    const ancestor = range.commonAncestorContainer
    const directSpan = ancestor.nodeType === Node.ELEMENT_NODE && (ancestor as HTMLElement).tagName === 'SPAN'
      ? (ancestor as HTMLElement)
      : ancestor.nodeType === Node.TEXT_NODE && ancestor.parentElement?.tagName === 'SPAN'
        ? ancestor.parentElement
        : null

    let nextRange: Range | null = null
    if (
      directSpan
      && body.contains(directSpan)
      && directSpan.style.length === 1
      && Boolean(directSpan.style.color)
      && range.toString() === (directSpan.textContent ?? '')
    ) {
      directSpan.style.color = color
      applyColorToDescendants(directSpan)
      nextRange = document.createRange()
      nextRange.selectNodeContents(directSpan)
    } else {
      const startBlock = (range.startContainer.nodeType === Node.ELEMENT_NODE
        ? (range.startContainer as HTMLElement)
        : range.startContainer.parentElement)?.closest<HTMLElement>(BLOCK_SELECTOR)
      const endBlock = (range.endContainer.nodeType === Node.ELEMENT_NODE
        ? (range.endContainer as HTMLElement)
        : range.endContainer.parentElement)?.closest<HTMLElement>(BLOCK_SELECTOR)

      if (startBlock && endBlock && startBlock === endBlock) {
        const fragment = range.extractContents()
        applyColorToDescendants(fragment)
        const onlyEl = fragment.childNodes.length === 1 && fragment.firstChild?.nodeType === Node.ELEMENT_NODE
          ? (fragment.firstChild as HTMLElement)
          : null
        let targetNode: HTMLElement
        if (onlyEl && onlyEl.tagName === 'SPAN' && onlyEl.style.length <= 1 && (!onlyEl.style.length || Boolean(onlyEl.style.color))) {
          onlyEl.style.color = color
          targetNode = onlyEl
        } else {
          const span = document.createElement('span')
          span.style.color = color
          span.append(fragment)
          targetNode = span
        }
        range.insertNode(targetNode)
        nextRange = document.createRange()
        nextRange.selectNodeContents(targetNode)
      } else {
        const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT)
        const textNodes: Text[] = []
        let current = walker.nextNode()
        while (current) {
          if (current.nodeType === Node.TEXT_NODE && range.intersectsNode(current) && (current.nodeValue ?? '').length > 0) {
            textNodes.push(current as Text)
          }
          current = walker.nextNode()
        }
        const coloredNodes: Node[] = []
        for (const textNode of textNodes) {
          const rawLength = textNode.nodeValue?.length ?? 0
          const startOffset = textNode === range.startContainer ? range.startOffset : 0
          const endOffset = textNode === range.endContainer ? range.endOffset : rawLength
          if (endOffset <= startOffset) continue
          const sliceText = (textNode.nodeValue ?? '').slice(startOffset, endOffset)
          if (!sliceText.trim() && textNodes.length > 1) continue
          const parent = textNode.parentElement
          if (
            startOffset === 0
            && endOffset === rawLength
            && parent
            && parent.tagName === 'SPAN'
            && parent.childNodes.length === 1
            && parent.style.length === 1
            && Boolean(parent.style.color)
          ) {
            parent.style.color = color
            coloredNodes.push(parent)
            continue
          }
          const subRange = document.createRange()
          subRange.setStart(textNode, startOffset)
          subRange.setEnd(textNode, endOffset)
          const span = document.createElement('span')
          span.style.color = color
          span.append(subRange.extractContents())
          subRange.insertNode(span)
          const link = span.closest('a')
          if (link && body.contains(link) && range.intersectsNode(link)) {
            link.style.color = color
          }
          coloredNodes.push(span)
        }
        if (coloredNodes.length > 0) {
          nextRange = document.createRange()
          nextRange.setStartBefore(coloredNodes[0])
          nextRange.setEndAfter(coloredNodes[coloredNodes.length - 1])
        }
      }
    }

    if (nextRange) {
      const cloned = nextRange.cloneRange()
      textSelectionRangeRef.current = cloned
      pendingTextFormatRangeRef.current = cloned.cloneRange()
      const selection = document.defaultView?.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(nextRange)
    }

    if (commit) {
      commitPendingTextColor()
    }
  }

  const commitPendingBlockColor = () => {
    const body = iframeRef.current?.contentDocument?.body
    const snapshot = blockColorUndoSnapshotRef.current
    blockColorUndoSnapshotRef.current = null
    if (!body || snapshot === null) return
    if (serialiseBody(body) === snapshot) return
    recordEditChange(snapshot)
    emitCurrentHtmlChange()
    syncHeight()
  }

  const previewSelectedBlockColor = (property: 'color' | 'background-color', value: string, commit: boolean) => {
    if (modeRef.current !== 'edit') return
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    const blocks = selectedBlocks(body)
    if (blocks.length === 0) return
    if (blockColorUndoSnapshotRef.current === null) {
      blockColorUndoSnapshotRef.current = serialiseBody(body)
    }
    blocks.forEach((block) => {
      block.style.setProperty(property, value)
      if (property === 'color') {
        block.querySelectorAll<HTMLElement>('[style], a, font').forEach((el) => {
          if (el.tagName === 'FONT') el.removeAttribute('color')
          if (el.tagName === 'A' || el.style.color) el.style.color = value
        })
      }
    })
    if (commit) {
      commitPendingBlockColor()
      setBlockSelection(blocks)
    }
  }

  const applyTextStyle = (property: 'fontFamily' | 'fontSize' | 'letterSpacing', value: string) => {
    if (modeRef.current !== 'edit') return
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    const range = textSelectionRangeRef.current
    if (!document || !body || !range || !body.contains(range.commonAncestorContainer)) return
    const startBlock = range.startContainer.parentElement?.closest<HTMLElement>(BLOCK_SELECTOR)
    const endBlock = range.endContainer.parentElement?.closest<HTMLElement>(BLOCK_SELECTOR)
    if (!startBlock || !endBlock || startBlock !== endBlock) {
      applyBlockStyle(property, value)
      return
    }
    const previousHtml = serialiseBody(body)
    const fragment = range.extractContents()
    const span = document.createElement('span')
    span.style[property] = value
    span.append(fragment)
    range.insertNode(span)
    const selection = document.defaultView?.getSelection()
    const nextRange = document.createRange()
    nextRange.selectNodeContents(span)
    selection?.removeAllRanges()
    selection?.addRange(nextRange)
    textSelectionRangeRef.current = nextRange.cloneRange()
    recordEditChange(previousHtml)
    emitCurrentHtmlChange()
    syncHeight()
    window.requestAnimationFrame(updateTextToolbar)
  }

  const applySelectedImageStyle = (mutate: (img: HTMLImageElement) => void) => {
    const image = activeImageRef.current
    const body = iframeRef.current?.contentDocument?.body
    if (!image || !body || !body.contains(image) || modeRef.current !== 'edit') return
    const previousHtml = serialiseBodyForDraft(body)
    mutate(image)
    setSelectedImageFormat(readSelectedImageFormat(image))
    recordEditChange(previousHtml)
    emitCurrentHtmlChange()
    syncHeight()
    window.requestAnimationFrame(() => {
      if (activeImageRef.current === image && image.isConnected && modeRef.current === 'edit') {
        openImageAction(image)
      }
    })
  }

  const removeImageAction = () => {
    setHasSelectedImageState(false)
    setSelectedImageFormat(null)
    activeImageRef.current?.classList.remove('ai-preview-image-selected')
    imageActionRef.current?.remove()
    imageActionRef.current = null
    activeImageRef.current = null
    onActiveImageChangeRef.current(null)
    onImageApplicationTargetChangeRef.current(
      activeBlockRef.current?.isConnected ? 'block' : activeCaretBlockRef.current?.isConnected ? 'caret' : null,
    )
    if (mobileEditorPanelRef.current === 'image-actions') {
      mobileEditorPanelRef.current = null
      setMobileEditorPanel(null)
    }
  }

  const deleteImage = (image: HTMLImageElement): boolean => {
    const body = image.ownerDocument.body
    if (modeRef.current !== 'edit' || !body || !body.contains(image)) return false
    const previousHtml = serialiseBody(body)
    const link = image.closest('a')
    image.remove()
    if (link && !link.textContent?.trim() && link.children.length === 0) link.remove()
    removeImageAction()
    recordEditChange(previousHtml)
    const nextHtml = serialiseBodyForDraft(body)
    renderedHtmlRef.current = nextHtml
    onHtmlChangeRef.current(nextHtml)
    syncHeight()
    return true
  }

  const openAiImageAction = (mode: 'generate' | 'edit', image: HTMLImageElement) => {
    const body = image.ownerDocument.body
    if (!body || !body.contains(image)) return
    const sourceUrl = image.getAttribute('src')?.trim() || ''
    const imageIndex = Array.from(body.querySelectorAll('img')).indexOf(image)
    if (!sourceUrl || imageIndex < 0) {
      message.error('找不到当前图片，无法发起 AI 操作')
      return
    }
    removeImageAction()
    onAiImageActionRef.current(mode, {
      sourceUrl,
      imageIndex,
      alt: image.getAttribute('alt')?.trim() || '',
    })
  }

  const openImageAction = (image: HTMLImageElement) => {
    const document = image.ownerDocument
    if (!document.body) return
    removeImageAction()
    if (compactRef.current) {
      image.classList.add('ai-preview-image-selected')
      activeImageRef.current = image
      const sourceUrl = image.getAttribute('src')?.trim() || ''
      const imageIndex = Array.from(document.body.querySelectorAll('img')).indexOf(image)
      if (sourceUrl && imageIndex >= 0) onActiveImageChangeRef.current({ sourceUrl, imageIndex, alt: image.getAttribute('alt')?.trim() || '' })
      onImageApplicationTargetChangeRef.current('image')
      openMobileEditorPanel('image-actions')
      return
    }
    const imageBounds = image.getBoundingClientRect()
    const actions = document.createElement('div')
    actions.className = 'ai-preview-image-actions'
    actions.dataset.previewImageAction = 'true'
    actions.setAttribute('contenteditable', 'false')
    Object.assign(actions.style, {
      position: 'fixed',
      zIndex: '2147483647',
      height: 'auto',
    })
    const createActionButton = (label: string, title: string, variant: 'ai' | 'default' | 'danger' = 'default') => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = `ai-preview-image-action${variant === 'ai' ? ' ai-preview-image-action--ai' : ''}${variant === 'danger' ? ' ai-preview-image-action--danger' : ''}`
      button.textContent = label
      button.title = title
      button.setAttribute('aria-label', title)
      return button
    }
    const aiReplaceButton = createActionButton('AI 换图', '使用 AI 重新生成当前图片', 'ai')
    aiReplaceButton.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      openAiImageAction('generate', image)
    })
    const aiEditButton = createActionButton('AI 编辑', '使用 AI 编辑当前图片', 'ai')
    aiEditButton.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      openAiImageAction('edit', image)
    })
    const replaceButton = createActionButton('替换', '替换图片')
    replaceButton.dataset.previewImageReplace = 'true'
    replaceButton.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      imageInputModeRef.current = 'replace'
      imageInputRef.current?.click()
    })
    const cropButton = createActionButton('裁剪', '裁剪图片')
    cropButton.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      openImageCrop(image)
    })
    const deleteButton = createActionButton('删除', '删除图片', 'danger')
    deleteButton.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      deleteImage(image)
    })
    const collectButton = createActionButton('收藏', '收藏到组件库')
    collectButton.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      collectImage(image)
    })
    actions.append(aiReplaceButton, aiEditButton, replaceButton, cropButton, deleteButton, collectButton)
    document.body.append(actions)
    const actionBounds = actions.getBoundingClientRect()
    const viewportWidth = document.documentElement.clientWidth || document.body.clientWidth
    const viewportHeight = document.documentElement.clientHeight || document.body.clientHeight
    const maxLeft = Math.max(8, viewportWidth - actionBounds.width - 8)
    const maxTop = Math.max(8, viewportHeight - actionBounds.height - 8)
    const preferredLeft = imageBounds.right - actionBounds.width - 6
    const preferredTop = imageBounds.top + 8
    actions.style.left = `${Math.max(8, Math.min(maxLeft, preferredLeft))}px`
    actions.style.top = `${Math.max(8, Math.min(maxTop, preferredTop))}px`
    image.classList.add('ai-preview-image-selected')
    activeImageRef.current = image
    setHasSelectedImageState(true)
    setSelectedImageFormat(readSelectedImageFormat(image))
    imageActionRef.current = actions
    const sourceUrl = image.getAttribute('src')?.trim() || ''
    const imageIndex = Array.from(document.body.querySelectorAll('img')).indexOf(image)
    if (sourceUrl && imageIndex >= 0) onActiveImageChangeRef.current({ sourceUrl, imageIndex, alt: image.getAttribute('alt')?.trim() || '' })
    onImageApplicationTargetChangeRef.current('image')
  }

  const openImagePickerForReplacement = () => {
    if (modeRef.current !== 'edit' || uploadingImageRef.current || !activeImageRef.current?.isConnected) return
    imageInputModeRef.current = 'replace'
    imageInputRef.current?.click()
  }

  const openImageCrop = async (image: HTMLImageElement) => {
    if (cropSourceLoadingRef.current || croppingImage) return
    const source = image.dataset.cropSource || image.currentSrc || image.src
    if (!source) {
      message.error('找不到图片原图，无法裁剪')
      return
    }
    cropSourceLoadingRef.current = true
    const closeLoading = message.loading({ content: '正在加载原图…', key: 'image-crop-source', duration: 0 })
    try {
      const sourceBlob = await readCropSource(source)
      if (!image.isConnected) return
      cropTargetRef.current = image
      setImageCropSession({
        source,
        sourceBlob,
        initialRect: parseCropRect(image.dataset.cropRect),
        initialRotationDegrees: normalizeImageRotationDegrees(Number(image.dataset.cropRotation)),
        hasExistingCrop: Boolean(image.dataset.cropSource),
      })
      removeImageAction()
    } catch (error) {
      const detail = error instanceof ImageCropError ? error.message : '无法读取原图或旋转图片，请确认图片地址允许跨域读取'
      message.error(detail)
    } finally {
      cropSourceLoadingRef.current = false
      closeLoading()
    }
  }

  const commitImageMutation = (target: HTMLImageElement, previousHtml: string) => {
    const body = target.ownerDocument.body
    recordEditChange(previousHtml)
    const nextHtml = serialiseBodyForDraft(body)
    renderedHtmlRef.current = nextHtml
    onHtmlChangeRef.current(nextHtml)
    syncHeight()
  }

  const resetImageCrop = () => {
    const session = imageCropSession
    const target = cropTargetRef.current
    if (!session || !target?.isConnected || !target.ownerDocument.body) return
    const previousHtml = serialiseBody(target.ownerDocument.body)
    target.src = session.source
    target.removeAttribute('data-crop-source')
    target.removeAttribute('data-crop-rect')
    target.removeAttribute('data-crop-rotation')
    target.addEventListener('load', syncHeight, { once: true })
    commitImageMutation(target, previousHtml)
    setImageCropSession(null)
    cropTargetRef.current = null
    removeImageAction()
  }

  const applyImageCrop = async (rect: CropRect, rotationDegrees: number) => {
    const session = imageCropSession
    const target = cropTargetRef.current
    if (!session || !target?.isConnected || !target.ownerDocument.body) {
      message.error('图片已发生变化，请重新选择裁剪')
      setImageCropSession(null)
      return
    }
    const rotation = normalizeImageRotationDegrees(rotationDegrees)
    if (isFullCropRect(rect) && rotation === 0) {
      if (session.hasExistingCrop) resetImageCrop()
      else setImageCropSession(null)
      return
    }

    setCroppingImage(true)
    try {
      const croppedBlob = await cropImageBlob(session.sourceBlob, rect, rotation)
      const contentType = croppedBlob.type || 'image/png'
      const filename = contentType === 'image/jpeg' ? 'cropped-image.jpg' : 'cropped-image.png'
      const file = new File([croppedBlob], filename, { type: contentType })
      const url = await onUploadImageRef.current(file)
      if (!target.isConnected || !target.ownerDocument.body) throw new ImageCropError('图片已发生变化，请重新选择裁剪')
      const previousHtml = serialiseBody(target.ownerDocument.body)
      target.src = url
      target.removeAttribute('data-preview-upload-id')
      target.dataset.cropSource = session.source
      target.dataset.cropRect = serializeCropRect(rect)
      if (rotation) target.dataset.cropRotation = String(rotation)
      else target.removeAttribute('data-crop-rotation')
      target.removeAttribute('srcset')
      target.removeAttribute('sizes')
      target.addEventListener('load', syncHeight, { once: true })
      commitImageMutation(target, previousHtml)
      setImageCropSession(null)
      cropTargetRef.current = null
      removeImageAction()
      target.ownerDocument.defaultView?.focus()
      message.success('图片裁剪已应用')
    } catch (error) {
      const detail = error instanceof ImageCropError ? error.message : '无法读取原图或上传裁剪图片，请确认图片地址允许跨域读取'
      message.error(detail)
    } finally {
      setCroppingImage(false)
    }
  }

  const captureCaretRange = (): Range | null => {
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    const selection = document?.defaultView?.getSelection()
    if (!body || !selection?.rangeCount) return null
    const range = selection.getRangeAt(0)
    return body.contains(range.commonAncestorContainer) ? range.cloneRange() : null
  }

  const captureCollapsedCaretRange = (): Range | null => {
    if (modeRef.current !== 'edit') return null
    const range = captureCaretRange()
    return range?.collapsed ? range : null
  }

  const reportCaretAvailability = () => {
    const range = captureCollapsedCaretRange()
    onCaretAvailabilityChangeRef.current(Boolean(range))
    // Losing iframe focus (for example when the AI image modal opens) can
    // temporarily remove the native selection. Keep the last resolved block
    // until a new caret target, document revision, or mode change replaces it.
    if (!range) return
    const body = iframeRef.current?.contentDocument?.body
    if (!body) return
    const source = range.startContainer.nodeType === Node.ELEMENT_NODE
      ? range.startContainer as HTMLElement
      : range.startContainer.parentElement
    const block = source?.closest<HTMLElement>(BLOCK_SELECTOR)
      ?? Array.from(body.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)).find((candidate) => range.intersectsNode(candidate))
    if (block) {
      activeCaretBlockRef.current = block
      onCaretTargetChangeRef.current(selectionContext(block, body))
      if (!activeImageRef.current?.isConnected && !activeBlockRef.current?.isConnected) {
        onImageApplicationTargetChangeRef.current('caret')
      }
    }
  }

  const insertTemplateHtml = (templateHtml: string, placement: 'prepend' | 'append' | 'caret'): boolean => {
    ensureRenderedHtml()
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    if (!body || !templateHtml.trim()) return false
    const previousHtml = serialiseBody(body)
    const range = placement === 'caret' ? captureCollapsedCaretRange() : null
    if (placement === 'caret' && !range) return false

    const fragment = document.createRange().createContextualFragment(templateHtml)
    fragment.querySelectorAll<HTMLImageElement>('img[src]').forEach((image) => {
      const source = image.getAttribute('src')?.trim()
      if (/^https?:\/\//i.test(source ?? '')) image.setAttribute('referrerpolicy', 'no-referrer')
    })
    const lastNode = fragment.lastChild
    if (!lastNode) return false

    if (placement === 'caret' && range) {
      range.deleteContents()
      range.insertNode(fragment)
      const selection = document.defaultView?.getSelection()
      const after = document.createRange()
      after.setStartAfter(lastNode)
      after.collapse(true)
      selection?.removeAllRanges()
      selection?.addRange(after)
    } else {
      if (previousHtml.trim() === EMPTY_PREVIEW_HTML) body.innerHTML = ''
      if (placement === 'prepend') body.prepend(fragment)
      else body.append(fragment)
    }
    markLinksToOpenInNewWindow(body)
    recordEditChange(previousHtml)
    const nextHtml = serialiseBodyForDraft(body)
    renderedHtmlRef.current = nextHtml
    onHtmlChangeRef.current(nextHtml)
    syncHeight()
    reportCaretAvailability()
    return true
  }

  const insertUploadedImage = (file: File, range: Range | null, afterBlock: HTMLElement | null = null) => {
    if (modeRef.current !== 'edit') return
    const contentType = file.type.toLowerCase()
    const needsFilename = !file.name || !/\.(?:avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name)
    const uploadFile = ACCEPTED_IMAGE_TYPES.has(contentType) && needsFilename
      ? new File([file], `pasted-image.${extensionForImageType(contentType)}`, { type: contentType })
      : file
    const localUrl = URL.createObjectURL(uploadFile)
    const uploadId = `paste-${nextPendingImageUploadIdRef.current++}`
    pendingImageUploadsRef.current.set(uploadId, localUrl)

    try {
      const document = iframeRef.current?.contentDocument
      const body = document?.body
      if (!body || modeRef.current !== 'edit') {
        pendingImageUploadsRef.current.delete(uploadId)
        URL.revokeObjectURL(localUrl)
        return
      }

      const preInsertHtml = serialiseBodyForDraft(body)
      const image = document.createElement('img')
      image.src = localUrl
      image.alt = ''
      image.dataset.previewUploadId = uploadId
      image.style.display = 'block'
      image.style.maxWidth = '100%'
      image.style.height = 'auto'
      image.addEventListener('load', syncHeight, { once: true })
      if (range && body.contains(range.commonAncestorContainer)) {
        range.deleteContents()
        range.insertNode(image)
        const selection = document.defaultView?.getSelection()
        const afterImage = document.createRange()
        afterImage.setStartAfter(image)
        afterImage.collapse(true)
        selection?.removeAllRanges()
        selection?.addRange(afterImage)
      } else {
        const paragraph = document.createElement('p')
        paragraph.append(image)
        if (afterBlock?.isConnected && afterBlock.parentElement) {
          afterBlock.parentElement.insertBefore(paragraph, afterBlock.nextSibling)
        } else {
          body.append(paragraph)
        }
        setBlockSelection([paragraph], paragraph)
      }
      // Do not push temporary blob URL into Undo history; push the clean pre-insert snapshot once upload succeeds.
      renderedHtmlRef.current = serialiseBodyForDraft(body)
      syncHeight()
      void Promise.resolve()
        .then(() => onUploadImageRef.current(uploadFile))
        .then((url) => {
          const doc = iframeRef.current?.contentDocument
          const liveBody = doc?.body
          const pendingImage = liveBody?.querySelector<HTMLImageElement>(`img[data-preview-upload-id="${uploadId}"]`)
          if (!liveBody || !pendingImage) return

          pendingImage.src = url
          pendingImage.removeAttribute('data-preview-upload-id')
          pendingImage.addEventListener('load', syncHeight, { once: true })
          recordEditChange(preInsertHtml)
          const nextHtml = serialiseBodyForDraft(liveBody)
          renderedHtmlRef.current = nextHtml
          onHtmlChangeRef.current(nextHtml)
          syncHeight()
        })
        .catch(() => {
          const doc = iframeRef.current?.contentDocument
          const liveBody = doc?.body
          const pendingImage = liveBody?.querySelector<HTMLImageElement>(`img[data-preview-upload-id="${uploadId}"]`)
          if (liveBody && pendingImage) {
            pendingImage.remove()
            const nextHtml = serialiseBodyForDraft(liveBody)
            renderedHtmlRef.current = nextHtml
            onHtmlChangeRef.current(nextHtml)
            syncHeight()
          }
          appMessage.error('图片上传失败，请重试')
        })
        .finally(() => {
          const url = pendingImageUploadsRef.current.get(uploadId)
          pendingImageUploadsRef.current.delete(uploadId)
          if (url) URL.revokeObjectURL(url)
        })
      return
    } catch (error) {
      pendingImageUploadsRef.current.delete(uploadId)
      URL.revokeObjectURL(localUrl)
      throw error
    }

  }

  const openImagePickerForInsert = (afterSelectedBlock = false) => {
    if (modeRef.current !== 'edit' || uploadingImageRef.current) return
    removeImageAction()
    imageInputModeRef.current = 'insert'
    pendingInsertRangeRef.current = captureCaretRange()
    const body = iframeRef.current?.contentDocument?.body
    pendingBlockImageInsertionRef.current = afterSelectedBlock && body
      ? selectedBlocks(body).at(-1) ?? null
      : null
    imageInputRef.current?.click()
  }

  const handleImageFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    const inputMode = imageInputModeRef.current
    const insertRange = pendingInsertRangeRef.current
    const afterBlock = pendingBlockImageInsertionRef.current
    const target = activeImageRef.current
    imageInputModeRef.current = 'replace'
    pendingInsertRangeRef.current = null
    pendingBlockImageInsertionRef.current = null
    event.currentTarget.value = ''
    event.currentTarget.blur()
    if (!file || uploadingImageRef.current || modeRef.current !== 'edit') return
    if (inputMode === 'insert') {
      await insertUploadedImage(file, insertRange, afterBlock)
      return
    }
    if (!target) return
    uploadingImageRef.current = true
    const action = imageActionRef.current
    const replaceAction = action?.querySelector<HTMLButtonElement>('[data-preview-image-replace]') ?? null
    if (replaceAction) {
      replaceAction.disabled = true
      replaceAction.textContent = '上传中...'
    }
    try {
      const url = await onUploadImageRef.current(file)
      if (!target.isConnected || !target.ownerDocument.body) return
      const previousHtml = serialiseBody(target.ownerDocument.body)
      target.src = url
      target.removeAttribute('width')
      target.removeAttribute('height')
      target.removeAttribute('data-preview-upload-id')
      target.removeAttribute('data-crop-source')
      target.removeAttribute('data-crop-rect')
      target.removeAttribute('data-crop-rotation')
      target.removeAttribute('srcset')
      target.removeAttribute('sizes')
      target.addEventListener('load', syncHeight, { once: true })
      recordEditChange(previousHtml)
      const nextHtml = serialiseBodyForDraft(target.ownerDocument.body)
      renderedHtmlRef.current = nextHtml
      onHtmlChangeRef.current(nextHtml)
      syncHeight()
      removeImageAction()
      target.ownerDocument.defaultView?.focus()
    } catch {
      // 上传方法会在编辑页展示具体错误，这里只恢复预览内操作按钮。
    } finally {
      uploadingImageRef.current = false
      if (replaceAction?.isConnected) {
        replaceAction.disabled = false
        replaceAction.textContent = '替换'
      }
    }
  }

  useImperativeHandle(ref, () => ({
    flushPendingChange: () => {
      if (!inputTimerRef.current) return
      clearTimeout(inputTimerRef.current)
      inputTimerRef.current = null
      emitCurrentHtmlChange()
    },
    copyArticle,
    openImagePickerForInsert,
    insertTemplateHtml,
    insertImageAfter: (anchorPath, nextUrl, alt) => {
      ensureRenderedHtml()
      if (!anchorPath.trim() || !nextUrl.trim()) return null
      const body = iframeRef.current?.contentDocument?.body
      if (!body) return null
      const pathParts = anchorPath.split(' > ').map((part) => part.trim()).filter(Boolean)
      const bodyIndex = pathParts.findIndex((part) => /^body:nth-of-type\(\d+\)$/i.test(part))
      const previewAnchorPath = (bodyIndex >= 0 ? pathParts.slice(bodyIndex + 1) : pathParts).join(' > ')
      if (!previewAnchorPath) return null
      let anchor: HTMLElement | null = null
      try {
        anchor = body.querySelector<HTMLElement>(previewAnchorPath)
      } catch {
        return null
      }
      if (!anchor?.parentElement) return null
      const clone = body.cloneNode(true) as HTMLElement
      let cloneAnchor: HTMLElement | null = null
      try {
        cloneAnchor = clone.querySelector<HTMLElement>(previewAnchorPath)
      } catch {
        return null
      }
      if (!cloneAnchor?.parentElement) return null
      const paragraph = clone.ownerDocument.createElement('p')
      const image = clone.ownerDocument.createElement('img')
      image.setAttribute('src', nextUrl)
      image.setAttribute('alt', alt.trim())
      image.style.display = 'block'
      image.style.width = '100%'
      image.style.maxWidth = '100%'
      image.style.height = 'auto'
      paragraph.append(image)
      cloneAnchor.parentElement.insertBefore(paragraph, cloneAnchor.nextSibling)
      return serialiseBody(clone)
    },
    replaceImageSource: (target, nextUrl) => {
      ensureRenderedHtml()
      const body = iframeRef.current?.contentDocument?.body
      if (!body || target.imageIndex < 0) return null
      const image = body.querySelectorAll<HTMLImageElement>('img')[target.imageIndex]
      if (!image || image.getAttribute('src')?.trim() !== target.sourceUrl.trim()) return null
      const clone = body.cloneNode(true) as HTMLElement
      const nextImage = clone.querySelectorAll<HTMLImageElement>('img')[target.imageIndex]
      if (!nextImage) return null
      nextImage.setAttribute('src', nextUrl)
      nextImage.removeAttribute('width')
      nextImage.removeAttribute('height')
      nextImage.removeAttribute('srcset')
      nextImage.removeAttribute('sizes')
      nextImage.removeAttribute('data-crop-source')
      nextImage.removeAttribute('data-crop-rect')
      nextImage.removeAttribute('data-crop-rotation')
      nextImage.removeAttribute('data-preview-upload-id')
      return serialiseBody(clone)
    },
    getImageApplicationTarget: () => {
      ensureRenderedHtml()
      const body = iframeRef.current?.contentDocument?.body
      if (!body || modeRef.current !== 'edit') return null
      return resolveImageApplicationTarget(
        body,
        activeImageRef.current,
        activeBlockRef.current,
        activeCaretBlockRef.current,
      )?.kind ?? null
    },
    applyLibraryImage: (url, alt) => {
      ensureRenderedHtml()
      const document = iframeRef.current?.contentDocument
      const body = document?.body
      if (!document || !body || modeRef.current !== 'edit' || !url.trim()) return null
      const previousHtml = serialiseBody(body)
      const target = resolveImageApplicationTarget(
        body,
        activeImageRef.current,
        activeBlockRef.current,
        activeCaretBlockRef.current,
      )
      const result = applyLibraryImageToDom(document, body, target, url, alt)
      if (!result) return null
      result.image.removeAttribute('data-preview-upload-id')
      result.image.addEventListener('load', syncHeight, { once: true })
      if (result.paragraph) {
        clearBlockSelection()
        activeCaretBlockRef.current = result.paragraph
      }
      recordEditChange(previousHtml)
      const nextHtml = serialiseBodyForDraft(body)
      renderedHtmlRef.current = nextHtml
      onHtmlChangeRef.current(nextHtml)
      syncHeight()
      if (result.mode === 'replace') {
        openImageAction(result.image)
      } else if (result.paragraph) {
        removeImageAction()
        onCaretTargetChangeRef.current(selectionContext(result.paragraph, body))
        onImageApplicationTargetChangeRef.current('caret')
      }
      return result.mode
    },
    undo: () => restoreEditHistory('undo'),
    redo: () => restoreEditHistory('redo'),
  }))

  const insertPastedHtml = (clipboardHtml: string): boolean => {
    if (modeRef.current !== 'edit' || !clipboardHtml.trim()) return false
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    if (!document || !body) return false
    const fragment = document.createRange().createContextualFragment(clipboardHtml)
    sanitizePastedFragment(fragment)
    const lastNode = fragment.lastChild
    if (!lastNode) return false

    const previousHtml = serialiseBody(body)
    const range = captureCaretRange()
    if (body.innerHTML.trim() === EMPTY_PREVIEW_HTML) body.innerHTML = ''
    if (range && body.contains(range.commonAncestorContainer)) {
      range.deleteContents()
      range.insertNode(fragment)
      const selection = document.defaultView?.getSelection()
      const after = document.createRange()
      after.setStartAfter(lastNode)
      after.collapse(true)
      selection?.removeAllRanges()
      selection?.addRange(after)
    } else {
      body.append(fragment)
    }

    markLinksToOpenInNewWindow(body)
    recordEditChange(previousHtml)
    const nextHtml = serialiseBodyForDraft(body)
    renderedHtmlRef.current = nextHtml
    onHtmlChangeRef.current(nextHtml)
    notifyExternalImagesPasted()
    syncHeight()
    return true
  }

  const handleLoad = () => {
    frameListenersCleanupRef.current?.()
    frameListenersCleanupRef.current = null
    closeSvgImagePicker()
    resizeObserverRef.current?.disconnect()
    const document = iframeRef.current?.contentDocument
    const body = document?.body
    if (!body) return
    previewReadyRef.current = true
    const previewLoadGeneration = startPreviewLoading(true)
    if (renderedHtmlRef.current !== htmlRef.current) {
      replacePreviewBody(htmlRef.current)
    } else {
      trackPreviewResources(previewLoadGeneration)
    }
    updateEditingState()
    let textSelectionPressTimer: ReturnType<typeof setTimeout> | null = null
    let textSelectionAutoScrollFrame: number | null = null
    let textSelectionGesture: {
      anchor: Range
      active: boolean
      point: { x: number; y: number } | null
      startPoint: { x: number; y: number }
    } | null = null

    const isMobileTextEditing = () => (
      compactRef.current
      && modeRef.current === 'edit'
      && mobileEditTargetRef.current === 'text'
    )
    const selectedTextRange = () => {
      const selection = document.defaultView?.getSelection()
      if (!selection?.rangeCount || selection.isCollapsed) return null
      const range = selection.getRangeAt(0)
      return body.contains(range.commonAncestorContainer) ? range : null
    }
    const viewportPointFromTouch = (touch: Touch) => {
      const bounds = iframeRef.current?.getBoundingClientRect()
      if (!bounds) return null
      return { x: bounds.left + touch.clientX, y: bounds.top + touch.clientY }
    }
    const rangeAtViewportPoint = (point: { x: number; y: number }) => {
      const bounds = iframeRef.current?.getBoundingClientRect()
      if (!bounds) return null
      const pointDocument = document as Document & {
        caretPositionFromPoint?: (x: number, y: number) => CaretPosition | null
        caretRangeFromPoint?: (x: number, y: number) => Range | null
      }
      const x = point.x - bounds.left
      const y = point.y - bounds.top
      const legacyRange = pointDocument.caretRangeFromPoint?.(x, y)
      if (legacyRange && body.contains(legacyRange.commonAncestorContainer)) return legacyRange
      const position = pointDocument.caretPositionFromPoint?.(x, y)
      if (!position || !body.contains(position.offsetNode)) return null
      const range = document.createRange()
      range.setStart(position.offsetNode, position.offset)
      range.collapse(true)
      return range
    }
    const setTextSelectionToPoint = (point: { x: number; y: number }) => {
      const gesture = textSelectionGesture
      if (!gesture) return false
      const end = rangeAtViewportPoint(point)
      if (!end) return false
      const range = document.createRange()
      try {
        range.setStart(gesture.anchor.startContainer, gesture.anchor.startOffset)
        range.setEnd(end.startContainer, end.startOffset)
      } catch {
        range.setStart(end.startContainer, end.startOffset)
        range.setEnd(gesture.anchor.startContainer, gesture.anchor.startOffset)
      }
      const selection = document.defaultView?.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      return true
    }
    const selectionScrollDelta = (point: { x: number; y: number }) => {
      const shell = shellRef.current
      if (!shell) return 0
      const shellBounds = shell.getBoundingClientRect()
      const dockTop = shell.querySelector<HTMLElement>('.preview-mobile-edit-dock')?.getBoundingClientRect().top
      const viewportTop = shellBounds.top + 36
      const viewportBottom = Math.min(shellBounds.bottom - 28, (dockTop ?? shellBounds.bottom) - 14)
      if (point.y < viewportTop) return -Math.max(5, Math.round((viewportTop - point.y) / 3))
      if (point.y > viewportBottom) return Math.max(5, Math.round((point.y - viewportBottom) / 3))
      return 0
    }
    const scheduleTextSelectionAutoScroll = () => {
      if (textSelectionAutoScrollFrame !== null) return
      const scroll = () => {
        textSelectionAutoScrollFrame = null
        const gesture = textSelectionGesture
        if (!gesture?.active || !gesture.point || !isMobileTextEditing()) return
        const delta = selectionScrollDelta(gesture.point)
        if (!delta) return
        const shell = shellRef.current
        if (!shell) return
        const previousTop = shell.scrollTop
        shell.scrollTop += delta
        if (shell.scrollTop === previousTop) return
        setTextSelectionToPoint(gesture.point)
        textSelectionAutoScrollFrame = window.requestAnimationFrame(scroll)
      }
      textSelectionAutoScrollFrame = window.requestAnimationFrame(scroll)
    }
    const clearTextSelectionGesture = () => {
      if (textSelectionPressTimer) clearTimeout(textSelectionPressTimer)
      textSelectionPressTimer = null
      if (textSelectionAutoScrollFrame !== null) window.cancelAnimationFrame(textSelectionAutoScrollFrame)
      textSelectionAutoScrollFrame = null
      textSelectionGesture = null
    }
    const handleTextSelectionTouchStart = (event: TouchEvent) => {
      if (!isMobileTextEditing() || event.touches.length !== 1 || selectedTextRange()) return
      const target = event.target && (event.target as Node).nodeType === Node.ELEMENT_NODE ? event.target as HTMLElement : null
      if (!target || target.closest('img, [data-preview-image-action], [data-preview-block-handle]')) return
      const point = viewportPointFromTouch(event.touches[0])
      if (!point) return
      const anchor = rangeAtViewportPoint(point)
      if (!anchor) return
      clearTextSelectionGesture()
      textSelectionGesture = { anchor, active: false, point: null, startPoint: point }
      textSelectionPressTimer = setTimeout(() => {
        if (textSelectionGesture) textSelectionGesture.active = true
        textSelectionPressTimer = null
      }, 360)
    }
    const handleTextSelectionTouchMove = (event: TouchEvent) => {
      const gesture = textSelectionGesture
      if (!gesture || !isMobileTextEditing() || event.touches.length !== 1) return
      const point = viewportPointFromTouch(event.touches[0])
      if (!point) return
      if (!gesture.active) {
        if (Math.hypot(point.x - gesture.startPoint.x, point.y - gesture.startPoint.y) > 8) clearTextSelectionGesture()
        return
      }
      if (event.cancelable) event.preventDefault()
      gesture.point = point
      setTextSelectionToPoint(point)
      scheduleTextSelectionAutoScroll()
    }
    const handleClick = (event: Event) => {
      // iframe 的节点属于另一个 window，不能使用父页面 HTMLElement 的 instanceof 判断。
      const target = event.target && (event.target as Node).nodeType === 1 ? (event.target as HTMLElement) : null
      if (!target || target.tagName === 'STYLE' || target.tagName === 'SCRIPT') return
      if (target.closest('[data-preview-image-action], [data-preview-block-handle]')) return
      const image = target.closest('img')
      if (image && modeRef.current === 'edit') {
        event.preventDefault()
        event.stopPropagation()
        if (compactRef.current && mobileEditTargetRef.current === 'block') {
          const block = findEditableBlock(image as HTMLElement, body)
          if (block) {
            document.defaultView?.getSelection()?.removeAllRanges()
            textSelectionRangeRef.current = null
            setTextToolbarPosition(null)
            selectEditableBlock(block, undefined, mobileBlockMultiSelectRef.current ? 'toggle' : 'replace')
          }
          return
        }
        clearBlockSelection()
        openImageAction(image as HTMLImageElement)
        return
      }
      if (modeRef.current === 'edit') {
        const anchor = target.closest('a[href]')
        if (anchor && body.contains(anchor)) {
          event.preventDefault()
        }
        if (compactRef.current && mobileEditTargetRef.current === 'block') {
          const block = findEditableBlock(target, body)
          event.preventDefault()
          event.stopPropagation()
          if (!block) return
          document.defaultView?.getSelection()?.removeAllRanges()
          textSelectionRangeRef.current = null
          setTextToolbarPosition(null)
          selectEditableBlock(block, undefined, mobileBlockMultiSelectRef.current ? 'toggle' : 'replace')
          removeImageAction()
          return
        }
        // 移动端文字目标不触碰正文点击，让浏览器的长按、拖拽和原生
        // 选区手柄完整接管，避免与块编辑状态更新争夺同一个手势。
        if (compactRef.current) return
        // 直接编辑模式的普通单击必须交给 contenteditable 创建真实光标。
        // 块操作仍可通过 Alt+单击或左侧拖动柄进入，避免与文本插入点冲突。
        if ((event as MouseEvent).altKey) {
          const block = findEditableBlock(target, body)
          if (block) {
            event.preventDefault()
            event.stopPropagation()
            document.defaultView?.getSelection()?.removeAllRanges()
            setTextToolbarPosition(null)
            selectEditableBlock(block, event as MouseEvent)
            removeImageAction()
            return
          }
        }
        clearBlockSelection()
        removeImageAction()
        // Do not prevent the native click. The browser will set the caret and
        // the iframe's selectionchange listener will enable caret insertion.
        window.setTimeout(() => {
          if (modeRef.current === 'edit') reportCaretAvailability()
        }, 0)
        return
      }
      if (modeRef.current !== 'select') {
        removeImageAction()
        return
      }
      event.preventDefault()
      event.stopPropagation()
      const selectedTarget = selectionTarget(target, body)
      if (selectedTarget) toggleSelection(selectedTarget, body)
    }
    const handlePointerOver = (event: PointerEvent) => {
      const target = event.target && (event.target as Node).nodeType === 1 ? event.target as HTMLElement : null
      if (!target) return
      if (modeRef.current === 'select') {
        const hoverTarget = selectionTarget(target, body)
        if (selectHoveredNodeRef.current !== hoverTarget) {
          selectHoveredNodeRef.current?.classList.remove('ai-select-hovered')
          selectHoveredNodeRef.current = hoverTarget
          hoverTarget?.classList.add('ai-select-hovered')
        }
        return
      }
      if (modeRef.current !== 'edit' || compactRef.current) return
      if (target.closest('[data-preview-image-action], [data-preview-block-handle], [data-preview-block-drop-indicator]')) return
      const block = findEditableBlock(target, body)
      if (block) showBlockHandle(block)
    }
    const handlePointerOut = (event: PointerEvent) => {
      if (modeRef.current === 'select') {
        if (!event.relatedTarget) {
          selectHoveredNodeRef.current?.classList.remove('ai-select-hovered')
          selectHoveredNodeRef.current = null
        }
        return
      }
      if (modeRef.current !== 'edit' || compactRef.current) return
      const related = event.relatedTarget && (event.relatedTarget as Node).nodeType === 1 ? event.relatedTarget as HTMLElement : null
      // An iframe reports relatedTarget=null when the pointer crosses its
      // document boundary. Do not hide here; the outer preview container
      // handles a genuine leave of the preview area.
      if (!related) return
      if (related?.closest('[data-preview-block-handle]')) return
      const nextBlock = related ? findEditableBlock(related, body) : null
      if (nextBlock) {
        showBlockHandle(nextBlock)
        return
      }
      scheduleBlockHandleHide()
    }
    const preventSelectionModeEdit = (event: Event) => {
      if (modeRef.current === 'select' || (compactRef.current && mobileEditTargetRef.current === 'block')) event.preventDefault()
    }
    const handleCompositionStart = () => {
      if (modeRef.current !== 'edit') return
      imeComposingRef.current = true
      imeBaselineHtmlRef.current = serialiseBodyForDraft(body)
    }
    const handleCompositionEnd = () => {
      if (modeRef.current !== 'edit') return
      imeComposingRef.current = false
      const baseline = imeBaselineHtmlRef.current
      imeBaselineHtmlRef.current = null
      if (baseline !== null) recordEditChange(baseline, 800)
      emitHtmlChange()
    }
    const handleBeforeInput = (event: Event) => {
      if (modeRef.current === 'select' || (compactRef.current && mobileEditTargetRef.current === 'block')) {
        event.preventDefault()
        return
      }
      if (modeRef.current !== 'edit' || imeComposingRef.current) return
      const inputEvent = event as InputEvent
      if (inputEvent.isComposing) return
      if (inputEvent.inputType === 'historyUndo' || inputEvent.inputType === 'historyRedo') return
      if (pendingInputHistoryRef.current === null) {
        pendingInputHistoryRef.current = serialiseBodyForDraft(body)
      }
    }
    const handlePaste = (event: ClipboardEvent) => {
      if (modeRef.current === 'select' || (compactRef.current && mobileEditTargetRef.current === 'block')) {
        event.preventDefault()
        return
      }
      if (modeRef.current !== 'edit') return

      const clipboardHtml = event.clipboardData?.getData('text/html') ?? ''
      const clipboardText = event.clipboardData?.getData('text/plain') ?? ''
      const imageItem = Array.from(event.clipboardData?.items ?? []).find((item) => (
        item.kind === 'file' && ACCEPTED_IMAGE_TYPES.has(item.type.toLowerCase())
      ))
      const imageFile = imageItem?.getAsFile()
      const isOnlyBrokenFileImageHtml = Boolean(
        imageFile
        && clipboardHtml.trim()
        && !clipboardText.trim()
        && /file:\/\//i.test(clipboardHtml)
        && !pastedHtmlContainsTransferableImage(clipboardHtml),
      )
      if (imageFile && (isOnlyBrokenFileImageHtml || (!clipboardHtml.trim() && !clipboardText.trim()))) {
        event.preventDefault()
        event.stopPropagation()
        void insertUploadedImage(imageFile, captureCaretRange())
        return
      }
      if (clipboardHtml.trim()) {
        event.preventDefault()
        event.stopPropagation()
        pendingExternalImagePasteRef.current = pastedHtmlContainsTransferableImage(clipboardHtml)
        if (!insertPastedHtml(clipboardHtml)) pendingExternalImagePasteRef.current = false
        return
      }
    }
    const handleHistoryShortcut = (event: KeyboardEvent) => {
      if ((!event.ctrlKey && !event.metaKey) || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 's') {
        event.preventDefault()
        event.stopPropagation()
        onSaveShortcutRef.current?.()
        return
      }
      const direction = key === 'y' || (key === 'z' && event.shiftKey)
        ? 'redo'
        : key === 'z'
          ? 'undo'
          : null
      if (!direction || !restoreEditHistory(direction)) return
      event.preventDefault()
      event.stopPropagation()
    }
    const handleBlockShortcut = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (modeRef.current === 'select' && selectedNodesRef.current.length > 0) {
        clearDomSelection()
        onClearSelectionRef.current?.()
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (modeRef.current === 'edit' && activeImageRef.current) {
        removeImageAction()
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (modeRef.current !== 'edit' || selectedBlocksRef.current.length === 0) return
      clearBlockSelection()
      event.preventDefault()
      event.stopPropagation()
    }
    const handleFrameDragOver = (event: DragEvent) => {
      if (modeRef.current !== 'edit') return
      if (Array.from(event.dataTransfer?.types ?? []).includes('Files')) {
        event.preventDefault()
      }
    }
    const handleFrameDrop = (event: DragEvent) => {
      if (modeRef.current === 'select' || (compactRef.current && mobileEditTargetRef.current === 'block')) {
        event.preventDefault()
        return
      }
      if (modeRef.current !== 'edit') return
      const droppedImages = Array.from(event.dataTransfer?.files ?? []).filter((f) => ACCEPTED_IMAGE_TYPES.has(f.type.toLowerCase()))
      if (droppedImages.length > 0) {
        event.preventDefault()
        event.stopPropagation()
        void insertUploadedImage(droppedImages[0], document.caretRangeFromPoint?.(event.clientX, event.clientY) ?? captureCaretRange())
      }
    }
    const handleSelectAllShortcut = (event: KeyboardEvent) => {
      if (
        modeRef.current !== 'edit'
        || (!event.ctrlKey && !event.metaKey)
        || event.altKey
        || event.shiftKey
        || event.key.toLowerCase() !== 'a'
      ) return
      const selection = document.defaultView?.getSelection()
      if (!selection || !body.isContentEditable) return

      // Chromium does not create a native Select All range for this editable
      // srcdoc iframe. Select the article DOM here; Delete/Backspace remains
      // handled by the browser's normal editable-input path.
      clearBlockSelection()
      removeImageAction()
      removeBlockHandle()
      const range = document.createRange()
      range.selectNodeContents(body)
      selection.removeAllRanges()
      selection.addRange(range)
      event.preventDefault()
    }
    const handleDeleteShortcut = (event: KeyboardEvent) => {
      if (
        modeRef.current !== 'edit'
        || (event.key !== 'Delete' && event.key !== 'Backspace')
        || event.ctrlKey
        || event.metaKey
        || event.altKey
      ) return
      const image = activeImageRef.current
      if (image && deleteImage(image)) {
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (selectedBlocksRef.current.length === 0) return
      deleteSelectedBlocks()
      event.preventDefault()
      event.stopPropagation()
    }
    const handleInput = () => {
      if (modeRef.current !== 'edit' || imeComposingRef.current) return
      const previousHtml = pendingInputHistoryRef.current
      pendingInputHistoryRef.current = null
      if (previousHtml !== null) recordEditChange(previousHtml, 800)
      emitHtmlChange()
    }
    const handleSelectionChange = () => {
      scheduleTextToolbarUpdate()
      reportCaretAvailability()
    }
    body.addEventListener('click', handleClick, true)
    body.addEventListener('touchstart', handleTextSelectionTouchStart, { capture: true, passive: true })
    body.addEventListener('touchmove', handleTextSelectionTouchMove, { capture: true, passive: false })
    body.addEventListener('touchend', clearTextSelectionGesture, true)
    body.addEventListener('touchcancel', clearTextSelectionGesture, true)
    body.addEventListener('pointerover', handlePointerOver, true)
    body.addEventListener('pointerout', handlePointerOut, true)
    body.addEventListener('compositionstart', handleCompositionStart, true)
    body.addEventListener('compositionend', handleCompositionEnd, true)
    body.addEventListener('beforeinput', handleBeforeInput, true)
    body.addEventListener('paste', handlePaste, true)
    body.addEventListener('dragover', handleFrameDragOver, true)
    body.addEventListener('drop', handleFrameDrop, true)
    body.addEventListener('keydown', handleHistoryShortcut, true)
    body.addEventListener('keydown', handleBlockShortcut, true)
    body.addEventListener('keydown', handleSelectAllShortcut, true)
    body.addEventListener('keydown', handleDeleteShortcut, true)
    body.addEventListener('keydown', preventSelectionModeEdit, true)
    body.addEventListener('input', handleInput)
    document.addEventListener('selectionchange', handleSelectionChange)
    frameListenersCleanupRef.current = () => {
      body.removeEventListener('click', handleClick, true)
      body.removeEventListener('touchstart', handleTextSelectionTouchStart, true)
      body.removeEventListener('touchmove', handleTextSelectionTouchMove, true)
      body.removeEventListener('touchend', clearTextSelectionGesture, true)
      body.removeEventListener('touchcancel', clearTextSelectionGesture, true)
      body.removeEventListener('pointerover', handlePointerOver, true)
      body.removeEventListener('pointerout', handlePointerOut, true)
      body.removeEventListener('compositionstart', handleCompositionStart, true)
      body.removeEventListener('compositionend', handleCompositionEnd, true)
      body.removeEventListener('beforeinput', handleBeforeInput, true)
      body.removeEventListener('paste', handlePaste, true)
      body.removeEventListener('dragover', handleFrameDragOver, true)
      body.removeEventListener('drop', handleFrameDrop, true)
      body.removeEventListener('keydown', handleHistoryShortcut, true)
      body.removeEventListener('keydown', handleBlockShortcut, true)
      body.removeEventListener('keydown', handleSelectAllShortcut, true)
      body.removeEventListener('keydown', handleDeleteShortcut, true)
      body.removeEventListener('keydown', preventSelectionModeEdit, true)
      body.removeEventListener('input', handleInput)
      document.removeEventListener('selectionchange', handleSelectionChange)
    }
    syncHeight()
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(syncHeight)
      observer.observe(body)
      observer.observe(document.documentElement)
      resizeObserverRef.current = observer
    }
  }

  const textToolbarFontOptions = textToolbarFontFamily === MIXED_VALUE
    ? [{ value: MIXED_VALUE, label: '混合', disabled: true }, ...FONT_OPTIONS]
    : FONT_OPTIONS.some((option) => option.value === textToolbarFontFamily)
    ? FONT_OPTIONS
    : [{ value: textToolbarFontFamily, label: toolbarFontLabel(textToolbarFontFamily) }, ...FONT_OPTIONS]
  const textToolbarLineHeightOptions = textToolbarLineHeight === MIXED_VALUE
    ? [MIXED_VALUE, ...LINE_HEIGHT_OPTIONS]
    : LINE_HEIGHT_OPTIONS.includes(textToolbarLineHeight)
    ? LINE_HEIGHT_OPTIONS
    : [textToolbarLineHeight, ...LINE_HEIGHT_OPTIONS]
  const blockStyleFontOptions = blockStyle.fontFamily === MIXED_VALUE
    ? [{ value: MIXED_VALUE, label: '混合', disabled: true }, ...FONT_OPTIONS]
    : FONT_OPTIONS.some((option) => option.value === blockStyle.fontFamily)
    ? FONT_OPTIONS
    : [{ value: blockStyle.fontFamily, label: toolbarFontLabel(blockStyle.fontFamily) }, ...FONT_OPTIONS]
  const blockStyleLineHeightOptions = blockStyle.lineHeight === MIXED_VALUE
    ? [MIXED_VALUE, ...LINE_HEIGHT_OPTIONS]
    : LINE_HEIGHT_OPTIONS.includes(blockStyle.lineHeight)
    ? LINE_HEIGHT_OPTIONS
    : [blockStyle.lineHeight, ...LINE_HEIGHT_OPTIONS]
  const editableBlocks = (() => {
    const body = iframeRef.current?.contentDocument?.body
    return body ? selectedBlocks(body) : []
  })()
  const canReorderSelectedBlocks = selectionCanReorder(editableBlocks)
  const blockStyleContent = (
    <div className="preview-block-style-panel">
      <div className="preview-block-style-row">
        <span>对齐</span>
        <Tooltip title="左对齐"><Button aria-label="块左对齐" type={blockStyle.alignment === 'left' ? 'primary' : 'default'} size="small" icon={<AlignLeftOutlined />} onClick={() => applySelectedBlockStyle('text-align', 'left')} /></Tooltip>
        <Tooltip title="居中"><Button aria-label="块居中" type={blockStyle.alignment === 'center' ? 'primary' : 'default'} size="small" icon={<AlignCenterOutlined />} onClick={() => applySelectedBlockStyle('text-align', 'center')} /></Tooltip>
        <Tooltip title="右对齐"><Button aria-label="块右对齐" type={blockStyle.alignment === 'right' ? 'primary' : 'default'} size="small" icon={<AlignRightOutlined />} onClick={() => applySelectedBlockStyle('text-align', 'right')} /></Tooltip>
        <Tooltip title="两端对齐"><Button aria-label="块两端对齐" type={blockStyle.alignment === 'justify' ? 'primary' : 'default'} size="small" icon={<BarsOutlined />} onClick={() => applySelectedBlockStyle('text-align', 'justify')} /></Tooltip>
      </div>
      <label className="preview-block-style-field preview-block-style-field-font">
        <span>字体</span>
        <Select aria-label="块字体" size="small" value={blockStyle.fontFamily} options={blockStyleFontOptions} onChange={(value) => applySelectedBlockStyle('font-family', value === SYSTEM_FONT_FAMILY ? 'sans-serif' : value)} />
      </label>
      <label className="preview-block-style-field">
        <span>字号</span>
        <InputNumber aria-label="块字号" size="small" min={8} max={72} precision={0} value={blockStyle.fontSize} placeholder="混合" onChange={(value) => { if (typeof value === 'number') applySelectedBlockStyle('font-size', `${value}px`) }} />
      </label>
      <label className="preview-block-style-field preview-block-style-field-color">
        <span>文字</span>
        <ColorPicker aria-label="块文字颜色" size="small" value={blockStyle.color ?? undefined} onOpenChange={(open) => { if (!open) commitPendingBlockColor() }} onChange={(color) => previewSelectedBlockColor('color', color.toHexString(), false)} onChangeComplete={(color) => previewSelectedBlockColor('color', color.toHexString(), true)} />
      </label>
      <label className="preview-block-style-field">
        <span>行距</span>
        <Select aria-label="块行距" size="small" value={blockStyle.lineHeight} options={blockStyleLineHeightOptions.map((value) => ({ value, label: value === MIXED_VALUE ? '混合' : value }))} onChange={(value) => applySelectedBlockStyle('line-height', value)} />
      </label>
      <label className="preview-block-style-field">
        <span>首缩</span>
        <InputNumber aria-label="块首行缩进" size="small" min={0} max={10} step={0.1} precision={1} value={blockStyle.textIndent} placeholder="混合" onChange={(value) => { if (typeof value === 'number') applySelectedBlockStyle('text-indent', `${value}em`) }} />
      </label>
      <div className="preview-block-style-divider" />
      <label className="preview-block-style-field preview-block-style-field-color">
        <span>底色</span>
        <ColorPicker aria-label="块背景颜色" size="small" value={blockStyle.background ?? undefined} onOpenChange={(open) => { if (!open) commitPendingBlockColor() }} onChange={(color) => previewSelectedBlockColor('background-color', color.toHexString(), false)} onChangeComplete={(color) => previewSelectedBlockColor('background-color', color.toHexString(), true)} />
      </label>
      <label className="preview-block-style-field">
        <span>内距</span>
        <InputNumber aria-label="块内边距" size="small" min={0} max={160} precision={0} value={blockStyle.padding} placeholder="混合" onChange={(value) => { if (typeof value === 'number') applySelectedBlockStyle('padding', `${value}px`) }} />
      </label>
      <label className="preview-block-style-field">
        <span>外距</span>
        <InputNumber aria-label="块外边距" size="small" min={0} max={160} precision={0} value={blockStyle.margin} placeholder="混合" onChange={(value) => { if (typeof value === 'number') applySelectedBlockStyle('margin', `${value}px`) }} />
      </label>
      <label className="preview-block-style-field">
        <span>边框</span>
        <InputNumber aria-label="块边框宽度" size="small" min={0} max={20} precision={0} value={blockStyle.borderWidth} placeholder="混合" onChange={(value) => { if (typeof value === 'number') applySelectedBlockBorderWidth(value) }} />
      </label>
      <label className="preview-block-style-field">
        <span>圆角</span>
        <InputNumber aria-label="块圆角" size="small" min={0} max={80} precision={0} value={blockStyle.borderRadius} placeholder="混合" onChange={(value) => { if (typeof value === 'number') applySelectedBlockStyle('border-radius', `${value}px`) }} />
      </label>
    </div>
  )
  const textToolbarContent = (
    <>
      <div className="preview-text-toolbar-actions">
        <Tooltip title="拖动工具栏">
          <Button aria-label="拖动工具栏" className="preview-text-toolbar-drag" type="text" size="small" icon={<DragOutlined />} onPointerDown={beginTextToolbarDrag} />
        </Tooltip>
        <Tooltip title={textToolbarBold === null ? '加粗：混合' : '加粗'}>
          <Button aria-label="加粗" className={textToolbarBold === null ? 'preview-text-toolbar-mixed' : undefined} type={textToolbarBold ? 'primary' : 'default'} size="small" icon={<BoldOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyTextCommand('bold')} />
        </Tooltip>
        <Tooltip title={textToolbarItalic === null ? '斜体：混合' : '斜体'}>
          <Button aria-label="斜体" className={textToolbarItalic === null ? 'preview-text-toolbar-mixed' : undefined} type={textToolbarItalic ? 'primary' : 'default'} size="small" icon={<ItalicOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyTextCommand('italic')} />
        </Tooltip>
        <Tooltip title={textToolbarUnderline === null ? '下划线：混合' : '下划线'}>
          <Button aria-label="下划线" className={textToolbarUnderline === null ? 'preview-text-toolbar-mixed' : undefined} type={textToolbarUnderline ? 'primary' : 'default'} size="small" icon={<UnderlineOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyTextCommand('underline')} />
        </Tooltip>
        <Tooltip title={textToolbarAlignment === MIXED_VALUE ? '对齐方式：混合' : '左对齐'}>
          <Button aria-label="左对齐" className={textToolbarAlignment === MIXED_VALUE ? 'preview-text-toolbar-mixed' : undefined} type={textToolbarAlignment === 'left' ? 'primary' : 'default'} size="small" icon={<AlignLeftOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyBlockStyle('textAlign', 'left')} />
        </Tooltip>
        <Tooltip title={textToolbarAlignment === MIXED_VALUE ? '对齐方式：混合' : '居中'}>
          <Button aria-label="居中" className={textToolbarAlignment === MIXED_VALUE ? 'preview-text-toolbar-mixed' : undefined} type={textToolbarAlignment === 'center' ? 'primary' : 'default'} size="small" icon={<AlignCenterOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyBlockStyle('textAlign', 'center')} />
        </Tooltip>
        <Tooltip title={textToolbarAlignment === MIXED_VALUE ? '对齐方式：混合' : '右对齐'}>
          <Button aria-label="右对齐" className={textToolbarAlignment === MIXED_VALUE ? 'preview-text-toolbar-mixed' : undefined} type={textToolbarAlignment === 'right' ? 'primary' : 'default'} size="small" icon={<AlignRightOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyBlockStyle('textAlign', 'right')} />
        </Tooltip>
        <Tooltip title={textToolbarAlignment === MIXED_VALUE ? '对齐方式：混合' : '两端对齐'}>
          <Button aria-label="两端对齐" className={textToolbarAlignment === MIXED_VALUE ? 'preview-text-toolbar-mixed' : undefined} type={textToolbarAlignment === 'justify' ? 'primary' : 'default'} size="small" icon={<BarsOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyBlockStyle('textAlign', 'justify')} />
        </Tooltip>
        <Tooltip title="清除文字格式">
          <Button aria-label="清除文字格式" size="small" icon={<ClearOutlined />} onMouseDown={(event) => event.preventDefault()} onClick={() => applyTextCommand('removeFormat')} />
        </Tooltip>
      </div>
      <div className="preview-text-toolbar-fields" onMouseDownCapture={preserveTextSelectionForFormatter}>
        <label className="preview-text-toolbar-field preview-text-toolbar-field-font">
          <span>字体</span>
          <Select aria-label="字体" className="preview-text-toolbar-font" size="small" value={textToolbarFontFamily} options={textToolbarFontOptions} onChange={(value) => { setTextToolbarFontFamily(value); applyTextCommand('fontName', value === SYSTEM_FONT_FAMILY ? 'sans-serif' : value) }} />
        </label>
        <label className="preview-text-toolbar-field">
          <span>字号</span>
          <InputNumber aria-label="字号" className="preview-text-toolbar-size" size="small" min={8} max={72} step={1} precision={0} value={textToolbarFontSize} placeholder="混合" onChange={(value) => { if (typeof value === 'number') { setTextToolbarFontSize(value); applyTextStyle('fontSize', `${value}px`) } }} />
        </label>
        <label className="preview-text-toolbar-field preview-text-toolbar-field-color">
          <span>颜色</span>
          <span onMouseDownCapture={preserveTextSelectionForFormatter}>
            <ColorPicker
              aria-label="文字颜色"
              size="small"
              value={textToolbarColor ?? undefined}
              onOpenChange={(open) => {
                textColorPickerOpenRef.current = open
                if (!open) commitPendingTextColor()
              }}
              onChange={(color) => {
                const hex = color.toHexString()
                setTextToolbarColor(hex)
                applyTextColor(hex, false)
              }}
              onChangeComplete={(color) => {
                const hex = color.toHexString()
                setTextToolbarColor(hex)
                applyTextColor(hex, true)
              }}
            />
          </span>
          {textToolbarColor === null && <span className="preview-text-toolbar-mixed-value">混合</span>}
        </label>
        <label className="preview-text-toolbar-field">
          <span>字距</span>
          <InputNumber aria-label="字间距" className="preview-text-toolbar-letter-spacing" size="small" min={-4} max={20} step={0.1} precision={1} value={textToolbarLetterSpacing} placeholder="混合" onChange={(value) => { if (typeof value === 'number') { setTextToolbarLetterSpacing(value); applyTextStyle('letterSpacing', `${value}px`) } }} />
        </label>
        <label className="preview-text-toolbar-field">
          <span>行距</span>
          <Select aria-label="行间距" className="preview-text-toolbar-line-height" size="small" value={textToolbarLineHeight} options={textToolbarLineHeightOptions.map((value) => ({ value, label: value === MIXED_VALUE ? '混合' : value === 'normal' ? '默认' : value }))} onChange={(value) => { setTextToolbarLineHeight(value); applyBlockStyle('lineHeight', value) }} />
        </label>
        <label className="preview-text-toolbar-field">
          <span>首缩</span>
          <InputNumber aria-label="首行缩进（字符）" className="preview-text-toolbar-margin" size="small" min={0} max={10} step={0.1} precision={1} value={textToolbarTextIndent} placeholder="混合" onChange={(value) => { if (typeof value === 'number') { setTextToolbarTextIndent(value); applyBlockStyle('textIndent', `${value}em`) } }} />
        </label>
        <label className="preview-text-toolbar-field">
          <span>左距</span>
          <InputNumber aria-label="左距" className="preview-text-toolbar-margin" size="small" min={0} max={160} step={1} precision={0} value={textToolbarMarginLeft} placeholder="混合" onChange={(value) => { if (typeof value === 'number') { setTextToolbarMarginLeft(value); applyBlockStyle('marginLeft', `${value}px`) } }} />
        </label>
        <label className="preview-text-toolbar-field">
          <span>右距</span>
          <InputNumber aria-label="右距" className="preview-text-toolbar-margin" size="small" min={0} max={160} step={1} precision={0} value={textToolbarMarginRight} placeholder="混合" onChange={(value) => { if (typeof value === 'number') { setTextToolbarMarginRight(value); applyBlockStyle('marginRight', `${value}px`) } }} />
        </label>
      </div>
    </>
  )

  return (
    <div
      className={`preview-shell preview-mode-${mode}${compact ? ' preview-shell-compact' : ''}`}
      ref={shellRef}
      aria-busy={previewLoading}
    >
      {mode === 'select' && selectedElements.length > 0 && (
        <div className="preview-selection-count">
          <span>已选 {selectedElements.length} / 12</span>
          {collectSvgImageLayers(selectedNodesRef.current).length > 0 && (
            <Button size="small" onClick={openSvgImagePicker}>展开选图</Button>
          )}
          <Button
            size="small"
            type="text"
            icon={<CloseOutlined />}
            onClick={() => {
              clearDomSelection()
              onClearSelection?.()
            }}
          >
            清空
          </Button>
        </div>
      )}
      {!compact && active && mode === 'edit' && hasSelectedImageState && (
        <div
          className="preview-image-floating-toolbar"
          role="toolbar"
          aria-label="图片排版工具"
          style={imageToolbarAnchor ? {
            top: imageToolbarAnchor.top,
            left: imageToolbarAnchor.left,
            maxWidth: imageToolbarAnchor.maxWidth,
          } : undefined}
        >
          <span style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginRight: 2 }}>宽度</span>
          {(['100%', '75%', '50%'] as const).map((w) => (
            <Button
              key={w}
              size="small"
              type="text"
              className={selectedImageFormat?.width === w ? 'is-active' : undefined}
              aria-pressed={selectedImageFormat?.width === w}
              onClick={() => applySelectedImageStyle((img) => { img.style.width = w; img.style.maxWidth = '100%'; img.style.height = 'auto' })}
            >
              {w}
            </Button>
          ))}
          <span className="preview-image-floating-toolbar-sep" aria-hidden="true" />
          <Tooltip title="左对齐"><Button size="small" type="text" className={selectedImageFormat?.align === 'left' ? 'is-active' : undefined} aria-pressed={selectedImageFormat?.align === 'left'} aria-label="图片左对齐" icon={<AlignLeftOutlined />} onClick={() => applySelectedImageStyle((img) => { img.style.display = 'block'; img.style.marginLeft = '0'; img.style.marginRight = 'auto' })} /></Tooltip>
          <Tooltip title="居中"><Button size="small" type="text" className={selectedImageFormat?.align === 'center' ? 'is-active' : undefined} aria-pressed={selectedImageFormat?.align === 'center'} aria-label="图片居中" icon={<AlignCenterOutlined />} onClick={() => applySelectedImageStyle((img) => { img.style.display = 'block'; img.style.marginLeft = 'auto'; img.style.marginRight = 'auto' })} /></Tooltip>
          <Tooltip title="右对齐"><Button size="small" type="text" className={selectedImageFormat?.align === 'right' ? 'is-active' : undefined} aria-pressed={selectedImageFormat?.align === 'right'} aria-label="图片右对齐" icon={<AlignRightOutlined />} onClick={() => applySelectedImageStyle((img) => { img.style.display = 'block'; img.style.marginLeft = 'auto'; img.style.marginRight = '0' })} /></Tooltip>
          <span className="preview-image-floating-toolbar-sep" aria-hidden="true" />
          <Tooltip title={selectedImageFormat?.rounded ? '取消圆角' : '圆角 8px'}>
            <Button
              size="small"
              type="text"
              className={selectedImageFormat?.rounded ? 'is-active' : undefined}
              aria-pressed={Boolean(selectedImageFormat?.rounded)}
              onClick={() => applySelectedImageStyle((img) => {
                const isRounded = readSelectedImageFormat(img).rounded
                img.style.borderRadius = isRounded ? '0px' : '8px'
              })}
            >
              圆角
            </Button>
          </Tooltip>
          <span className="preview-image-floating-toolbar-sep" aria-hidden="true" />
          <Button size="small" type="text" onClick={openImagePickerForReplacement}>替换</Button>
          <Button size="small" type="text" onClick={() => { if (activeImageRef.current) openImageCrop(activeImageRef.current) }}>裁剪</Button>
          <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => { if (activeImageRef.current) deleteImage(activeImageRef.current) }} />
        </div>
      )}
      <div
        className={`preview-device${darkMode ? ' preview-device-dark-mode' : ''}`}
        style={{ height: displayedPreviewHeight }}
        onPointerLeave={() => {
          if (modeRef.current === 'edit' && !compactRef.current) removeBlockHandle()
        }}
      >
        <iframe
          ref={iframeRef}
          title="排版预览"
          className={`preview-iframe preview-light-iframe${darkModePreviewVisible ? ' preview-iframe-faded' : ''}`}
          sandbox={SANDBOX_SAME_ORIGIN_ALLOW_NEW_WINDOW}
          scrolling="no"
          srcDoc={srcDocRef.current}
          style={{ height: contentHeight, filter: `brightness(${brightness / 100})` }}
          onLoad={handleLoad}
        />
        {darkModePreviewDocument && (
          <iframe
            ref={darkModeIframeRef}
            title="排版预览（微信 Dark Mode）"
            className={`preview-iframe preview-dark-mode-iframe${darkModePreviewVisible ? ' preview-dark-mode-iframe-visible' : ''}`}
            sandbox={DARK_MODE_PREVIEW_SANDBOX}
            scrolling="no"
            srcDoc={darkModePreviewDocument.srcDoc}
            style={{ height: darkModeContentHeight, filter: `brightness(${brightness / 100})` }}
          />
        )}
      </div>
      {previewLoading && (
        <div className="preview-loading-overlay" role="status" aria-live="polite">
          <Spin size="large" />
          <span>正在加载文章预览</span>
        </div>
      )}
      {!compact && blockToolbarPosition && blockSelectionCount > 0 && (
        <div
          ref={blockToolbarRef}
          className="preview-block-toolbar"
          style={{ top: blockToolbarPosition.top, left: blockToolbarPosition.left }}
        >
          <span className="preview-block-toolbar-count">{blockSelectionCount} 块</span>
          <div className="preview-block-toolbar-actions">
            {blockSvgImageCount > 0 && <Button aria-label="展开选图" type="primary" size="small" icon={<PictureOutlined />} onClick={openSvgImagePicker}>展开选图</Button>}
            <Tooltip title="选中外层容器"><Button aria-label="选中外层容器" type="text" size="small" onClick={selectParentEditableBlock}>外层</Button></Tooltip>
            <Tooltip title="上移"><Button aria-label="上移块" type="text" size="small" icon={<ArrowUpOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => moveSelectedBlocks('up')} /></Tooltip>
            <Tooltip title="下移"><Button aria-label="下移块" type="text" size="small" icon={<ArrowDownOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => moveSelectedBlocks('down')} /></Tooltip>
            <Tooltip title="复制"><Button aria-label="复制块" type="text" size="small" icon={<CopyOutlined />} onClick={duplicateSelectedBlocks} /></Tooltip>
            <Tooltip title="删除"><Button aria-label="删除块" danger type="text" size="small" icon={<DeleteOutlined />} onClick={deleteSelectedBlocks} /></Tooltip>
            <Tooltip title="在上方插入段落"><Button aria-label="在上方插入段落" className="preview-block-toolbar-insert" type="text" size="small" icon={<PlusOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => insertAdjacentParagraph('before')}>上方</Button></Tooltip>
            <Tooltip title="在下方插入段落"><Button aria-label="在下方插入段落" className="preview-block-toolbar-insert" type="text" size="small" icon={<PlusOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => insertAdjacentParagraph('after')}>下方</Button></Tooltip>
            <Tooltip title="在选块后插入图片"><Button aria-label="在选块后插入图片" type="text" size="small" icon={<PictureOutlined />} onClick={() => openImagePickerForInsert(true)} /></Tooltip>
            <Tooltip title="撤销"><Button aria-label="撤销块操作" type="text" size="small" icon={<UndoOutlined />} disabled={!canUndoState} onClick={() => restoreEditHistory('undo')} /></Tooltip>
            <Tooltip title="重做"><Button aria-label="重做块操作" type="text" size="small" icon={<RedoOutlined />} disabled={!canRedoState} onClick={() => restoreEditHistory('redo')} /></Tooltip>
            <Popover title="块样式" trigger="click" placement="bottom" content={blockStyleContent}>
              <Tooltip title="块样式"><Button aria-label="编辑块样式" type="text" size="small" icon={<BgColorsOutlined />} /></Tooltip>
            </Popover>
            <Tooltip title="交给 AI"><Button aria-label="将选块附加给 AI" type="primary" size="small" icon={<RobotOutlined />} onClick={attachSelectedBlocksToAi} /></Tooltip>
            <Tooltip title="收藏到组件库"><Button aria-label="收藏选中内容到组件库" type="text" size="small" icon={<StarOutlined />} onClick={collectSelectedBlocks} /></Tooltip>
          </div>
        </div>
      )}
      {!compact && textToolbarPosition && (
        <div
          ref={textToolbarRef}
          className="preview-text-toolbar"
          style={{ top: textToolbarPosition.top, left: textToolbarPosition.left }}
        >
          {textToolbarContent}
        </div>
      )}
      {compact && mode === 'edit' && (
        <div className="preview-mobile-edit-dock" aria-label="移动端直接编辑工具">
          <Segmented<MobileEditTarget>
            className="preview-mobile-edit-target"
            size="small"
            value={mobileEditTarget}
            onChange={(value) => changeMobileEditTarget(value)}
            options={[
              { label: '文字编辑', value: 'text' },
              { label: '选区块', value: 'block' },
            ]}
          />
          {mobileEditTarget === 'text' ? (
            <div className="preview-mobile-edit-actions">
              <Tooltip title="文字格式">
                <Button aria-label="文字格式" icon={<BgColorsOutlined />} disabled={!textToolbarPosition} onPointerDown={preserveMobileTextSelection} onClick={() => openMobileEditorPanel('text-style')} />
              </Tooltip>
              <Tooltip title="插入图片">
                <Button aria-label="插入图片" icon={<PictureOutlined />} onPointerDown={preserveMobileTextSelection} onClick={() => openImagePickerForInsert()} />
              </Tooltip>
              <Tooltip title="撤销">
                <Button aria-label="撤销" icon={<UndoOutlined />} disabled={!canUndoState} onClick={() => restoreEditHistory('undo')} />
              </Tooltip>
              <Tooltip title="重做">
                <Button aria-label="重做" icon={<RedoOutlined />} disabled={!canRedoState} onClick={() => restoreEditHistory('redo')} />
              </Tooltip>
            </div>
          ) : (
            <div className="preview-mobile-edit-actions preview-mobile-block-actions">
              <span className="preview-mobile-block-selection-count">{blockSelectionCount ? `已选 ${blockSelectionCount} 块` : '未选块'}</span>
              <Button className="preview-mobile-block-multi-select" size="small" type={mobileBlockMultiSelect ? 'primary' : 'default'} onClick={() => {
                const next = !mobileBlockMultiSelectRef.current
                mobileBlockMultiSelectRef.current = next
                setMobileBlockMultiSelect(next)
              }}>
                多选
              </Button>
              {blockSelectionCount > 0 && (
                <>
                  <Tooltip title="上移"><Button aria-label="上移块" type="text" icon={<ArrowUpOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => moveSelectedBlocks('up')} /></Tooltip>
                  <Tooltip title="下移"><Button aria-label="下移块" type="text" icon={<ArrowDownOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => moveSelectedBlocks('down')} /></Tooltip>
                  <Tooltip title="复制"><Button aria-label="复制块" type="text" icon={<CopyOutlined />} onClick={duplicateSelectedBlocks} /></Tooltip>
                  <Tooltip title="删除"><Button aria-label="删除块" danger type="text" icon={<DeleteOutlined />} onClick={deleteSelectedBlocks} /></Tooltip>
                  <Tooltip title="块样式"><Button aria-label="编辑块样式" type="text" icon={<BgColorsOutlined />} onClick={() => openMobileEditorPanel('block-style')} /></Tooltip>
                  {blockSvgImageCount > 0 && <Button aria-label="展开选图" icon={<PictureOutlined />} onClick={openSvgImagePicker}>展开选图</Button>}
                  <Tooltip title="更多块操作"><Button aria-label="更多块操作" type="text" icon={<MoreOutlined />} onClick={() => openMobileEditorPanel('block-actions')} /></Tooltip>
                </>
              )}
              <Button className="preview-mobile-block-finish" size="small" type="primary" icon={<CheckOutlined />} onClick={finishMobileBlockEditing}>完成</Button>
            </div>
          )}
        </div>
      )}
      {compact && mobileEditorPanel && (
        <Drawer
          className="preview-mobile-editor-drawer"
          title={mobileEditorPanel === 'text-style' ? '文字格式' : mobileEditorPanel === 'block-style' ? '块样式' : mobileEditorPanel === 'block-actions' ? '块操作' : '图片操作'}
          placement="bottom"
          size="min(72dvh, 640px)"
          open
          onClose={closeMobileEditorPanel}
        >
          {mobileEditorPanel === 'text-style' && <div className="preview-mobile-style-panel">{textToolbarContent}</div>}
          {mobileEditorPanel === 'block-style' && <div className="preview-mobile-style-panel">{blockStyleContent}</div>}
          {mobileEditorPanel === 'block-actions' && (
            <div className="preview-mobile-action-sheet">
              <Button icon={<PlusOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => insertAdjacentParagraph('before')}>在上方插入段落</Button>
              <Button icon={<PlusOutlined />} disabled={!canReorderSelectedBlocks} onClick={() => insertAdjacentParagraph('after')}>在下方插入段落</Button>
              <Button icon={<PictureOutlined />} onClick={() => openImagePickerForInsert(true)}>在选块后插入图片</Button>
              <Button icon={<RobotOutlined />} type="primary" onClick={attachSelectedBlocksToAi}>交给 AI</Button>
              <Button icon={<StarOutlined />} onClick={collectSelectedBlocks}>收藏到组件库</Button>
              <Button icon={<UndoOutlined />} disabled={!canUndoState} onClick={() => restoreEditHistory('undo')}>撤销</Button>
              <Button icon={<RedoOutlined />} disabled={!canRedoState} onClick={() => restoreEditHistory('redo')}>重做</Button>
            </div>
          )}
          {mobileEditorPanel === 'image-actions' && (
            <div className="preview-mobile-action-sheet">
              <Button icon={<RobotOutlined />} type="primary" onClick={() => {
                const image = activeImageRef.current
                if (image) openAiImageAction('generate', image)
              }}>AI 换图</Button>
              <Button icon={<RobotOutlined />} onClick={() => {
                const image = activeImageRef.current
                if (image) openAiImageAction('edit', image)
              }}>AI 图片编辑</Button>
              <Button icon={<PictureOutlined />} onClick={openImagePickerForReplacement}>替换图片</Button>
              <Button icon={<BgColorsOutlined />} onClick={() => {
                const image = activeImageRef.current
                if (image) openImageCrop(image)
              }}>裁剪图片</Button>
              <Button danger icon={<DeleteOutlined />} onClick={() => {
                const image = activeImageRef.current
                if (image) deleteImage(image)
              }}>删除图片</Button>
              <Button icon={<StarOutlined />} onClick={() => {
                const image = activeImageRef.current
                if (image) collectImage(image)
                closeMobileEditorPanel()
              }}>收藏到组件库</Button>
            </div>
          )}
        </Drawer>
      )}
      <Drawer
        className="preview-svg-image-drawer"
        title="选择 SVG 中的图片"
        placement={compact ? 'bottom' : 'right'}
        size={compact ? 'min(70dvh, 560px)' : 400}
        open={svgImageLayers.length > 0}
        onClose={closeSvgImagePicker}
      >
        <p className="preview-svg-image-hint">动画已暂停。选择图片会追加到 AI 引用，不会清空之前选中的图片。</p>
        <div className="preview-svg-image-list">
          {svgImageLayers.map((layer, index) => (
            <div className="preview-svg-image-item" key={index}>
              <button
                type="button"
                className="preview-svg-image-select"
                onClick={() => selectSvgImageLayer(layer)}
                aria-label={`选择 SVG 图片 ${index + 1}${layer.label ? `：${layer.label}` : ''}`}
              >
                <span className="preview-svg-image-thumb">
                  {layer.source ? <img src={layer.source} alt="" /> : <PictureOutlined />}
                </span>
                <span className="preview-svg-image-info">
                  <strong>{layer.label || `图片 ${index + 1}`}</strong>
                  <small>SVG 图片 {index + 1}</small>
                </span>
              </button>
              <Button
                aria-label={`放大预览 SVG 图片 ${index + 1}`}
                type="link"
                size="small"
                icon={<ZoomInOutlined />}
                disabled={!layer.source}
                onClick={() => setZoomedSvgImage({ layer, index })}
              >放大</Button>
            </div>
          ))}
        </div>
      </Drawer>
      <Modal
        title={zoomedSvgImage ? `预览 SVG 图片 ${zoomedSvgImage.index + 1}` : '预览图片'}
        open={Boolean(zoomedSvgImage)}
        onCancel={() => setZoomedSvgImage(null)}
        footer={null}
        width="min(92vw, 960px)"
      >
        {zoomedSvgImage && (
          <div className="preview-svg-image-zoom">
            <Image
              src={zoomedSvgImage.layer.source}
              alt={zoomedSvgImage.layer.label || `SVG 图片 ${zoomedSvgImage.index + 1}`}
              style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
            />
          </div>
        )}
      </Modal>
      {imageCropSession && (
        <ImageCropModal
          open
          source={imageCropSession.sourceBlob}
          initialRect={imageCropSession.initialRect}
          initialRotationDegrees={imageCropSession.initialRotationDegrees}
          saving={croppingImage}
          onCancel={() => {
            if (croppingImage) return
            setImageCropSession(null)
            cropTargetRef.current = null
          }}
          onApply={(rect, rotationDegrees) => { void applyImageCrop(rect, rotationDegrees) }}
          onReset={imageCropSession.hasExistingCrop ? resetImageCrop : null}
        />
      )}
      <input
        ref={imageInputRef}
        className="preview-image-input"
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,image/avif,image/bmp"
        onChange={(event) => { void handleImageFileChange(event) }}
      />
    </div>
  )
})

export default memo(PreviewFrame)
