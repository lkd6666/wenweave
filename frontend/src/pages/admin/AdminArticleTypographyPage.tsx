import { useEffect, useState } from 'react'
import { Button, Card, ColorPicker, Form, InputNumber, Space, Tag, Typography } from 'antd'
import { ReloadOutlined, SaveOutlined } from '@ant-design/icons'
import type { Color } from 'antd/es/color-picker'
import { articleTypographyApi } from '../../api/articleTypography'
import { ApiError } from '../../api/client'
import { appMessage } from '../../theme/appFeedback'
import type { ArticleTypographySettings } from '../../types'

const { Title, Text } = Typography

type TypographyForm = Omit<ArticleTypographySettings, 'updated_at'>

const DEFAULT_SETTINGS: TypographyForm = {
  horizontal_padding_px: 4,
  paragraph_spacing_px: 20,
  font_size_px: 15,
  line_height_em: 2,
  letter_spacing_px: 1,
  text_indent_em: 2,
  text_color: '#000000',
}

interface TypographyPreset {
  key: string
  label: string
  description: string
  values: TypographyForm
}

const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    key: 'magazine',
    label: '杂志舒展',
    description: '宽留白、大行高，适合深度长文与品牌故事',
    values: {
      horizontal_padding_px: 12,
      paragraph_spacing_px: 24,
      font_size_px: 15,
      line_height_em: 2.1,
      letter_spacing_px: 1.5,
      text_indent_em: 0,
      text_color: '#2B2B2B',
    },
  },
  {
    key: 'standard',
    label: '标准舒适',
    description: '均衡留白与首行缩进，适合日常公众号推送',
    values: {
      horizontal_padding_px: 6,
      paragraph_spacing_px: 20,
      font_size_px: 15,
      line_height_em: 1.9,
      letter_spacing_px: 1,
      text_indent_em: 2,
      text_color: '#1F2329',
    },
  },
  {
    key: 'compact',
    label: '资讯紧凑',
    description: '信息密度更高，适合快讯、通知与活动回顾',
    values: {
      horizontal_padding_px: 4,
      paragraph_spacing_px: 14,
      font_size_px: 14,
      line_height_em: 1.7,
      letter_spacing_px: 0.5,
      text_indent_em: 0,
      text_color: '#333333',
    },
  },
]

function normalizeHexColor(value: unknown, fallback = DEFAULT_SETTINGS.text_color): string {
  if (typeof value === 'string' && value.trim()) {
    return value.trim().toUpperCase()
  }
  if (value && typeof value === 'object' && 'toHexString' in value && typeof (value as Color).toHexString === 'function') {
    return (value as Color).toHexString().toUpperCase()
  }
  return fallback
}

function toFiniteNumber(value: unknown, fallback: number): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? String(error.detail) : fallback
}

