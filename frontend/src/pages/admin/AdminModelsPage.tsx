import { useEffect, useMemo, useState } from 'react'
import { showFriendlyErrorModal, showFriendlyErrorToast } from '../../utils/friendlyErrorFeedback'
import dayjs from 'dayjs'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Collapse,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
  Tabs,
  TimePicker,
  Tooltip,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  ClockCircleOutlined,
  CloudDownloadOutlined,
  CloudServerOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  KeyOutlined,
  LinkOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  RightOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  StarFilled,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { aiProvidersApi } from '../../api/aiProviders'
import type { CreateImageModelPayload, UpdateProviderPayload } from '../../api/aiProviders'
import { ApiError } from '../../api/client'
import { userGroupsApi } from '../../api/userGroups'
import { usersApi } from '../../api/users'
import { appMessage } from '../../theme/appFeedback'
import type { AIImageModelItem, AIModelItem, AIProviderItem, AvailabilityTimeRange, DiscoveredModelItem, ImageDeliveryMode, ModelDiscoveryResult, ProviderPresetItem, ProviderType, User, UserGroup } from '../../types'
import { deriveModelTokenBudget, formatKTokens, tokensToWholeK } from '../../utils/modelTokenBudget'

const { Title, Text } = Typography

const PROVIDER_TYPE_OPTIONS = [
  { value: 'openai_compatible', label: 'OpenAI 兼容接口（DeepSeek/Qwen/Kimi/GLM/vLLM 等）' },
  { value: 'openai_responses', label: 'OpenAI Responses API' },
  { value: 'anthropic', label: 'Anthropic（Claude 系列）' },
  { value: 'gemini_native', label: 'Google Gemini 原生 API（generateContent）' },
]

const IMAGE_DELIVERY_OPTIONS: { value: ImageDeliveryMode; label: string }[] = [
  { value: 'auto', label: '自动' },
  { value: 'url', label: '优先 URL' },
  { value: 'base64', label: 'Base64' },
]

function providerProtocolLabel(providerType: string): string {
  if (providerType === 'anthropic') return 'Anthropic Messages'
  if (providerType === 'openai_responses') return 'OpenAI Responses API'
  if (providerType === 'gemini_native') return 'Gemini 原生 GenerateContent'
  return 'OpenAI Chat Completions 兼容'
}

function providerProtocolTone(providerType: string): string {
  if (providerType === 'anthropic') return 'is-violet'
  if (providerType === 'openai_responses') return 'is-emerald'
  if (providerType === 'gemini_native') return 'is-amber'
  return 'is-blue'
}

function providerProtocolShortLabel(providerType: string): string {
  if (providerType === 'anthropic') return 'Anthropic'
  if (providerType === 'openai_responses') return 'Responses'
  if (providerType === 'gemini_native') return 'Gemini 原生'
  return 'OpenAI 兼容'
}

function imageProtocolLabel(protocol: string): string {
  if (protocol === 'openai_images') return 'OpenAI Images'
  if (protocol === 'dashscope_images') return '阿里百炼文生图'
  if (protocol === 'volcengine_ark_images') return '火山方舟图片'
  return protocol
}

function copyText(value: string, label: string) {
  if (!value) return
  if (navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(value).then(
      () => appMessage.success(`已复制${label}`),
      () => appMessage.warning(`复制${label}失败，请手动复制`),
    )
  } else {
    appMessage.warning(`当前浏览器不支持一键复制${label}`)
  }
}

const PROTOCOL_FILTER_PILLS: Array<{ value: 'all' | ProviderType; label: string }> = [
  { value: 'all', label: '全部协议' },
  { value: 'openai_compatible', label: 'OpenAI 兼容' },
  { value: 'openai_responses', label: 'Responses' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'gemini_native', label: 'Gemini 原生' },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function thinkingEfforts(config: Record<string, unknown> | undefined): string[] {
  const efforts = config?.efforts
  return isRecord(efforts) ? Object.keys(efforts) : []
}

function thinkingEffortsFromJson(value: unknown): string[] {
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed: unknown = JSON.parse(value)
    return isRecord(parsed) ? thinkingEfforts(parsed) : []
  } catch {
    return []
  }
}

function availabilityTimeRangeFormValue(ranges: AvailabilityTimeRange[] | undefined) {
  return (ranges ?? []).map((item) => ({
    range: [dayjs(`2000-01-01T${item.start}:00`), dayjs(`2000-01-01T${item.end}:00`)],
  }))
}

function availabilityTimeRangesPayload(value: unknown): AvailabilityTimeRange[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const range = isRecord(item) ? item.range : undefined
    if (!Array.isArray(range) || range.length !== 2 || !dayjs.isDayjs(range[0]) || !dayjs.isDayjs(range[1])) {
      return []
    }
    return [{ start: range[0].format('HH:mm'), end: range[1].format('HH:mm') }]
  })
}

function availabilityTimeRangeSummary(ranges: AvailabilityTimeRange[] | undefined): string {
  return (ranges?.length ?? 0) > 0
    ? ranges!.map((item) => `${item.start}-${item.end}`).join(' / ')
    : '全天可用'
}

function AvailabilityTimeRangesFormItem() {
  return (
    <Form.Item label="可用时段（中国标准时间）" extra="留空即全天可用；支持跨午夜，例如 22:00-02:00。">
      <Form.List name="availability_time_ranges">
        {(fields, { add, remove }) => (
          <Space orientation="vertical" size={8} style={{ width: '100%' }}>
            {fields.map((field) => (
              <Space key={field.key} align="center" wrap>
                <Form.Item name={[field.name, 'range']} noStyle rules={[{ required: true, message: '请选择开始和结束时间' }]}>
                  <TimePicker.RangePicker format="HH:mm" minuteStep={1} allowClear={false} inputReadOnly order={false} />
                </Form.Item>
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  aria-label="删除可用时段"
                  onClick={() => remove(field.name)}
                />
              </Space>
            ))}
            <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({})}>添加时段</Button>
          </Space>
        )}
      </Form.List>
    </Form.Item>
  )
}

const THINKING_EFFORT_OPTIONS = [
  { label: '极简', value: 'minimal' },
  { label: '低', value: 'low' },
  { label: '中', value: 'medium' },
  { label: '高', value: 'high' },
  { label: '超高', value: 'xhigh' },
  { label: '最大（max）', value: 'max' },
]

