import { ApiOutlined } from '@ant-design/icons'
import { Select } from 'antd'
import type { AIModelItem } from '../types'

interface ModelSelectorProps {
  models: AIModelItem[]
  value: number | null
  onChange: (modelId: number) => void
  loading?: boolean
  disabled?: boolean
}

function formatContextWindow(tokens?: number): string | null {
  if (!tokens || tokens <= 0) return null
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(tokens % 1_000_000 === 0 ? 0 : 1)}M 上下文`
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}K 上下文`
  return `${tokens} tokens`
}

export default function ModelSelector({ models, value, onChange, loading, disabled }: ModelSelectorProps) {
  return (
    <Select
      style={{ width: '100%' }}
      placeholder={models.length === 0 ? '暂未配置可用 AI 模型' : '选择或搜索 AI 模型'}
      loading={loading}
      disabled={disabled}
      showSearch
      optionFilterProp="searchText"
      value={value ?? undefined}
      onChange={onChange}
      labelRender={({ value: selectedValue }) => {
        const selected = models.find((model) => model.id === selectedValue)
        if (!selected) return '选择 AI 模型'
        return (
          <span className="model-select-value">
            <span className="model-select-value-name">{selected.display_name}</span>
            {selected.provider_name && <span className="model-select-value-provider">{selected.provider_name}</span>}
          </span>
        )
      }}
      options={models.map((m) => ({
        value: m.id,
        label: m.display_name,
        searchText: `${m.display_name} ${m.model_name} ${m.provider_name} ${m.description}`.toLowerCase(),
        description: m.description,
        providerName: m.provider_name,
        isDefault: m.is_default,
        isMultimodal: m.is_multimodal,
        contextLabel: formatContextWindow(m.context_window_tokens),
        promptCacheEnabled: m.prompt_cache_enabled,
      }))}
      optionRender={(option) => (
        <div className="model-select-option">
          <div className="model-select-option-head">
            <span className="model-select-option-name">{option.data.label}</span>
            {option.data.isDefault === true && <span className="model-select-option-default">默认</span>}
          </div>
          <div className="model-select-option-meta">
            {typeof option.data.providerName === 'string' && option.data.providerName.trim() && (
              <span className="model-select-option-provider"><ApiOutlined />{option.data.providerName}</span>
            )}
            {typeof option.data.contextLabel === 'string' && (
              <span>{option.data.contextLabel}</span>
            )}
            {option.data.isMultimodal === true && <span>支持图片</span>}
            {option.data.promptCacheEnabled === true && <span>缓存优化</span>}
          </div>
          {typeof option.data.description === 'string' && option.data.description.trim() && (
            <div className="model-select-option-description">{option.data.description}</div>
          )}
        </div>
      )}
      notFoundContent={models.length === 0 ? '请先在「AI 模型管理」中配置模型' : '没有匹配的模型'}
    />
  )
}