export default function AdminArticleTypographyPage() {
  const [form] = Form.useForm<TypographyForm>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const watchedHorizontalPadding = Form.useWatch('horizontal_padding_px', form)
  const watchedParagraphSpacing = Form.useWatch('paragraph_spacing_px', form)
  const watchedFontSize = Form.useWatch('font_size_px', form)
  const watchedLineHeight = Form.useWatch('line_height_em', form)
  const watchedLetterSpacing = Form.useWatch('letter_spacing_px', form)
  const watchedTextIndent = Form.useWatch('text_indent_em', form)
  const watchedTextColor = Form.useWatch('text_color', form)

  const previewValues: TypographyForm = {
    horizontal_padding_px: toFiniteNumber(watchedHorizontalPadding, DEFAULT_SETTINGS.horizontal_padding_px),
    paragraph_spacing_px: toFiniteNumber(watchedParagraphSpacing, DEFAULT_SETTINGS.paragraph_spacing_px),
    font_size_px: toFiniteNumber(watchedFontSize, DEFAULT_SETTINGS.font_size_px),
    line_height_em: toFiniteNumber(watchedLineHeight, DEFAULT_SETTINGS.line_height_em),
    letter_spacing_px: toFiniteNumber(watchedLetterSpacing, DEFAULT_SETTINGS.letter_spacing_px),
    text_indent_em: toFiniteNumber(watchedTextIndent, DEFAULT_SETTINGS.text_indent_em),
    text_color: normalizeHexColor(watchedTextColor, DEFAULT_SETTINGS.text_color),
  }

  useEffect(() => {
    let cancelled = false
    void articleTypographyApi.get()
      .then((settings) => {
        if (!cancelled) form.setFieldsValue(settings)
      })
      .catch((error) => {
        if (!cancelled) appMessage.error(errorMessage(error, '加载正文排版设置失败'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [form])

  const save = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const saved = await articleTypographyApi.update({
        ...values,
        text_color: normalizeHexColor(values.text_color),
      })
      form.setFieldsValue(saved)
      appMessage.success('正文排版设置已保存')
    } catch (error) {
      if (error instanceof ApiError) appMessage.error(String(error.detail))
    } finally {
      setSaving(false)
    }
  }

  const isPresetMatched = (preset: TypographyPreset) => (
    previewValues.horizontal_padding_px === preset.values.horizontal_padding_px
    && previewValues.paragraph_spacing_px === preset.values.paragraph_spacing_px
    && previewValues.font_size_px === preset.values.font_size_px
    && previewValues.line_height_em === preset.values.line_height_em
    && previewValues.letter_spacing_px === preset.values.letter_spacing_px
    && previewValues.text_indent_em === preset.values.text_indent_em
    && previewValues.text_color.toUpperCase() === preset.values.text_color.toUpperCase()
  )

  const paragraphStyle: React.CSSProperties = {
    margin: 0,
    marginTop: `${previewValues.paragraph_spacing_px}px`,
    fontSize: `${previewValues.font_size_px}px`,
    lineHeight: `${previewValues.line_height_em}em`,
    letterSpacing: `${previewValues.letter_spacing_px}px`,
    textIndent: `${previewValues.text_indent_em}em`,
    color: previewValues.text_color,
    textAlign: 'justify',
    wordBreak: 'break-word',
  }

  return (
    <div className="admin-page article-typography-settings-page">
      <header className="admin-page-header">
        <div>
          <Title level={3}>正文排版</Title>
          <Text type="secondary">统一设置 AI 生成微信公众号正文时使用的默认段落样式，右侧实时预览移动端阅读效果。</Text>
        </div>
      </header>

      <div className="article-typography-layout">
        <Card className="article-typography-settings-card" loading={loading}>
          <div style={{ marginBottom: 16 }}>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>一键排版预设</Text>
            <Space wrap size={[8, 8]}>
              {TYPOGRAPHY_PRESETS.map((preset) => {
                const active = isPresetMatched(preset)
                return (
                  <Button
                    key={preset.key}
                    type={active ? 'primary' : 'default'}
                    ghost={active}
                    size="small"
                    title={preset.description}
                    onClick={() => form.setFieldsValue(preset.values)}
                  >
                    {preset.label}
                  </Button>
                )
              })}
            </Space>
          </div>

          <Form form={form} layout="vertical" onFinish={() => void save()} initialValues={DEFAULT_SETTINGS}>
            <div className="article-typography-settings-grid">
              <Form.Item label="正文左右间距" name="horizontal_padding_px" rules={[{ required: true }]}>
                <InputNumber min={0} max={24} step={0.1} precision={1} addonAfter="px" />
              </Form.Item>
              <Form.Item label="段前距" name="paragraph_spacing_px" rules={[{ required: true }]}>
                <InputNumber min={0} max={48} step={0.1} precision={1} addonAfter="px" />
              </Form.Item>
              <Form.Item label="正文大小" name="font_size_px" rules={[{ required: true }]}>
                <InputNumber min={12} max={20} step={0.1} precision={1} addonAfter="px" />
              </Form.Item>
              <Form.Item label="正文行高" name="line_height_em" rules={[{ required: true }]}>
                <InputNumber min={1.2} max={3} step={0.1} precision={1} addonAfter="em" />
              </Form.Item>
              <Form.Item label="正文文字间距" name="letter_spacing_px" rules={[{ required: true }]}>
                <InputNumber min={0} max={4} step={0.1} precision={1} addonAfter="px" />
              </Form.Item>
              <Form.Item label="正文首行缩进" name="text_indent_em" rules={[{ required: true }]}>
                <InputNumber min={0} max={4} step={0.1} precision={1} addonAfter="em" />
              </Form.Item>
              <Form.Item label="正文颜色" name="text_color" rules={[{ required: true }]}>
                <ColorPicker
                  format="hex"
                  showText={(color: Color) => color.toHexString().toUpperCase()}
                  onChange={(color) => form.setFieldValue('text_color', color.toHexString().toUpperCase())}
                  onChangeComplete={(color) => form.setFieldValue('text_color', color.toHexString().toUpperCase())}
                />
              </Form.Item>
            </div>
            <Space wrap>
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>保存设置</Button>
              <Button icon={<ReloadOutlined />} onClick={() => form.setFieldsValue(DEFAULT_SETTINGS)}>恢复系统默认</Button>
            </Space>
          </Form>
        </Card>

        <section className="article-typography-preview-phone" aria-label="公众号正文实时预览">
          <div className="article-typography-preview-bar">
            <span>公众号正文样张</span>
            <Tag variant="filled" style={{ marginInlineEnd: 0 }}>
              {previewValues.font_size_px}px · 行高 {previewValues.line_height_em}em
            </Tag>
          </div>
          <div
            style={{
              padding: '18px 12px 28px',
              fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
            }}
          >
            <h4 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 600, lineHeight: 1.4, color: '#15191d' }}>
              春季内容策划：如何让推文兼具美感与可读性
            </h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#8c8c8c', paddingBottom: 12, borderBottom: '1px solid #f0f0f0' }}>
              <span>公众号编辑部</span>
              <span>·</span>
              <span>实时排版样张</span>
            </div>
            <div
              data-testid="typography-preview-body"
              style={{ paddingInline: `${previewValues.horizontal_padding_px}px` }}
            >
              <p style={paragraphStyle}>
                良好的移动端排版首先来自克制而清晰的呼吸感。合适的左右留白、舒适的字号与行高配比，能够让读者在通勤与碎片化阅读中保持轻松专注，不因页面拥挤而产生视觉疲劳。
              </p>
              <p style={paragraphStyle}>
                当字距、段前距与首行缩进协同调整时，长篇观点与图文叙事会自然形成清晰的阅读节奏。修改左侧任意参数，右侧样张都会即时反馈，保存后将作为全站 AI 生成正文的默认基准样式。
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