export default function AdminModelsPage() {
  const [providers, setProviders] = useState<AIProviderItem[]>([])
  const [presets, setPresets] = useState<ProviderPresetItem[]>([])
  const [loading, setLoading] = useState(false)

  const [providerModalOpen, setProviderModalOpen] = useState(false)
  const [editingProvider, setEditingProvider] = useState<AIProviderItem | null>(null)
  const [providerForm] = Form.useForm()
  const [savingProvider, setSavingProvider] = useState(false)

  const [modelModalProviderId, setModelModalProviderId] = useState<number | null>(null)
  const [editingModel, setEditingModel] = useState<AIModelItem | null>(null)
  const [modelForm] = Form.useForm()
  const [savingModel, setSavingModel] = useState(false)
  const [advancedPanelKeys, setAdvancedPanelKeys] = useState<string[]>([])
  const [imageModelModalProviderId, setImageModelModalProviderId] = useState<number | null>(null)
  const [editingImageModel, setEditingImageModel] = useState<AIImageModelItem | null>(null)
  const [imageModelForm] = Form.useForm()
  const [savingImageModel, setSavingImageModel] = useState(false)
  const [providerTabs, setProviderTabs] = useState<Record<number, 'chat' | 'image'>>({})

  const [presetModalOpen, setPresetModalOpen] = useState(false)
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null)
  const [presetDiscovery, setPresetDiscovery] = useState<ModelDiscoveryResult | null>(null)
  const [presetForm] = Form.useForm()
  const [installingPreset, setInstallingPreset] = useState(false)
  const [discoveringPresetModels, setDiscoveringPresetModels] = useState(false)

  const [discoverModalProvider, setDiscoverModalProvider] = useState<AIProviderItem | null>(null)
  const [discovery, setDiscovery] = useState<ModelDiscoveryResult | null>(null)
  const [selectedDiscoveredModels, setSelectedDiscoveredModels] = useState<string[]>([])
  const [discoveredModelSearch, setDiscoveredModelSearch] = useState('')
  const [discoveringProviderId, setDiscoveringProviderId] = useState<number | null>(null)
  const [importingModels, setImportingModels] = useState(false)

  const [accessModalModel, setAccessModalModel] = useState<AIModelItem | null>(null)
  const [accessUsers, setAccessUsers] = useState<User[]>([])
  const [accessGroups, setAccessGroups] = useState<UserGroup[]>([])
  const [accessForm] = Form.useForm()
  const [loadingAccessTargets, setLoadingAccessTargets] = useState(false)
  const [savingAccess, setSavingAccess] = useState(false)

  const [testingKey, setTestingKey] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [protocolFilter, setProtocolFilter] = useState<'all' | ProviderType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all')
  const [collapsedProviders, setCollapsedProviders] = useState<Record<number, boolean>>({})
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg
  const inputLimitK = Form.useWatch('input_limit_k', modelForm)
  const outputLimitK = Form.useWatch('output_limit_k', modelForm)
  const modelSupportsImages = Form.useWatch('is_multimodal', modelForm)
  const selectedThinkingEfforts = (Form.useWatch('thinking_efforts', modelForm) ?? []) as string[]
  const thinkingConfigText = Form.useWatch('thinking_config_text', modelForm)
  const promptCacheEnabledValue = Form.useWatch('prompt_cache_enabled', modelForm)
  const selectedPresetProviderType = Form.useWatch('provider_type', presetForm) as ProviderType | undefined
  const hasAdvancedThinkingConfigured = Boolean(
    (typeof thinkingConfigText === 'string' && thinkingConfigText.trim())
    || selectedThinkingEfforts.length > 0
    || promptCacheEnabledValue,
  )
  const defaultThinkingEffortOptions = Array.from(new Set([
    ...selectedThinkingEfforts,
    ...thinkingEffortsFromJson(thinkingConfigText),
  ])).flatMap((effort) => {
    const option = THINKING_EFFORT_OPTIONS.find((item) => item.value === effort)
    return option ? [option] : []
  })
  const modelModalProvider = providers.find((provider) => provider.id === modelModalProviderId)
  const supportsPromptCache = modelModalProvider?.provider_type === 'openai_compatible'
    || modelModalProvider?.provider_type === 'openai_responses'
    || modelModalProvider?.provider_type === 'anthropic'
  const isAnthropicProvider = modelModalProvider?.provider_type === 'anthropic'
  const isGeminiNativeProvider = modelModalProvider?.provider_type === 'gemini_native'
  const automaticTokenBudget = deriveModelTokenBudget(inputLimitK, outputLimitK)
  const discoveredModelQuery = discoveredModelSearch.trim().toLocaleLowerCase()
  const filteredDiscoveredModels = (discovery?.models ?? []).filter((model) => (
    !discoveredModelQuery
    || model.display_name.toLocaleLowerCase().includes(discoveredModelQuery)
    || model.model_name.toLocaleLowerCase().includes(discoveredModelQuery)
  ))
  const existingDiscoveredModelNames = new Set(
    discoverModalProvider?.models.map((model) => model.model_name) ?? [],
  )
  const filteredSelectableModelNames = filteredDiscoveredModels
    .filter((model) => !existingDiscoveredModelNames.has(model.model_name))
    .map((model) => model.model_name)
  const selectableDiscoveredModelCount = (discovery?.models ?? []).filter(
    (model) => !existingDiscoveredModelNames.has(model.model_name),
  ).length
  const selectedDiscoveredModelNames = new Set(selectedDiscoveredModels)
  const allFilteredModelsSelected = filteredSelectableModelNames.length > 0
    && filteredSelectableModelNames.every((modelName) => selectedDiscoveredModelNames.has(modelName))
  const someFilteredModelsSelected = filteredSelectableModelNames.some(
    (modelName) => selectedDiscoveredModelNames.has(modelName),
  )

  const loadProviders = async () => {
    setLoading(true)
    try {
      const data = await aiProvidersApi.list()
      setProviders(data.map((provider) => ({ ...provider, image_models: provider.image_models ?? [] })))
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载模型列表失败')
    } finally {
      setLoading(false)
    }
  }

  const loadPresets = async () => {
    try {
      setPresets(await aiProvidersApi.listPresets())
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载模型预设失败')
    }
  }

  const loadAccessTargets = async () => {
    try {
      const [users, groups] = await Promise.all([usersApi.list(), userGroupsApi.list()])
      setAccessUsers(users)
      setAccessGroups(groups)
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载授权对象失败')
    }
  }

  useEffect(() => {
    void loadProviders()
    void loadPresets()
    void loadAccessTargets()
  }, [])

  const openCreateProvider = () => {
    setEditingProvider(null)
    providerForm.resetFields()
    providerForm.setFieldsValue({ provider_type: 'openai_compatible', is_enabled: true, availability_time_ranges: [] })
    setProviderModalOpen(true)
  }

  const openEditProvider = (provider: AIProviderItem) => {
    setEditingProvider(provider)
    providerForm.setFieldsValue({
      name: provider.name,
      provider_type: provider.provider_type,
      base_url: provider.base_url,
      image_protocol: provider.image_protocol || '',
      image_base_url: provider.image_base_url || '',
      is_enabled: provider.is_enabled,
      availability_time_ranges: availabilityTimeRangeFormValue(provider.availability_time_ranges),
      api_key: '',
    })
    setProviderModalOpen(true)
  }

  const handleSaveProvider = async () => {
    try {
      const values = await providerForm.validateFields()
      setSavingProvider(true)
      if (editingProvider) {
        const payload: UpdateProviderPayload = {
          name: values.name,
          provider_type: values.provider_type,
          base_url: values.base_url,
          image_protocol: values.image_protocol || '',
          image_base_url: values.image_base_url || '',
          is_enabled: values.is_enabled,
          availability_time_ranges: availabilityTimeRangesPayload(values.availability_time_ranges),
        }
        if (values.api_key) payload.api_key = values.api_key
        await aiProvidersApi.update(editingProvider.id, payload)
        appMessage.success('Provider 已更新')
      } else {
        await aiProvidersApi.create({
          ...values,
          is_enabled: values.is_enabled,
          availability_time_ranges: availabilityTimeRangesPayload(values.availability_time_ranges),
        })
        appMessage.success('Provider 创建成功')
      }
      setProviderModalOpen(false)
      loadProviders()
    } catch (err) {
      if (err instanceof ApiError) appMessage.error(String(err.detail))
    } finally {
      setSavingProvider(false)
    }
  }

  const handleDeleteProvider = async (provider: AIProviderItem) => {
    try {
      await aiProvidersApi.remove(provider.id)
      appMessage.success('Provider 已删除')
      loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '删除失败')
    }
  }

  const handleProviderEnabledChange = async (provider: AIProviderItem, isEnabled: boolean) => {
    try {
      await aiProvidersApi.update(provider.id, { is_enabled: isEnabled })
      appMessage.success(isEnabled ? 'Provider 已启用' : 'Provider 已停用')
      void loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '更新 Provider 状态失败')
    }
  }

  const openCreateModel = (providerId: number) => {
    setEditingModel(null)
    setAdvancedPanelKeys([])
    modelForm.resetFields()
    modelForm.setFieldsValue({
      is_default: false,
      is_enabled: true,
      is_multimodal: false,
      image_delivery_mode: 'auto',
      supports_disabled_thinking: true,
      input_limit_k: 24,
      output_limit_k: 8,
      thinking_config_text: '',
      thinking_efforts: [],
      default_thinking_effort: 'auto',
      prompt_cache_enabled: false,
      availability_time_ranges: [],
    })
    setModelModalProviderId(providerId)
  }

  const openCreateImageModel = (providerId: number) => {
    setEditingImageModel(null)
    imageModelForm.resetFields()
    imageModelForm.setFieldsValue({ supported_aspect_ratios: ['landscape', 'portrait', 'square'], supported_qualities: ['auto', 'medium'], is_default: false, is_enabled: true, availability_time_ranges: [], access_mode: 'all' })
    setImageModelModalProviderId(providerId)
  }

  const openEditImageModel = (model: AIImageModelItem) => {
    setEditingImageModel(model)
    imageModelForm.setFieldsValue({ ...model, availability_time_ranges: availabilityTimeRangeFormValue(model.availability_time_ranges), allowed_user_ids: model.allowed_user_ids ?? [], allowed_group_ids: model.allowed_group_ids ?? [] })
    setImageModelModalProviderId(model.provider_id)
  }

  const handleSaveImageModel = async () => {
    if (imageModelModalProviderId === null) return
    try {
      const values = await imageModelForm.validateFields()
      const parseIds = (value: unknown) => (Array.isArray(value) ? value : String(value ?? '').split(',')).map((item) => Number(String(item).trim())).filter((item) => Number.isInteger(item) && item > 0)
      const normalizedValues = {
        ...values,
        availability_time_ranges: availabilityTimeRangesPayload(values.availability_time_ranges),
        allowed_user_ids: parseIds(values.allowed_user_ids),
        allowed_group_ids: parseIds(values.allowed_group_ids),
      }
      setSavingImageModel(true)
      if (editingImageModel) {
        await aiProvidersApi.updateImageModel(editingImageModel.id, normalizedValues)
      } else {
        const payload: CreateImageModelPayload = normalizedValues
        await aiProvidersApi.createImageModel(imageModelModalProviderId, payload)
      }
      appMessage.success('图片模型已保存')
      setImageModelModalProviderId(null)
      void loadProviders()
    } catch (err) {
      if (err instanceof ApiError) appMessage.error(String(err.detail))
    } finally {
      setSavingImageModel(false)
    }
  }

  const handleDeleteImageModel = async (model: AIImageModelItem) => {
    try {
      await aiProvidersApi.removeImageModel(model.id)
      appMessage.success('图片模型已删除')
      void loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '删除图片模型失败')
    }
  }

  const handleImageModelEnabledChange = async (model: AIImageModelItem, isEnabled: boolean) => {
    try {
      await aiProvidersApi.updateImageModel(model.id, { is_enabled: isEnabled })
      appMessage.success(isEnabled ? '图片模型已启用' : '图片模型已停用')
      void loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '更新图片模型状态失败')
    }
  }

  const imageModelList = (provider: AIProviderItem, filteredItems?: AIImageModelItem[]) => {
    const allImageModels = provider.image_models ?? []
    const imageModels = filteredItems ?? allImageModels
    return (
      <div>
        <div className="model-calls-table-toolbar" style={{ marginBottom: 10 }}>
          <Space size={6} wrap>
            <span className={`ui-pill${provider.image_protocol ? ' is-emerald' : ''}`}>
              {provider.image_protocol ? imageProtocolLabel(provider.image_protocol) : '未配置图片协议'}
            </span>
            {provider.image_base_url && (
              <span className="amp-meta-chip">
                <LinkOutlined style={{ fontSize: 11 }} />
                <Tooltip title={provider.image_base_url}>
                  <span className="amp-meta-chip-text model-calls-mono">{provider.image_base_url}</span>
                </Tooltip>
                <Tooltip title="复制图片 Base URL">
                  <button
                    type="button"
                    className="amp-copy-btn"
                    aria-label="复制图片 Base URL"
                    onClick={() => copyText(provider.image_base_url || '', '图片 Base URL')}
                  >
                    <CopyOutlined />
                  </button>
                </Tooltip>
              </span>
            )}
          </Space>
          <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => openCreateImageModel(provider.id)}>
            添加图片模型
          </Button>
        </div>
        {imageModels.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={allImageModels.length > 0 ? '没有匹配筛选条件的图片模型' : '暂无图片模型，点击右上角添加'}
            style={{ paddingBlock: 18 }}
          />
        ) : (
          <div className="amp-image-model-grid" aria-label={`${provider.name} 图片模型列表`}>
            {imageModels.map((model) => (
              <article className="admin-record-card" key={model.id}>
                <div className="admin-record-card-head">
                  <div className="amp-model-primary-cell">
                    <div className="amp-model-title-line">
                      <span>{model.display_name}</span>
                      {model.is_default && (
                        <span className="ui-pill is-blue"><StarFilled style={{ fontSize: 10 }} />默认</span>
                      )}
                    </div>
                    <div className="amp-model-id-line">
                      <span className="model-calls-mono">{model.model_name}</span>
                      <Tooltip title="复制模型 ID">
                        <button
                          type="button"
                          className="amp-copy-btn"
                          aria-label={`复制模型名称 ${model.model_name}`}
                          onClick={() => copyText(model.model_name, '模型 ID')}
                        >
                          <CopyOutlined />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  <Switch
                    size="small"
                    aria-label={`切换图片模型 ${model.display_name} 的启用状态`}
                    checked={model.is_enabled}
                    onChange={(isEnabled) => void handleImageModelEnabledChange(model, isEnabled)}
                  />
                </div>
                {model.description && (
                  <Text type="secondary" style={{ fontSize: 12, lineHeight: 1.45 }}>{model.description}</Text>
                )}
                <div className="admin-record-metrics cols-2">
                  <div className="admin-record-metric">
                    <span className="admin-record-metric-label">支持比例</span>
                    <span className="admin-record-metric-val">{model.supported_aspect_ratios.join(' / ') || '—'}</span>
                  </div>
                  <div className="admin-record-metric">
                    <span className="admin-record-metric-label">质量选项</span>
                    <span className="admin-record-metric-val">{model.supported_qualities.join(' / ') || '—'}</span>
                  </div>
                </div>
                <div className="admin-record-card-badges">
                  <span className={`ui-pill${(model.operations ?? []).includes('edit') ? ' is-emerald' : ''}`}>
                    {(model.operations ?? []).includes('edit') ? '支持 AI 编辑' : '仅生成'}
                  </span>
                  {Array.isArray(model.adapter_config?.operations) && (
                    <span className="ui-pill is-blue">能力已覆盖</span>
                  )}
                  {model.access_mode === 'restricted' ? (
                    <span className="ui-pill is-amber">受限</span>
                  ) : (
                    <span className="ui-pill">所有用户</span>
                  )}
                  <span className="ui-pill">{availabilityTimeRangeSummary(model.availability_time_ranges)}</span>
                </div>
                <div className="admin-record-card-foot">
                  {!model.is_default ? (
                    <Button
                      size="small"
                      type="link"
                      style={{ paddingInline: 0 }}
                      onClick={() => void aiProvidersApi.updateImageModel(model.id, { is_default: true }).then(loadProviders)}
                    >
                      设为默认
                    </Button>
                  ) : (
                    <Text type="secondary" style={{ fontSize: 11.5 }}>当前默认生图模型</Text>
                  )}
                  <Space size={6}>
                    <Button size="small" icon={<EditOutlined />} onClick={() => openEditImageModel(model)}>编辑</Button>
                    <Popconfirm title="确认删除该图片模型？" onConfirm={() => void handleDeleteImageModel(model)}>
                      <Button size="small" danger icon={<DeleteOutlined />} aria-label="删除图片模型" />
                    </Popconfirm>
                  </Space>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    )
  }

  const openEditModel = (model: AIModelItem) => {
    setEditingModel(model)
    setAdvancedPanelKeys([])
    modelForm.setFieldsValue({
      model_name: model.model_name,
      display_name: model.display_name,
      description: model.description,
      input_limit_k: tokensToWholeK(model.context_compaction_threshold_tokens),
      output_limit_k: tokensToWholeK(model.max_output_tokens),
      is_default: model.is_default,
      is_enabled: model.is_enabled,
      availability_time_ranges: availabilityTimeRangeFormValue(model.availability_time_ranges),
      is_multimodal: model.is_multimodal,
      image_delivery_mode: model.image_delivery_mode ?? 'auto',
      supports_disabled_thinking: model.supports_disabled_thinking,
      thinking_config_text: Object.keys(model.thinking_config ?? {}).length ? JSON.stringify(model.thinking_config, null, 2) : '',
      thinking_efforts: thinkingEfforts(model.thinking_config),
      default_thinking_effort: model.default_thinking_effort,
      prompt_cache_enabled: model.prompt_cache_enabled,
    })
    setModelModalProviderId(model.provider_id)
  }

  const handleSaveModel = async () => {
    if (modelModalProviderId === null) return
    try {
      const values = await modelForm.validateFields()
      const tokenBudget = deriveModelTokenBudget(values.input_limit_k, values.output_limit_k)
      if (!tokenBudget) {
        modelForm.setFields([{
          name: 'input_limit_k',
          errors: ['输入和输出合计需在 8K 至 2,000K 之间，输出最多为 1,000K'],
        }])
        return
      }
      let thinkingConfig: Record<string, unknown> = {}
      if (values.thinking_config_text?.trim()) {
        try {
          const parsed = JSON.parse(values.thinking_config_text)
          if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error('invalid')
          thinkingConfig = parsed
        } catch {
          setAdvancedPanelKeys(['advanced'])
          modelForm.setFields([{ name: 'thinking_config_text', errors: ['请输入合法的 JSON 对象'] }])
          return
        }
      }
      const selectedEfforts = values.thinking_efforts ?? []
      if (selectedEfforts.length) {
        const existingEfforts = isRecord(thinkingConfig.efforts) ? thinkingConfig.efforts : {}
        const effortConfigs = { ...existingEfforts }
        const normalizedModelName = (values.model_name?.toString() ?? '').trim().replace(/^models\//i, '')
        const isGeminiLevelModel = /^gemini-(?:[3-9]|\d{2,})(?:\b|[-_.])/i.test(normalizedModelName)
        const isGeminiV4Plus = /^gemini-(?:[4-9]|\d{2,})(?:\b|[-_.])/i.test(normalizedModelName)
        for (const effort of selectedEfforts) {
          if (!isRecord(effortConfigs[effort])) {
            effortConfigs[effort] = isAnthropicProvider
              ? { thinking: { type: 'adaptive' }, effort }
              : isGeminiNativeProvider
                ? { thinkingConfig: isGeminiLevelModel
                    ? {
                        includeThoughts: true,
                        thinkingLevel: !isGeminiV4Plus && (effort === 'xhigh' || effort === 'max') ? 'high' : effort,
                      }
                    : { includeThoughts: true, thinkingBudget: effort === 'minimal' ? 512 : effort === 'low' ? 1024 : effort === 'medium' ? 4096 : effort === 'high' ? 8192 : effort === 'xhigh' ? 16384 : -1 } }
                : { reasoning_effort: effort }
          }
        }
        thinkingConfig = {
          ...thinkingConfig,
          enabled: thinkingConfig.enabled ?? (
            isAnthropicProvider
              ? { thinking: { type: 'adaptive' }, effort: 'medium' }
              : isGeminiNativeProvider
                ? { thinkingConfig: isGeminiLevelModel
                    ? { includeThoughts: true, thinkingLevel: 'high' }
                    : { includeThoughts: true, thinkingBudget: -1 } }
                : { reasoning_effort: 'medium' }
          ),
          disabled: thinkingConfig.disabled ?? (
            isAnthropicProvider
              ? {}
              : isGeminiNativeProvider
                ? { thinkingConfig: isGeminiLevelModel
                    ? { includeThoughts: false, thinkingLevel: 'low' }
                    : { includeThoughts: false, thinkingBudget: 0 } }
                : { reasoning_effort: 'none' }
          ),
          efforts: effortConfigs,
        }
      }
      const defaultThinkingEffort = values.default_thinking_effort ?? 'auto'
      if (defaultThinkingEffort !== 'auto' && !thinkingEfforts(thinkingConfig).includes(defaultThinkingEffort)) {
        setAdvancedPanelKeys(['advanced'])
        modelForm.setFields([{
          name: 'default_thinking_effort',
          errors: ['默认思考强度必须已在上方启用或高级 JSON 中配置'],
        }])
        return
      }
      setSavingModel(true)
      if (editingModel) {
        await aiProvidersApi.updateModel(editingModel.id, {
          display_name: values.display_name,
          description: values.description?.trim() ?? '',
          ...tokenBudget,
          is_default: values.is_default,
          is_enabled: values.is_enabled,
          availability_time_ranges: availabilityTimeRangesPayload(values.availability_time_ranges),
          is_multimodal: values.is_multimodal,
          image_delivery_mode: values.image_delivery_mode,
          supports_disabled_thinking: values.supports_disabled_thinking,
          default_thinking_effort: defaultThinkingEffort,
          prompt_cache_enabled: supportsPromptCache && Boolean(values.prompt_cache_enabled),
          thinking_config: thinkingConfig,
        })
        appMessage.success('模型已更新')
      } else {
        await aiProvidersApi.createModel(modelModalProviderId, {
          model_name: values.model_name,
          display_name: values.display_name,
          description: values.description?.trim() ?? '',
          ...tokenBudget,
          is_default: values.is_default,
          is_enabled: values.is_enabled,
          availability_time_ranges: availabilityTimeRangesPayload(values.availability_time_ranges),
          is_multimodal: values.is_multimodal,
          image_delivery_mode: values.image_delivery_mode,
          supports_disabled_thinking: values.supports_disabled_thinking,
          default_thinking_effort: defaultThinkingEffort,
          prompt_cache_enabled: supportsPromptCache && Boolean(values.prompt_cache_enabled),
          thinking_config: thinkingConfig,
        })
        appMessage.success('模型已添加')
      }
      setModelModalProviderId(null)
      setEditingModel(null)
      loadProviders()
    } catch (err) {
      if (err instanceof ApiError) appMessage.error(String(err.detail))
    } finally {
      setSavingModel(false)
    }
  }

  const handleSetDefault = async (model: AIModelItem) => {
    try {
      await aiProvidersApi.updateModel(model.id, { is_default: true })
      loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '设置失败')
    }
  }

  const handleModelEnabledChange = async (model: AIModelItem, isEnabled: boolean) => {
    try {
      await aiProvidersApi.updateModel(model.id, { is_enabled: isEnabled })
      appMessage.success(isEnabled ? '模型已启用' : '模型已停用')
      void loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '更新模型状态失败')
    }
  }

  const handleDeleteModel = async (model: AIModelItem) => {
    try {
      await aiProvidersApi.removeModel(model.id)
      appMessage.success('模型已删除')
      loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '删除失败')
    }
  }

  const openModelAccess = async (model: AIModelItem) => {
    setAccessModalModel(model)
    accessForm.setFieldsValue({
      access_mode: model.access_mode,
      allowed_user_ids: model.allowed_user_ids,
      allowed_group_ids: model.allowed_group_ids,
    })
    setLoadingAccessTargets(true)
    try {
      const [users, groups] = await Promise.all([usersApi.list(), userGroupsApi.list()])
      setAccessUsers(users)
      setAccessGroups(groups)
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载授权对象失败')
    } finally {
      setLoadingAccessTargets(false)
    }
  }

  const handleSaveModelAccess = async () => {
    if (!accessModalModel) return
    try {
      const values = await accessForm.validateFields()
      setSavingAccess(true)
      const restricted = values.access_mode === 'restricted'
      await aiProvidersApi.updateModel(accessModalModel.id, {
        access_mode: values.access_mode,
        allowed_user_ids: restricted ? (values.allowed_user_ids ?? []) : [],
        allowed_group_ids: restricted ? (values.allowed_group_ids ?? []) : [],
      })
      appMessage.success('模型使用范围已更新')
      setAccessModalModel(null)
      void loadProviders()
    } catch (err) {
      if (err instanceof ApiError) appMessage.error(String(err.detail))
    } finally {
      setSavingAccess(false)
    }
  }

  const handleTestConnection = async (provider: AIProviderItem, model: AIModelItem) => {
    const key = `${provider.id}-${model.id}`
    setTestingKey(key)
    try {
      const result = await aiProvidersApi.testConnection(provider.id, model.model_name)
      if (result.success) {
        appMessage.success(result.message)
      } else {
        showFriendlyErrorModal(result.message, { context: 'model_test', title: '模型连接测试失败' })
      }
    } catch (err) {
      showFriendlyErrorToast(err, { context: 'model_test', title: '模型连接测试失败', fallbackSummary: '测试连接请求失败，请检查网络或更换模型供应商。' })
    } finally {
      setTestingKey(null)
    }
  }

  const openPresetInstall = () => {
    const firstPreset = presets[0]
    if (!firstPreset) {
      appMessage.warning('模型预设仍在加载，请稍后重试')
      return
    }
    setSelectedPresetId(firstPreset.id)
    setPresetDiscovery(null)
    presetForm.resetFields()
    presetForm.setFieldsValue({
      preset_id: firstPreset.id,
      provider_type: firstPreset.provider_type,
      name: firstPreset.name,
      model_names: [],
      set_as_default: providers.length === 0,
    })
    setPresetModalOpen(true)
  }

  const handlePresetChange = (presetId: string) => {
    const preset = presets.find((item) => item.id === presetId)
    if (!preset) return
    setSelectedPresetId(presetId)
    setPresetDiscovery(null)
    presetForm.setFieldsValue({
      provider_type: preset.provider_type,
      name: preset.name,
      model_names: [],
    })
  }

  const handleDiscoverPresetModels = async () => {
    if (!selectedPresetId) return
    try {
      const values = await presetForm.validateFields(['api_key', 'provider_type'])
      setDiscoveringPresetModels(true)
      const result = await aiProvidersApi.discoverPresetModels(selectedPresetId, values.api_key, values.provider_type)
      setPresetDiscovery(result)
      presetForm.setFieldValue('model_names', [])
    } catch (err) {
      if (err instanceof ApiError) appMessage.error(String(err.detail))
    } finally {
      setDiscoveringPresetModels(false)
    }
  }

  const handlePresetApiKeyChange = () => {
    if (presetDiscovery) {
      setPresetDiscovery(null)
      presetForm.setFieldValue('model_names', [])
    }
  }

  const handleInstallPreset = async () => {
    if (!selectedPresetId) return
    try {
      if (!presetDiscovery) {
        appMessage.warning('请先获取该 API Key 当前可用的模型')
        return
      }
      const values = await presetForm.validateFields()
      setInstallingPreset(true)
      await aiProvidersApi.installPreset(selectedPresetId, {
        api_key: values.api_key,
        provider_type: values.provider_type,
        model_names: values.model_names,
        model_capabilities: presetDiscovery.models.filter((model) => values.model_names.includes(model.model_name)),
        name: values.name,
        set_as_default: values.set_as_default,
      })
      appMessage.success('模型预设已添加')
      setPresetModalOpen(false)
      void loadProviders()
    } catch (err) {
      if (err instanceof ApiError) appMessage.error(String(err.detail))
    } finally {
      setInstallingPreset(false)
    }
  }

  const handleDiscoverModels = async (provider: AIProviderItem) => {
    setDiscoveringProviderId(provider.id)
    try {
      const result = await aiProvidersApi.discoverModels(provider.id)
      const existingNames = new Set(provider.models.map((model) => model.model_name))
      setDiscoverModalProvider(provider)
      setDiscovery(result)
      setDiscoveredModelSearch('')
      setSelectedDiscoveredModels(
        result.models.filter((model) => !existingNames.has(model.model_name)).map((model) => model.model_name),
      )
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '获取模型列表失败')
    } finally {
      setDiscoveringProviderId(null)
    }
  }

  const handleSelectFilteredDiscoveredModels = (selected: boolean) => {
    const filteredNames = new Set(filteredSelectableModelNames)
    setSelectedDiscoveredModels((current) => {
      if (!selected) return current.filter((modelName) => !filteredNames.has(modelName))

      const next = new Set([...current, ...filteredSelectableModelNames])
      return (discovery?.models ?? [])
        .map((model) => model.model_name)
        .filter((modelName) => next.has(modelName))
    })
  }

  const handleToggleDiscoveredModel = (modelName: string, selected: boolean) => {
    setSelectedDiscoveredModels((current) => {
      if (!selected) return current.filter((currentName) => currentName !== modelName)

      const next = new Set([...current, modelName])
      return (discovery?.models ?? [])
        .map((model) => model.model_name)
        .filter((currentName) => next.has(currentName))
    })
  }

  const handleImportDiscoveredModels = async () => {
    if (!discoverModalProvider || !discovery || selectedDiscoveredModels.length === 0) return
    const selected = new Set(selectedDiscoveredModels)
    const models = discovery.models.filter((model) => selected.has(model.model_name))
    try {
      setImportingModels(true)
      const result = await aiProvidersApi.createModelsBulk(discoverModalProvider.id, { models })
      const skipped = result.skipped_model_names.length
      appMessage.success(`已添加 ${result.created.length} 个模型${skipped ? `，跳过 ${skipped} 个已存在模型` : ''}`)
      setDiscoverModalProvider(null)
      setDiscovery(null)
      void loadProviders()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '批量添加模型失败')
    } finally {
      setImportingModels(false)
    }
  }

  const modelStats = useMemo(() => {
    let enabledProviders = 0
    let totalChat = 0
    let enabledChat = 0
    let cachedChat = 0
    let totalImage = 0
    let enabledImage = 0
    let editableImage = 0
    let defaultChat: { displayName: string; providerName: string } | null = null
    let defaultImage: { displayName: string; providerName: string } | null = null
    const protocolCounts: Record<string, number> = {}

    for (const provider of providers) {
      if (provider.is_enabled) enabledProviders += 1
      protocolCounts[provider.provider_type] = (protocolCounts[provider.provider_type] ?? 0) + 1
      for (const model of provider.models) {
        totalChat += 1
        if (model.is_enabled) enabledChat += 1
        if (model.prompt_cache_enabled) cachedChat += 1
        if (model.is_default && !defaultChat) {
          defaultChat = { displayName: model.display_name, providerName: provider.name }
        }
      }
      for (const img of provider.image_models ?? []) {
        totalImage += 1
        if (img.is_enabled) enabledImage += 1
        if ((img.operations ?? []).includes('edit')) editableImage += 1
        if (img.is_default && !defaultImage) {
          defaultImage = { displayName: img.display_name, providerName: provider.name }
        }
      }
    }

    return {
      totalProviders: providers.length,
      enabledProviders,
      totalChat,
      enabledChat,
      cachedChat,
      totalImage,
      enabledImage,
      editableImage,
      defaultChat,
      defaultImage,
      protocolCounts,
    }
  }, [providers])

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase()
  const hasAnyFilter = Boolean(normalizedQuery || protocolFilter !== 'all' || statusFilter !== 'all')

  const filteredProviderEntries = useMemo(() => {
    return providers.flatMap((provider) => {
      if (protocolFilter !== 'all' && provider.provider_type !== protocolFilter) return []
      if (statusFilter === 'enabled' && !provider.is_enabled) return []
      if (statusFilter === 'disabled' && provider.is_enabled) return []

      const allImages = provider.image_models ?? []
      if (!normalizedQuery) {
        return [{ provider, chatModels: provider.models, imageModels: allImages, isModelFiltered: false }]
      }

      const providerMatched =
        provider.name.toLocaleLowerCase().includes(normalizedQuery)
        || provider.base_url.toLocaleLowerCase().includes(normalizedQuery)
        || (provider.image_base_url ?? '').toLocaleLowerCase().includes(normalizedQuery)

      if (providerMatched) {
        return [{ provider, chatModels: provider.models, imageModels: allImages, isModelFiltered: false }]
      }

      const matchedChat = provider.models.filter(
        (m) =>
          m.model_name.toLocaleLowerCase().includes(normalizedQuery)
          || m.display_name.toLocaleLowerCase().includes(normalizedQuery)
          || (m.description ?? '').toLocaleLowerCase().includes(normalizedQuery),
      )
      const matchedImage = allImages.filter(
        (m) =>
          m.model_name.toLocaleLowerCase().includes(normalizedQuery)
          || m.display_name.toLocaleLowerCase().includes(normalizedQuery)
          || (m.description ?? '').toLocaleLowerCase().includes(normalizedQuery),
      )
      if (matchedChat.length === 0 && matchedImage.length === 0) return []
      return [{ provider, chatModels: matchedChat, imageModels: matchedImage, isModelFiltered: true }]
    })
  }, [normalizedQuery, protocolFilter, providers, statusFilter])

  const allCollapsed =
    filteredProviderEntries.length > 0
    && filteredProviderEntries.every(({ provider }) => Boolean(collapsedProviders[provider.id]))

  const handleToggleAllCollapsed = () => {
    const nextState = !allCollapsed
    setCollapsedProviders((prev) => {
      const next = { ...prev }
      for (const { provider } of filteredProviderEntries) {
        next[provider.id] = nextState
      }
      return next
    })
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setProtocolFilter('all')
    setStatusFilter('all')
  }

  const modelAccess = (model: AIModelItem) => model.access_mode === 'all' ? (
    <Text type="secondary" style={{ fontSize: 12 }}>所有用户</Text>
  ) : (
    <Space size={4} wrap>
      <span className="ui-pill is-amber">受限</span>
      {model.allowed_user_ids.length > 0 && <span className="ui-pill">{model.allowed_user_ids.length} 人</span>}
      {model.allowed_group_ids.length > 0 && <span className="ui-pill">{model.allowed_group_ids.length} 组</span>}
      {model.allowed_user_ids.length === 0 && model.allowed_group_ids.length === 0 && (
        <Text type="secondary" style={{ fontSize: 11.5 }}>仅管理员</Text>
      )}
    </Space>
  )

  const modelActions = (provider: AIProviderItem, model: AIModelItem, compactLabels = false) => (
    <Space size={6} wrap>
      <Button
        size="small"
        icon={<ThunderboltOutlined />}
        loading={testingKey === `${provider.id}-${model.id}`}
        onClick={() => handleTestConnection(provider, model)}
      >
        {compactLabels ? '测试' : '测试连接'}
      </Button>
      <Button size="small" icon={<EditOutlined />} onClick={() => openEditModel(model)}>编辑</Button>
      <Button size="small" icon={<SafetyCertificateOutlined />} onClick={() => void openModelAccess(model)}>权限</Button>
      <Popconfirm title="确认删除该模型？" onConfirm={() => handleDeleteModel(model)}>
        <Button size="small" danger icon={<DeleteOutlined />} aria-label={`删除模型 ${model.display_name}`}>
          {compactLabels ? undefined : '删除'}
        </Button>
      </Popconfirm>
    </Space>
  )

  const modelColumns = (provider: AIProviderItem): ColumnsType<AIModelItem> => [
    {
      title: '模型',
      key: 'model',
      width: 280,
      render: (_, model) => (
        <div className="amp-model-primary-cell">
          <div className="amp-model-title-line">
            <span>{model.display_name}</span>
            {model.is_default && (
              <span className="ui-pill is-blue"><StarFilled style={{ fontSize: 10 }} />默认</span>
            )}
          </div>
          <div className="amp-model-id-line">
            <Tooltip title={model.model_name}>
              <span className="model-calls-mono">{model.model_name}</span>
            </Tooltip>
            <Tooltip title="复制模型 ID">
              <button
                type="button"
                className="amp-copy-btn"
                aria-label={`复制模型名称 ${model.model_name}`}
                onClick={() => copyText(model.model_name, '模型 ID')}
              >
                <CopyOutlined />
              </button>
            </Tooltip>
          </div>
          {model.description && (
            <Tooltip title={model.description}>
              <div className="amp-model-desc-line">{model.description}</div>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: '上下文',
      key: 'budget',
      width: 124,
      render: (_, model) => (
        <div className="amp-context-cell">
          <span className="amp-context-val model-calls-mono">
            {formatKTokens(model.context_compaction_threshold_tokens)} / {formatKTokens(model.max_output_tokens)}
          </span>
          <span className="amp-context-sub">输入 / 输出</span>
        </div>
      ),
    },
    {
      title: '能力与推理',
      key: 'capabilities',
      width: 248,
      render: (_, model) => {
        const efforts = thinkingEfforts(model.thinking_config)
        const hasThinking = Object.keys(model.thinking_config ?? {}).length > 0
        return (
          <Space size={[5, 5]} wrap>
            <span className={`ui-pill${model.is_multimodal ? ' is-emerald' : ''}`}>
              {model.is_multimodal ? '多模态' : '文本'}
            </span>
            {model.prompt_cache_enabled && (
              <span className="ui-pill is-amber">提示缓存</span>
            )}
            <span className="ui-pill">
              {model.supports_disabled_thinking ? '可关思考' : '固定思考'}
            </span>
            {hasThinking ? (
              efforts.length > 0 ? (
                <Tooltip title={`支持思考强度：${efforts.join(' / ')}`}>
                  <span className="ui-pill is-blue">思考 {efforts.length} 档</span>
                </Tooltip>
              ) : (
                <span className="ui-pill is-blue">推理已配</span>
              )
            ) : (
              <span className="ui-pill">自动推理</span>
            )}
          </Space>
        )
      },
    },
    {
      title: '可用时段',
      key: 'availability_time_ranges',
      width: 126,
      render: (_, model) => {
        const hasRanges = (model.availability_time_ranges?.length ?? 0) > 0
        const summary = availabilityTimeRangeSummary(model.availability_time_ranges)
        return hasRanges ? (
          <Tooltip title={summary}>
            <span className="ui-pill model-calls-mono">{summary}</span>
          </Tooltip>
        ) : (
          <Text type="secondary" style={{ fontSize: 12 }}>全天可用</Text>
        )
      },
    },
    {
      title: '使用范围',
      key: 'access',
      width: 138,
      render: (_, model) => modelAccess(model),
    },
    {
      title: '状态 / 默认',
      key: 'status',
      width: 122,
      render: (_, model) => (
        <Space size={6}>
          <Switch
            size="small"
            aria-label={`切换模型 ${model.display_name} 的启用状态`}
            checked={model.is_enabled}
            onChange={(next) => void handleModelEnabledChange(model, next)}
          />
          {!model.is_default && (
            <Button
              size="small"
              type="link"
              style={{ paddingInline: 0, fontSize: 12 }}
              onClick={() => handleSetDefault(model)}
            >
              设默认
            </Button>
          )}
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 248,
      fixed: 'right',
      render: (_, model) => modelActions(provider, model, true),
    },
  ]

  const selectedPreset = presets.find((item) => item.id === selectedPresetId)
  const installableModels = presetDiscovery?.models ?? []

  return (
    <div className="admin-page admin-modern-page admin-models-page">
      <div className="admin-modern-header">
        <div className="admin-modern-header-title">
          <Title level={4} style={{ margin: 0 }}>
            AI 模型与密钥管理
          </Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            统一管理上游供应商、接口协议、对话与图片模型上下文预算、思考强度及用户权限
          </Text>
        </div>
        <div className="admin-modern-header-actions">
          <Button icon={<ReloadOutlined />} loading={loading} onClick={() => void loadProviders()}>
            刷新
          </Button>
          <Button onClick={openCreateProvider}>
            {isCompact ? '自定义' : '自定义 Provider'}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openPresetInstall}>
            {isCompact ? '预设添加' : '从预设添加'}
          </Button>
        </div>
      </div>

      <div className="model-calls-kpi-grid">
        <div className="model-calls-kpi-card kpi-tone-blue">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">供应商数量</span>
            <span className="model-calls-kpi-icon"><CloudServerOutlined /></span>
          </div>
          <strong className="model-calls-kpi-value">{modelStats.totalProviders}</strong>
          <span className="model-calls-kpi-sub">
            已启用 {modelStats.enabledProviders} · 已停用 {modelStats.totalProviders - modelStats.enabledProviders}
          </span>
        </div>
        <div className="model-calls-kpi-card kpi-tone-emerald">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">对话模型</span>
            <span className="model-calls-kpi-icon"><RobotOutlined /></span>
          </div>
          <strong className="model-calls-kpi-value">{modelStats.totalChat}</strong>
          <span className="model-calls-kpi-sub">
            已启用 {modelStats.enabledChat} · 提示缓存 {modelStats.cachedChat}
          </span>
        </div>
        <div className="model-calls-kpi-card kpi-tone-violet">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">图片模型</span>
            <span className="model-calls-kpi-icon"><PictureOutlined /></span>
          </div>
          <strong className="model-calls-kpi-value">{modelStats.totalImage}</strong>
          <span className="model-calls-kpi-sub">
            已启用 {modelStats.enabledImage} · 支持改图 {modelStats.editableImage}
          </span>
        </div>
        <div className="model-calls-kpi-card kpi-tone-amber">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">默认对话模型</span>
            <span className="model-calls-kpi-icon"><StarFilled /></span>
          </div>
          <Tooltip title={modelStats.defaultChat ? `${modelStats.defaultChat.displayName}（${modelStats.defaultChat.providerName}）` : '尚未设置默认对话模型'}>
            <strong
              className="model-calls-kpi-value"
              style={{ fontSize: isCompact ? 15 : 17, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {modelStats.defaultChat ? modelStats.defaultChat.displayName : '未设置'}
            </strong>
          </Tooltip>
          <span className="model-calls-kpi-sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            生图默认：{modelStats.defaultImage ? modelStats.defaultImage.displayName : '未设置'}
          </span>
        </div>
      </div>

      {providers.length > 0 && (
        <Card size="small" className="admin-modern-card">
          <div className="model-calls-filter-top">
            <div className="model-calls-status-pills" role="tablist" aria-label="按协议筛选供应商">
              {PROTOCOL_FILTER_PILLS.map((pill) => {
                const count = pill.value === 'all' ? providers.length : (modelStats.protocolCounts[pill.value] ?? 0)
                if (pill.value !== 'all' && count === 0 && protocolFilter !== pill.value) return null
                const isActive = protocolFilter === pill.value
                return (
                  <button
                    key={pill.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`model-calls-status-pill${isActive ? ' is-active' : ''}`}
                    onClick={() => setProtocolFilter(pill.value)}
                  >
                    <span>{pill.label}</span>
                    <span className="model-calls-status-pill-count">{count}</span>
                  </button>
                )
              })}
            </div>
            <div className="model-calls-search-row">
              <Input
                allowClear
                prefix={<SearchOutlined style={{ opacity: 0.5 }} />}
                placeholder="搜索供应商 / Base URL / 模型名"
                style={{ flex: '1 1 200px', maxWidth: isCompact ? '100%' : 280 }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Select
                style={{ width: 112 }}
                value={statusFilter}
                onChange={(v) => setStatusFilter(v)}
                options={[
                  { value: 'all', label: '全部状态' },
                  { value: 'enabled', label: '仅已启用' },
                  { value: 'disabled', label: '仅已停用' },
                ]}
              />
              {filteredProviderEntries.length >= 2 && !normalizedQuery && (
                <Button onClick={handleToggleAllCollapsed}>
                  {allCollapsed ? '展开全部' : '折叠全部'}
                </Button>
              )}
              {hasAnyFilter && <Button onClick={handleResetFilters}>重置</Button>}
            </div>
          </div>
        </Card>
      )}

      <Spin spinning={loading && providers.length === 0}>
        {providers.length === 0 && !loading ? (
          <Card className="admin-modern-card">
            <Empty description="还没有配置任何 AI Provider，点击右上角新增" style={{ paddingBlock: 32 }}>
              <Space>
                <Button onClick={openCreateProvider}>自定义 Provider</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={openPresetInstall}>从预设添加</Button>
              </Space>
            </Empty>
          </Card>
        ) : filteredProviderEntries.length === 0 ? (
          <Card className="admin-modern-card">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有符合筛选条件的供应商或模型" style={{ paddingBlock: 28 }}>
              <Button onClick={handleResetFilters}>清空筛选条件</Button>
            </Empty>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filteredProviderEntries.map(({ provider, chatModels, imageModels, isModelFiltered }) => {
              const isCollapsed = !isModelFiltered && Boolean(collapsedProviders[provider.id])
              const defaultTab: 'chat' | 'image' =
                isModelFiltered && chatModels.length === 0 && imageModels.length > 0 ? 'image' : 'chat'
              const currentTab = providerTabs[provider.id] ?? defaultTab
              const totalImgCount = (provider.image_models ?? []).length
              const hasTimeLimit = (provider.availability_time_ranges?.length ?? 0) > 0

              return (
                <section
                  key={provider.id}
                  className={`admin-model-provider-card amp-provider-card proto-${provider.provider_type}${provider.is_enabled ? '' : ' is-disabled'}${isCollapsed ? ' is-collapsed' : ''}`}
                >
                  <div className="amp-provider-head">
                    <div className="amp-provider-head-main">
                      <div className="amp-provider-title-row">
                        <button
                          type="button"
                          className="amp-provider-collapse-btn"
                          aria-label={isCollapsed ? `展开 ${provider.name}` : `折叠 ${provider.name}`}
                          onClick={() =>
                            setCollapsedProviders((prev) => ({ ...prev, [provider.id]: !prev[provider.id] }))
                          }
                        >
                          {isCollapsed ? <RightOutlined style={{ fontSize: 11 }} /> : <DownOutlined style={{ fontSize: 11 }} />}
                        </button>
                        <span className={`amp-status-dot${provider.is_enabled ? '' : ' is-off'}`} />
                        <span className="amp-provider-name">{provider.name}</span>
                        <span className={`ui-pill ${providerProtocolTone(provider.provider_type)}`}>
                          <span className="ui-pill-dot" />
                          {isCompact ? providerProtocolShortLabel(provider.provider_type) : providerProtocolLabel(provider.provider_type)}
                        </span>
                        {!provider.is_enabled && <span className="ui-pill">已停用</span>}
                        {hasTimeLimit && (
                          <span className="ui-pill model-calls-mono">
                            <ClockCircleOutlined style={{ fontSize: 10.5 }} />
                            {availabilityTimeRangeSummary(provider.availability_time_ranges)}
                          </span>
                        )}
                        {isCollapsed && (
                          <span className="ui-count">
                            {provider.models.length} 对话{totalImgCount > 0 ? ` · ${totalImgCount} 图片` : ''}
                          </span>
                        )}
                      </div>

                      <div className="amp-provider-meta-strip">
                        <span className="amp-meta-item">
                          <LinkOutlined style={{ fontSize: 11 }} />
                          <Tooltip title={provider.base_url}>
                            <span className="amp-meta-chip-text model-calls-mono">{provider.base_url}</span>
                          </Tooltip>
                          <Tooltip title="复制 Base URL">
                            <button
                              type="button"
                              className="amp-copy-btn"
                              aria-label={`复制 ${provider.name} 的 Base URL`}
                              onClick={() => copyText(provider.base_url, 'Base URL')}
                            >
                              <CopyOutlined />
                            </button>
                          </Tooltip>
                        </span>
                        <span className="amp-meta-sep" aria-hidden="true">/</span>
                        <span className="amp-meta-item">
                          <KeyOutlined style={{ fontSize: 11 }} />
                          <span className="model-calls-mono">{provider.api_key_masked}</span>
                        </span>
                        {!hasTimeLimit && !isCompact && (
                          <>
                            <span className="amp-meta-sep" aria-hidden="true">/</span>
                            <span className="amp-meta-item">
                              <ClockCircleOutlined style={{ fontSize: 11 }} />
                              <span>全天可用</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="amp-provider-actions">
                      <Switch
                        size="small"
                        aria-label={`切换 Provider ${provider.name} 的启用状态`}
                        checked={provider.is_enabled}
                        onChange={(isEnabled) => void handleProviderEnabledChange(provider, isEnabled)}
                      />
                      <Button
                        size="small"
                        icon={<CloudDownloadOutlined />}
                        loading={discoveringProviderId === provider.id}
                        onClick={() => handleDiscoverModels(provider)}
                      >
                        获取模型
                      </Button>
                      <Button size="small" icon={<EditOutlined />} onClick={() => openEditProvider(provider)}>
                        编辑
                      </Button>
                      <Popconfirm title="确认删除该 Provider 及其下所有模型？" onConfirm={() => handleDeleteProvider(provider)}>
                        <Button size="small" danger icon={<DeleteOutlined />} aria-label={`删除 Provider ${provider.name}`}>
                          {isCompact ? undefined : '删除'}
                        </Button>
                      </Popconfirm>
                    </div>
                  </div>

                  {!isCollapsed && (
                    <div className="amp-provider-body">
                      <Tabs
                        size={isCompact ? 'small' : 'middle'}
                        activeKey={currentTab}
                        onChange={(key) => setProviderTabs((tabs) => ({ ...tabs, [provider.id]: key as 'chat' | 'image' }))}
                        items={[
                          {
                            key: 'chat',
                            label: (
                              <Space size={6}>
                                <RobotOutlined />
                                <span>对话模型</span>
                                <span className="ui-count">
                                  {isModelFiltered ? `${chatModels.length}/${provider.models.length}` : provider.models.length}
                                </span>
                              </Space>
                            ),
                          },
                          {
                            key: 'image',
                            label: (
                              <Space size={6}>
                                <PictureOutlined />
                                <span>图片模型</span>
                                <span className="ui-count">
                                  {isModelFiltered ? `${imageModels.length}/${totalImgCount}` : totalImgCount}
                                </span>
                              </Space>
                            ),
                          },
                        ]}
                      />

                      {currentTab === 'chat' ? (
                        <div>
                          {isCompact ? (
                            <div className="admin-card-list" aria-label={`${provider.name} 模型列表`}>
                              {chatModels.length === 0 ? (
                                <Empty
                                  description={provider.models.length > 0 ? '没有匹配筛选条件的对话模型' : '暂无模型，点击下方按钮添加'}
                                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                                  style={{ paddingBlock: 18 }}
                                />
                              ) : chatModels.map((model) => {
                                const efforts = thinkingEfforts(model.thinking_config)
                                const hasThinking = Object.keys(model.thinking_config ?? {}).length > 0
                                return (
                                  <article className="admin-record-card" key={model.id}>
                                    <div className="admin-record-card-head">
                                      <div className="amp-model-primary-cell">
                                        <div className="amp-model-title-line">
                                          <span>{model.display_name}</span>
                                          {model.is_default && (
                                            <span className="ui-pill is-blue"><StarFilled style={{ fontSize: 10 }} />默认</span>
                                          )}
                                        </div>
                                        <div className="amp-model-id-line">
                                          <span className="model-calls-mono">{model.model_name}</span>
                                          <button
                                            type="button"
                                            className="amp-copy-btn"
                                            aria-label={`复制模型名称 ${model.model_name}`}
                                            onClick={() => copyText(model.model_name, '模型 ID')}
                                          >
                                            <CopyOutlined />
                                          </button>
                                        </div>
                                      </div>
                                      <Space size={6}>
                                        {!model.is_default && (
                                          <Button size="small" type="link" style={{ paddingInline: 0 }} onClick={() => handleSetDefault(model)}>
                                            设默认
                                          </Button>
                                        )}
                                        <Switch
                                          size="small"
                                          aria-label={`切换模型 ${model.display_name} 的启用状态`}
                                          checked={model.is_enabled}
                                          onChange={(isEnabled) => void handleModelEnabledChange(model, isEnabled)}
                                        />
                                      </Space>
                                    </div>
                                    {model.description && (
                                      <Text type="secondary" style={{ fontSize: 12, lineHeight: 1.45 }}>{model.description}</Text>
                                    )}
                                    <div className="admin-record-metrics">
                                      <div className="admin-record-metric">
                                        <span className="admin-record-metric-label">上下文（入/出）</span>
                                        <span className="admin-record-metric-val model-calls-mono">
                                          {formatKTokens(model.context_compaction_threshold_tokens)} / {formatKTokens(model.max_output_tokens)}
                                        </span>
                                      </div>
                                      <div className="admin-record-metric">
                                        <span className="admin-record-metric-label">可用时段</span>
                                        <span className="admin-record-metric-val">
                                          {availabilityTimeRangeSummary(model.availability_time_ranges)}
                                        </span>
                                      </div>
                                      <div className="admin-record-metric">
                                        <span className="admin-record-metric-label">使用范围</span>
                                        <span className="admin-record-metric-val">
                                          {model.access_mode === 'all'
                                            ? '所有用户'
                                            : model.allowed_user_ids.length + model.allowed_group_ids.length === 0
                                              ? '仅管理员'
                                              : `受限(${model.allowed_user_ids.length}人/${model.allowed_group_ids.length}组)`}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="admin-record-card-badges">
                                      <span className={`ui-pill${model.is_multimodal ? ' is-emerald' : ''}`}>
                                        {model.is_multimodal ? '多模态' : '文本'}
                                      </span>
                                      {model.prompt_cache_enabled && <span className="ui-pill is-amber">提示缓存</span>}
                                      <span className="ui-pill">
                                        {model.supports_disabled_thinking ? '可关思考' : '固定思考'}
                                      </span>
                                      {hasThinking ? (
                                        efforts.length > 0
                                          ? <span className="ui-pill is-blue">思考：{efforts.join('/')}</span>
                                          : <span className="ui-pill is-blue">推理已配</span>
                                      ) : (
                                        <span className="ui-pill">自动推理</span>
                                      )}
                                      {!model.is_enabled && <span className="ui-pill">已停用</span>}
                                    </div>
                                    <div className="admin-record-card-foot">
                                      {modelActions(provider, model, true)}
                                    </div>
                                  </article>
                                )
                              })}
                            </div>
                          ) : (
                            <Table
                              rowKey="id"
                              size="small"
                              className="model-calls-table"
                              columns={modelColumns(provider)}
                              dataSource={chatModels}
                              pagination={false}
                              scroll={{ x: 'max-content' }}
                              locale={{
                                emptyText: (
                                  <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description={provider.models.length > 0 ? '没有匹配筛选条件的对话模型' : '暂无模型，点击下方按钮添加'}
                                  />
                                ),
                              }}
                            />
                          )}
                          <div className="amp-section-footer">
                            <Button
                              type="dashed"
                              size="small"
                              icon={<PlusOutlined />}
                              onClick={() => openCreateModel(provider.id)}
                            >
                              添加模型
                            </Button>
                            {isModelFiltered && (
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                已按关键词筛选，显示 {chatModels.length} / {provider.models.length} 个对话模型
                              </Text>
                            )}
                          </div>
                        </div>
                      ) : (
                        imageModelList(provider, isModelFiltered ? imageModels : undefined)
                      )}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        )}
      </Spin>

      <Modal
        title={editingProvider ? `编辑 Provider：${editingProvider.name}` : '新增 Provider'}
        open={providerModalOpen}
        className="admin-model-modal"
        width={isCompact ? 'calc(100vw - 24px)' : 580}
        centered
        onCancel={() => setProviderModalOpen(false)}
        onOk={handleSaveProvider}
        confirmLoading={savingProvider}
        destroyOnHidden
      >
        <Form form={providerForm} layout="vertical">
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="例如：DeepSeek 官方 / 公司自建 vLLM" />
          </Form.Item>
          <Form.Item name="provider_type" label="接口协议类型" rules={[{ required: true }]}>
            <Select options={PROVIDER_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item
            name="base_url"
            label="Base URL"
            rules={[{ required: true, message: '请输入 Base URL' }]}
            extra="OpenAI Chat Completions / Responses API 都填到 /v1 级别，例如 https://api.openai.com/v1"
          >
            <Input placeholder="https://api.deepseek.com/v1" />
          </Form.Item>
          <Form.Item
            name="api_key"
            label="API Key"
            rules={[{ required: !editingProvider, message: '请输入 API Key' }]}
            extra={editingProvider ? '留空表示不修改现有密钥' : undefined}
          >
            <Input.Password autoComplete="off" placeholder={editingProvider ? '留空则不修改' : 'sk-...'} />
          </Form.Item>
          <Form.Item name="image_protocol" label="图片协议（可选）">
            <Select allowClear options={[{ value: 'openai_images', label: 'OpenAI Images' }, { value: 'dashscope_images', label: '阿里百炼文生图' }, { value: 'volcengine_ark_images', label: '火山方舟图片' }]} />
          </Form.Item>
          <Form.Item name="image_base_url" label="图片 Base URL" extra="留空则不启用图片模型。OpenAI Images 可填 API 根地址、/v1、/v1/images 或完整 /v1/images/generations，系统会自动补全正确端点；百炼原生填 https://dashscope.aliyuncs.com/api/v1。">
            <Input placeholder="https://api.openai.com/v1" />
          </Form.Item>
          <Form.Item name="is_enabled" label="启用 Provider" valuePropName="checked">
            <Switch />
          </Form.Item>
          <AvailabilityTimeRangesFormItem />
        </Form>
      </Modal>

      <Modal
        title={editingImageModel ? `编辑图片模型：${editingImageModel.display_name}` : '添加图片模型'}
        open={imageModelModalProviderId !== null}
        className="admin-model-modal"
        width={isCompact ? 'calc(100vw - 24px)' : 580}
        centered
        onCancel={() => setImageModelModalProviderId(null)}
        onOk={handleSaveImageModel}
        confirmLoading={savingImageModel}
        destroyOnHidden
      >
        <Form form={imageModelForm} layout="vertical">
          <Form.Item name="model_name" label="模型名称" rules={[{ required: true, message: '请输入模型名称' }]}><Input disabled={Boolean(editingImageModel)} placeholder="例如：gpt-image-1" /></Form.Item>
          <Form.Item name="display_name" label="展示名称" rules={[{ required: true, message: '请输入展示名称' }]}><Input placeholder="例如：高质量配图" /></Form.Item>
          <Form.Item name="description" label="描述"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="supported_aspect_ratios" label="支持比例"><Checkbox.Group options={[{ label: '方形', value: 'square' }, { label: '竖图', value: 'portrait' }, { label: '横图', value: 'landscape' }]} /></Form.Item>
          <Form.Item name="supported_qualities" label="质量选项"><Select mode="tags" options={['auto', 'low', 'medium', 'high'].map((value) => ({ label: value, value }))} /></Form.Item>
          <Form.Item name="is_default" valuePropName="checked"><Checkbox>设为默认图片模型</Checkbox></Form.Item>
          <Form.Item name="is_enabled" label="启用图片模型" valuePropName="checked"><Switch /></Form.Item>
          <AvailabilityTimeRangesFormItem />
          <Form.Item name="access_mode" label="使用范围"><Select options={[{ value: 'all', label: '所有有权限用户' }, { value: 'restricted', label: '仅管理员（可在权限中细分）' }]} /></Form.Item>
          <Form.Item name="allowed_user_ids" label="授权用户"><Select mode="multiple" allowClear loading={loadingAccessTargets} options={accessUsers.map((user) => ({ value: user.id, label: `${user.display_name}（${user.username}）` }))} placeholder="选择受限用户" /></Form.Item>
          <Form.Item name="allowed_group_ids" label="授权用户组"><Select mode="multiple" allowClear loading={loadingAccessTargets} options={accessGroups.map((group) => ({ value: group.id, label: `${group.name}（${group.members.length} 人）` }))} placeholder="选择受限用户组" /></Form.Item>
        </Form>
      </Modal>

      <Modal
        title="从模型预设添加"
        open={presetModalOpen}
        className="admin-model-modal"
        width={isCompact ? 'calc(100vw - 24px)' : 640}
        centered
        onCancel={() => setPresetModalOpen(false)}
        onOk={handleInstallPreset}
        confirmLoading={installingPreset}
        okText="添加"
        destroyOnHidden
      >
        <Form form={presetForm} layout="vertical">
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="预设已包含官方 Base URL 和模型思考参数，可选择接口协议；只需填写 API Key。"
          />
          <Form.Item name="preset_id" label="供应商预设" rules={[{ required: true, message: '请选择供应商' }]}>
            <Select
              options={presets.map((preset) => ({ value: preset.id, label: preset.name }))}
              onChange={handlePresetChange}
            />
          </Form.Item>
          <Form.Item name="provider_type" label="接口协议类型" rules={[{ required: true, message: '请选择接口协议类型' }]}>
            <Select
              options={PROVIDER_TYPE_OPTIONS}
              onChange={() => {
                setPresetDiscovery(null)
                presetForm.setFieldValue('model_names', [])
              }}
            />
          </Form.Item>
          {selectedPreset && (
              <Alert
                type="success"
                showIcon
                style={{ marginBottom: 16 }}
                message={`Base URL：${selectedPreset.base_url}`}
                description={`协议：${providerProtocolLabel(selectedPresetProviderType ?? selectedPreset.provider_type)}；填写 Key 后获取当前可用模型。`}
              />
          )}
          <Form.Item name="name" label="Provider 名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="api_key" label="API Key" rules={[{ required: true, message: '请输入 API Key' }]}>
            <Input.Password autoComplete="off" placeholder="仅加密保存于服务器" onChange={handlePresetApiKeyChange} />
          </Form.Item>
          <Button
            icon={<CloudDownloadOutlined />}
            loading={discoveringPresetModels}
            onClick={handleDiscoverPresetModels}
            style={{ marginBottom: 16 }}
          >
            获取当前可用模型
          </Button>
          {presetDiscovery?.warning && <Alert type="warning" showIcon message={presetDiscovery.warning} style={{ marginBottom: 16 }} />}
          {presetDiscovery && installableModels.length === 0 && (
            <Alert type="error" showIcon message="没有获取到可添加的模型，请确认 API Key 有模型列表权限后重试。" style={{ marginBottom: 16 }} />
          )}
          {presetDiscovery && installableModels.length > 0 && (
            <Form.Item name="model_names" label={`选择要添加的模型（${presetDiscovery.source}）`} rules={[{ required: true, message: '至少选择一个模型' }]}>
              <Checkbox.Group style={{ width: '100%' }}>
                <div className="amp-discover-list" style={{ width: '100%', maxHeight: 300 }}>
                  {installableModels.map((model) => (
                    <div key={model.model_name} className="amp-discover-item">
                      <Checkbox value={model.model_name} style={{ width: '100%' }}>
                        <div className="amp-discover-item-content">
                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                            <strong>{model.display_name}</strong>
                            <Text type="secondary" className="model-calls-mono" style={{ fontSize: 11.5 }}>{model.model_name}</Text>
                          </div>
                          <Space size={[4, 4]} wrap>
                            {model.thinking_efforts.length > 0 && <Tag color="cyan" style={{ marginInlineEnd: 0 }}>思考强度</Tag>}
                            {Boolean(model.thinking_config.enabled) && model.thinking_efforts.length === 0 ? <Tag color="cyan" style={{ marginInlineEnd: 0 }}>可开关思考</Tag> : null}
                            <Tag color={model.context_window_source === '供应商接口' ? 'green' : 'gold'} style={{ marginInlineEnd: 0 }}>
                              入 {formatKTokens(model.context_compaction_threshold_tokens)} / 出 {formatKTokens(model.max_output_tokens)}
                            </Tag>
                          </Space>
                        </div>
                      </Checkbox>
                    </div>
                  ))}
                </div>
              </Checkbox.Group>
            </Form.Item>
          )}
          <Form.Item name="set_as_default" label="设首个模型为默认模型" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={discoverModalProvider ? `获取模型：${discoverModalProvider.name}` : '获取模型'}
        open={Boolean(discoverModalProvider)}
        className="admin-model-modal"
        onCancel={() => {
          setDiscoverModalProvider(null)
          setDiscovery(null)
          setDiscoveredModelSearch('')
        }}
        onOk={handleImportDiscoveredModels}
        okText="添加选中模型"
        okButtonProps={{ disabled: selectedDiscoveredModels.length === 0 }}
        confirmLoading={importingModels}
        width={isCompact ? 'calc(100vw - 24px)' : 680}
        centered
        destroyOnHidden
      >
        {discovery?.warning && <Alert type="warning" showIcon message={discovery.warning} style={{ marginBottom: 16 }} />}
        {discovery && (
          <>
            <Text type="secondary">模型来源：{discovery.source}</Text>
            <Space orientation="vertical" size={10} style={{ width: '100%', marginTop: 12 }}>
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="搜索模型名称"
                aria-label="搜索模型"
                value={discoveredModelSearch}
                onChange={(event) => setDiscoveredModelSearch(event.target.value)}
              />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <Space size={12}>
                  <Checkbox
                    checked={allFilteredModelsSelected}
                    indeterminate={!allFilteredModelsSelected && someFilteredModelsSelected}
                    disabled={filteredSelectableModelNames.length === 0}
                    onChange={(event) => handleSelectFilteredDiscoveredModels(event.target.checked)}
                  >
                    全选
                  </Checkbox>
                  <Button
                    type="link"
                    size="small"
                    disabled={!someFilteredModelsSelected}
                    onClick={() => handleSelectFilteredDiscoveredModels(false)}
                    style={{ paddingInline: 0 }}
                  >
                    全不选
                  </Button>
                </Space>
                <Text type="secondary">
                  已选 {selectedDiscoveredModels.length} / 可添加 {selectableDiscoveredModelCount}
                </Text>
              </div>
              <div className="amp-discover-list">
                {filteredDiscoveredModels.length > 0 ? (
                  filteredDiscoveredModels.map((model: DiscoveredModelItem) => {
                    const exists = existingDiscoveredModelNames.has(model.model_name)
                    const isSelected = selectedDiscoveredModelNames.has(model.model_name)
                    return (
                      <div
                        key={model.model_name}
                        className={`amp-discover-item${exists ? ' is-exists' : ''}${isSelected ? ' is-selected' : ''}`}
                      >
                        <Checkbox
                          checked={isSelected}
                          disabled={exists}
                          style={{ width: '100%' }}
                          onChange={(event) => handleToggleDiscoveredModel(model.model_name, event.target.checked)}
                        >
                          <div className="amp-discover-item-content">
                            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                              <strong>{model.display_name}</strong>
                              <Text type="secondary" className="model-calls-mono" style={{ fontSize: 11.5 }}>{model.model_name}</Text>
                              {exists && <Tag style={{ marginInlineEnd: 0 }}>已添加</Tag>}
                            </div>
                            <Space size={[4, 4]} wrap>
                              {model.thinking_efforts.length > 0 && (
                                <Tag color="cyan" style={{ marginInlineEnd: 0 }}>{model.thinking_efforts.join(' / ')}</Tag>
                              )}
                              <Tag color={model.context_window_source === '供应商接口' ? 'green' : 'gold'} style={{ marginInlineEnd: 0 }}>
                                入 {formatKTokens(model.context_compaction_threshold_tokens)} / 出 {formatKTokens(model.max_output_tokens)}
                              </Tag>
                            </Space>
                          </div>
                        </Checkbox>
                      </div>
                    )
                  })
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有匹配的模型" />
                )}
              </div>
            </Space>
          </>
        )}
      </Modal>

      <Modal
        title={editingModel ? `编辑模型：${editingModel.display_name}` : '添加模型'}
        open={modelModalProviderId !== null}
        className="admin-model-modal admin-model-editor-modal"
        width={isCompact ? 'calc(100vw - 16px)' : 1080}
        centered
        onCancel={() => {
          setModelModalProviderId(null)
          setEditingModel(null)
        }}
        onOk={handleSaveModel}
        confirmLoading={savingModel}
        destroyOnHidden
      >
        <Form form={modelForm} layout="vertical" className="model-editor-form">
          <div className="model-editor-form-grid">
            <div>
              <Form.Item
                name="model_name"
                label="模型名称（调用 API 时使用）"
                rules={[{ required: true, message: '请输入模型名称' }]}
              >
                <Input disabled={!!editingModel} placeholder="例如：deepseek-chat / claude-sonnet-4-5-20250929" />
              </Form.Item>
              <Form.Item name="display_name" label="展示名称" rules={[{ required: true, message: '请输入展示名称' }]}>
                <Input placeholder="用于前端模型选择器展示" />
              </Form.Item>
              <Form.Item name="description" label="模型描述" extra="在编辑器的模型下拉选择器中显示，便于区分模型的擅长场景与限制。">
                <Input.TextArea
                  autoSize={{ minRows: 2, maxRows: 4 }}
                  maxLength={1024}
                  showCount
                  placeholder="例如：适合长文改写与结构化排版，速度较快"
                />
              </Form.Item>
              <div className="model-editor-token-grid">
                <Form.Item
                  name="input_limit_k"
                  label="最大输入（K tokens）"
                  rules={[{ required: true, message: '请输入最大输入' }]}
                >
                  <InputNumber min={1} max={1999} step={1} precision={0} style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item
                  name="output_limit_k"
                  label="单次最大输出（K tokens）"
                  rules={[{ required: true, message: '请输入最大输出' }]}
                >
                  <InputNumber min={1} max={1000} step={1} precision={0} style={{ width: '100%' }} />
                </Form.Item>
              </div>
              {automaticTokenBudget && (
                <Space size={[8, 8]} wrap className="model-editor-automatic-budget" aria-label="自动配置">
                  <Text type="secondary">自动配置</Text>
                  <Tag>压缩阈值 {formatKTokens(automaticTokenBudget.context_compaction_threshold_tokens)}</Tag>
                  <Tag>触发后整理为精简任务记忆，按需读取历史</Tag>
                  <Tag>工具预览 {formatKTokens(automaticTokenBudget.tool_result_max_tokens)}</Tag>
                </Space>
              )}
            </div>
            <div>
              <div className="model-editor-switch-grid">
                <Form.Item name="is_default" label="设为默认模型" valuePropName="checked">
                  <Switch />
                </Form.Item>
                <Form.Item name="is_enabled" label="启用模型" valuePropName="checked">
                  <Switch />
                </Form.Item>
              </div>
              <AvailabilityTimeRangesFormItem />
              <Form.Item
                name="is_multimodal"
                label="支持图片交互"
                valuePropName="checked"
                extra="开启后，用户可在聊天输入框选择或粘贴图片。请仅为确认支持视觉输入的模型开启。"
              >
                <Switch />
              </Form.Item>
              <Form.Item
                name="image_delivery_mode"
                label="查看图片时的传输方式"
                extra="自动按接口判断。优先 URL 时，由上游读取 OSS 签名链接。本地图片或上游明确拒绝链接时会使用 Base64。"
              >
                <Select options={IMAGE_DELIVERY_OPTIONS} disabled={!modelSupportsImages} />
              </Form.Item>
              <Form.Item
                name="supports_disabled_thinking"
                label="支持不思考"
                valuePropName="checked"
                extra="关闭后，编辑器不会发送禁止思考参数，已保存的旧请求也会自动按默认思考设置执行。"
              >
                <Switch />
              </Form.Item>
            </div>
          </div>
          <Collapse
            size="small"
            activeKey={advancedPanelKeys}
            onChange={(keys) => setAdvancedPanelKeys(Array.isArray(keys) ? keys.map(String) : [String(keys)])}
            items={[
              {
                key: 'advanced',
                forceRender: true,
                label: (
                  <Space size={8} wrap>
                    <span>高级推理与缓存参数</span>
                    {hasAdvancedThinkingConfigured ? (
                      <Tag color="blue" style={{ marginInlineEnd: 0 }}>已配置</Tag>
                    ) : (
                      <Text type="secondary" style={{ fontSize: 12 }}>思考强度、提示缓存与自定义 JSON</Text>
                    )}
                  </Space>
                ),
                children: (
                  <>
                    <Form.Item
                      name="thinking_efforts"
                      label="思考强度"
                      extra={isAnthropicProvider
                        ? 'Claude 通过 Anthropic adaptive thinking 与 output_config.effort 传递强度。'
                        : isGeminiNativeProvider
                          ? 'Gemini 2.5 使用 thinkingBudget；Gemini 3 使用 thinkingLevel。'
                          : 'OpenAI 兼容协议通过 reasoning_effort 传递极简、低、中、高、超高或最大强度。'}
                    >
                      <Checkbox.Group
                        options={isAnthropicProvider
                          ? THINKING_EFFORT_OPTIONS.filter((option) => option.value !== 'minimal')
                          : isGeminiNativeProvider
                            ? THINKING_EFFORT_OPTIONS.filter((option) => ['minimal', 'low', 'medium', 'high', 'max'].includes(option.value))
                            : THINKING_EFFORT_OPTIONS}
                      />
                    </Form.Item>
                    <Form.Item
                      name="default_thinking_effort"
                      label="默认思考强度"
                      extra="聊天设置选择“默认”时使用；自动会沿用高级 JSON 的 enabled 参数。"
                    >
                      <Select
                        options={[
                          { value: 'auto', label: '自动（使用 enabled 参数）' },
                          ...defaultThinkingEffortOptions,
                        ]}
                      />
                    </Form.Item>
                    {supportsPromptCache && (
                      <Form.Item
                        name="prompt_cache_enabled"
                        label="提示缓存优化"
                        valuePropName="checked"
                        extra="请在当前模型和网关验证后开启。按供应商协议启用稳定缓存键或原生缓存边界，分离固定规则与最新状态，并保留工具历史的稳定前缀；关闭后恢复原提示传递方式。缓存命中由上游服务决定，不会复用旧回答。"
                      >
                        <Switch />
                      </Form.Item>
                    )}
                    <Form.Item
                      name="thinking_config_text"
                      label="高级思考参数 JSON（可选）"
                      style={{ marginBottom: 0 }}
                      extra={isAnthropicProvider
                        ? 'Claude 示例：{"enabled":{"thinking":{"type":"adaptive"},"effort":"medium"},"disabled":{},"efforts":{"xhigh":{"thinking":{"type":"adaptive"},"effort":"xhigh"}}}'
                        : isGeminiNativeProvider
                          ? 'Gemini 示例：{"enabled":{"thinkingConfig":{"includeThoughts":true,"thinkingBudget":-1}},"disabled":{"thinkingConfig":{"includeThoughts":false,"thinkingBudget":0}}}'
                          : 'OpenAI 示例：{"enabled":{"reasoning_effort":"medium"},"disabled":{"reasoning_effort":"none"},"efforts":{"high":{"reasoning_effort":"high"}}}'}
                    >
                      <Input.TextArea
                        autoSize={{ minRows: 3, maxRows: 8 }}
                        placeholder={isAnthropicProvider
                          ? '例如：{"enabled":{"thinking":{"type":"adaptive"},"effort":"medium"}}'
                          : isGeminiNativeProvider
                            ? '例如：{"enabled":{"thinkingConfig":{"includeThoughts":true,"thinkingBudget":-1}}}'
                            : '例如：{"enabled":{"reasoning_effort":"medium"},"disabled":{"reasoning_effort":"none"}}'}
                      />
                    </Form.Item>
                  </>
                ),
              },
            ]}
          />
        </Form>
      </Modal>

      <Modal
        title={accessModalModel ? `模型权限：${accessModalModel.display_name}` : '模型权限'}
        open={Boolean(accessModalModel)}
        className="admin-model-modal"
        width={isCompact ? 'calc(100vw - 24px)' : 540}
        centered
        onCancel={() => setAccessModalModel(null)}
        onOk={handleSaveModelAccess}
        confirmLoading={savingAccess}
        destroyOnHidden
      >
        <Form form={accessForm} layout="vertical">
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="管理员始终可以使用模型。受限模型会授权给所选用户或任一所选用户组的成员。"
          />
          <Form.Item name="access_mode" label="使用范围" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'all', label: '所有已启用用户' },
                { value: 'restricted', label: '仅指定用户和用户组' },
              ]}
            />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(previous, current) => previous.access_mode !== current.access_mode}>
            {({ getFieldValue }) => getFieldValue('access_mode') === 'restricted' && (
              <>
                <Form.Item name="allowed_user_ids" label="允许使用的用户">
                  <Select
                    mode="multiple"
                    allowClear
                    loading={loadingAccessTargets}
                    optionFilterProp="label"
                    placeholder="选择用户"
                    options={accessUsers.map((user) => ({
                      value: user.id,
                      label: `${user.display_name || user.username}（${user.username}）${user.is_active ? '' : ' - 已禁用'}`,
                    }))}
                  />
                </Form.Item>
                <Form.Item name="allowed_group_ids" label="允许使用的用户组">
                  <Select
                    mode="multiple"
                    allowClear
                    loading={loadingAccessTargets}
                    optionFilterProp="label"
                    placeholder="选择用户组"
                    options={accessGroups.map((group) => ({ value: group.id, label: `${group.name}（${group.members.length} 人）` }))}
                  />
                </Form.Item>
              </>
            )}
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
