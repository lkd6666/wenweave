import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react'
import ReactCrop, { centerCrop, makeAspectCrop, type Crop, type PercentCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { Button, InputNumber, Modal, Popconfirm, Segmented, Space, Spin } from 'antd'
import { RedoOutlined, ReloadOutlined, UndoOutlined } from '@ant-design/icons'
import { appMessage } from '../theme/appFeedback'
import type { CropRect } from '../utils/imageCrop'
import { FULL_CROP_RECT, cropPercentagesToRect, cropRectToPercentages, normalizeCropRect } from '../utils/imageCrop'
import { transformImageBlob } from '../utils/imageTransform'
import './ResourcePanelsPolish.css'

type AspectPreset = 'free' | 'wechatCover' | 'square' | 'threeFour' | 'fourThree' | 'sixteenNine' | 'custom'

interface ImageCropModalProps {
  open: boolean
  source: Blob
  initialRect: CropRect | null
  initialRotationDegrees: number
  saving: boolean
  onCancel: () => void
  onApply: (rect: CropRect, rotationDegrees: number) => void
  onReset: (() => void) | null
}

interface MediaDimensions {
  width: number
  height: number
  naturalWidth: number
  naturalHeight: number
}

function percentCrop(rect: CropRect): PercentCrop {
  return { unit: '%', ...cropRectToPercentages(rect) }
}

function aspectForPreset(preset: AspectPreset, customWidth: number, customHeight: number): number | undefined {
  if (preset === 'wechatCover') return 2.35
  if (preset === 'square') return 1
  if (preset === 'threeFour') return 3 / 4
  if (preset === 'fourThree') return 4 / 3
  if (preset === 'sixteenNine') return 16 / 9
  if (preset === 'custom' && customWidth > 0 && customHeight > 0) return customWidth / customHeight
  return undefined
}

export function buildCenteredAspectCrop(aspect: number, mediaWidth: number, mediaHeight: number): PercentCrop {
  return centerCrop(
    makeAspectCrop(
      { unit: '%', width: 90 },
      aspect,
      mediaWidth,
      mediaHeight,
    ),
    mediaWidth,
    mediaHeight,
  )
}

export default function ImageCropModal({
  open,
  source,
  initialRect,
  initialRotationDegrees,
  saving,
  onCancel,
  onApply,
  onReset,
}: ImageCropModalProps) {
  const normalizedInitial = useMemo(() => normalizeCropRect(initialRect) ?? FULL_CROP_RECT, [initialRect])
  const [preset, setPreset] = useState<AspectPreset>('free')
  const [customWidth, setCustomWidth] = useState(4)
  const [customHeight, setCustomHeight] = useState(3)
  const [crop, setCrop] = useState<PercentCrop>(() => percentCrop(normalizedInitial))
  const [rotationDegrees, setRotationDegrees] = useState(initialRotationDegrees)
  const [previewUrl, setPreviewUrl] = useState('')
  const [preparingPreview, setPreparingPreview] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [mediaSize, setMediaSize] = useState<MediaDimensions | null>(null)
  const activeUrlRef = useRef('')
  const previousSourceRef = useRef<Blob | null>(null)

  useEffect(() => {
    if (!open) return
    setPreset('free')
    setCrop(percentCrop(normalizedInitial))
    setRotationDegrees(initialRotationDegrees)
  }, [initialRotationDegrees, normalizedInitial, open, source])

  useEffect(() => {
    if (previousSourceRef.current !== source) {
      previousSourceRef.current = source
      setMediaSize(null)
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current)
        activeUrlRef.current = ''
      }
      setPreviewUrl('')
    }

    let cancelled = false
    setPreparingPreview(true)
    setPreviewError('')
    void (async () => {
      try {
        const preview = rotationDegrees ? await transformImageBlob(source, { rotationDegrees }) : source
        if (cancelled) return
        const nextUrl = URL.createObjectURL(preview)
        const previousUrl = activeUrlRef.current
        activeUrlRef.current = nextUrl
        setPreviewUrl(nextUrl)
        if (previousUrl && previousUrl !== nextUrl) {
          URL.revokeObjectURL(previousUrl)
        }
      } catch (error) {
        if (!cancelled) setPreviewError(error instanceof Error ? error.message : '无法生成旋转后的图片预览')
      } finally {
        if (!cancelled) setPreparingPreview(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [rotationDegrees, source])

  useEffect(() => () => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current)
      activeUrlRef.current = ''
    }
  }, [])

  const aspect = aspectForPreset(preset, customWidth, customHeight)

  const applyAspectCrop = useCallback((nextAspect: number | undefined, dimensions: MediaDimensions | null) => {
    if (!nextAspect || !dimensions || dimensions.width <= 0 || dimensions.height <= 0) return
    setCrop(buildCenteredAspectCrop(nextAspect, dimensions.width, dimensions.height))
  }, [])

  const handleImageLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget
    const width = img.width || img.clientWidth || img.naturalWidth
    const height = img.height || img.clientHeight || img.naturalHeight
    const naturalWidth = img.naturalWidth || width
    const naturalHeight = img.naturalHeight || height
    if (width <= 0 || height <= 0) return
    const nextSize: MediaDimensions = { width, height, naturalWidth, naturalHeight }
    setMediaSize(nextSize)
    if (aspect) {
      setCrop(buildCenteredAspectCrop(aspect, width, height))
    }
  }

  const setCropPreset = (nextPreset: AspectPreset) => {
    setPreset(nextPreset)
    const nextAspect = aspectForPreset(nextPreset, customWidth, customHeight)
    applyAspectCrop(nextAspect, mediaSize)
  }

  const updateCustomRatio = (width: number, height: number) => {
    setCustomWidth(width)
    setCustomHeight(height)
    if (preset === 'custom') {
      applyAspectCrop(aspectForPreset('custom', width, height), mediaSize)
    }
  }

  const apply = () => {
    const rect = cropPercentagesToRect(crop)
    if (rect) onApply(rect, rotationDegrees)
  }

  const rotate = (delta: number) => {
    setRotationDegrees((current) => ((current + delta) % 360 + 360) % 360)
    // Coordinates describe the displayed image. After changing orientation,
    // start with the whole rotated image selected (or re-apply aspect onLoad).
    setCrop(percentCrop(FULL_CROP_RECT))
  }

  const resetRotation = () => {
    if (rotationDegrees === 0) return
    setRotationDegrees(0)
    setCrop(percentCrop(FULL_CROP_RECT))
  }

  const outputPixels = useMemo(() => {
    if (!mediaSize || crop.width <= 0 || crop.height <= 0) return null
    const width = Math.max(1, Math.round((crop.width / 100) * mediaSize.naturalWidth))
    const height = Math.max(1, Math.round((crop.height / 100) * mediaSize.naturalHeight))
    return { width, height }
  }, [crop.height, crop.width, mediaSize])

  return (
    <Modal
      title="裁剪图片"
      open={open}
      width={760}
      className="image-crop-modal"
      destroyOnHidden
      mask={{ closable: !saving }}
      closable={!saving}
      onCancel={onCancel}
      footer={(
        <Space wrap>
          <Button disabled={saving} onClick={onCancel}>取消</Button>
          {onReset && (
            <Popconfirm
              title="恢复为未裁剪的原图？"
              description="将清除当前的裁剪范围与旋转角度。"
              okText="确认恢复"
              cancelText="取消"
              disabled={saving}
              onConfirm={() => {
                onReset()
                appMessage.success('已恢复原图')
              }}
            >
              <Button danger disabled={saving}>恢复原图</Button>
            </Popconfirm>
          )}
          <Button type="primary" loading={saving} disabled={preparingPreview || crop.width <= 0 || crop.height <= 0} onClick={apply}>
            {rotationDegrees ? '应用裁剪与旋转' : '应用裁剪'}
          </Button>
        </Space>
      )}
    >
      <div className="image-crop-controls">
        <Segmented
          value={preset}
          options={[
            { label: '自由', value: 'free' },
            { label: '2.35:1 首图', value: 'wechatCover' },
            { label: '1:1', value: 'square' },
            { label: '3:4 竖图', value: 'threeFour' },
            { label: '4:3', value: 'fourThree' },
            { label: '16:9', value: 'sixteenNine' },
            { label: '自定义', value: 'custom' },
          ]}
          onChange={(value) => setCropPreset(value as AspectPreset)}
        />
        {preset === 'custom' && (
          <Space size={6}>
            <InputNumber aria-label="裁剪宽度比例" min={1} max={100} precision={2} value={customWidth} onChange={(value) => updateCustomRatio(typeof value === 'number' ? value : 1, customHeight)} />
            <span>:</span>
            <InputNumber aria-label="裁剪高度比例" min={1} max={100} precision={2} value={customHeight} onChange={(value) => updateCustomRatio(customWidth, typeof value === 'number' ? value : 1)} />
          </Space>
        )}
        <Space size={4} className="image-crop-rotation-controls">
          <Button icon={<UndoOutlined />} disabled={saving || preparingPreview} onClick={() => rotate(-90)}>左转 90°</Button>
          <Button icon={<RedoOutlined />} disabled={saving || preparingPreview} onClick={() => rotate(90)}>右转 90°</Button>
          {rotationDegrees !== 0 && (
            <>
              <span>{rotationDegrees}°</span>
              <Button size="small" icon={<ReloadOutlined />} disabled={saving || preparingPreview} onClick={resetRotation}>重置角度</Button>
            </>
          )}
        </Space>
      </div>
      <div className="image-crop-meta-bar">
        <span>拖动边框或选区可调整裁剪区域</span>
        {outputPixels && (
          <span className="image-crop-output-size">
            预计输出：{outputPixels.width} × {outputPixels.height} px
          </span>
        )}
      </div>
      <div className="image-crop-canvas">
        {previewError ? (
          <span className="image-crop-preview-error">{previewError}</span>
        ) : !previewUrl ? (
          <Spin description="正在加载图片…" />
        ) : (
          <>
            <ReactCrop
              crop={crop as Crop}
              aspect={aspect}
              minWidth={1}
              minHeight={1}
              keepSelection
              ruleOfThirds
              onChange={(_pixelCrop, percent) => setCrop(percent)}
            >
              <img className="image-crop-media" src={previewUrl} alt="" onLoad={handleImageLoad} />
            </ReactCrop>
            {preparingPreview && (
              <div className="image-crop-canvas-overlay">
                <Spin description="正在旋转图片…" />
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
