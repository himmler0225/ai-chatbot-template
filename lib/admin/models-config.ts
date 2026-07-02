import { isMaskedSecret } from '@/lib/admin/mask'
import {
  MODEL_BASE_URL_REGEX,
  MODEL_PROVIDER_ID_REGEX,
} from '@/lib/admin/constants/models'

export type ModelProviderConfig = {
  is_active?: boolean
  api_key?: string
  base_url?: string
  model?: string
  max_tokens?: number
  tool_model?: string
  tool_max_tokens?: number
}

export const MODEL_PROVIDER_REQUIRED_FIELDS = [
  'api_key',
  'base_url',
  'model',
  'max_tokens',
  'tool_model',
  'tool_max_tokens',
] as const

type RequiredField = (typeof MODEL_PROVIDER_REQUIRED_FIELDS)[number]

const FIELD_LABEL_KEY: Record<RequiredField, string> = {
  api_key: 'admin.config.models.apiKey',
  base_url: 'admin.config.models.baseUrl',
  model: 'admin.config.models.model',
  max_tokens: 'admin.config.models.maxTokens',
  tool_model: 'admin.config.models.toolModel',
  tool_max_tokens: 'admin.config.models.toolMaxTokens',
}

function coerceBool(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase())
  }
  return Boolean(value)
}

function isFilled(field: RequiredField, value: unknown): boolean {
  if (field === 'api_key') {
    return typeof value === 'string' && (value.trim().length > 0 || isMaskedSecret(value))
  }
  if (field === 'max_tokens' || field === 'tool_max_tokens') {
    return typeof value === 'number' && value > 0
  }
  return typeof value === 'string' && value.trim().length > 0
}

export type ModelsValidationOptions = {
  t?: (key: string, opts?: Record<string, string>) => string;
};

export function validateModelsConfig(
  raw: string,
  options: ModelsValidationOptions = {},
): string | null {
  const { t = (key, opts) => opts?.defaultValue ?? key } = options

  if (!raw.trim()) {
    return t('admin.config.models.validation.empty')
  }

  let parsed: Record<string, ModelProviderConfig>
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return t('admin.config.models.validation.invalidJson')
    }
    parsed = data as Record<string, ModelProviderConfig>
  } catch {
    return t('admin.config.models.validation.invalidJson')
  }

  const ids = Object.keys(parsed)
  if (ids.length === 0) {
    return t('admin.config.models.validation.empty')
  }

  for (const id of ids) {
    if (!MODEL_PROVIDER_ID_REGEX.test(id)) {
      return t('admin.config.models.validation.invalidProviderId', { provider: id })
    }
  }

  const activeIds = ids.filter(id => coerceBool(parsed[id]?.is_active))
  if (activeIds.length !== 1) {
    return t('admin.config.models.validation.activeRequired')
  }

  for (const id of ids) {
    const cfg = parsed[id] ?? {}
    if (cfg.base_url && !MODEL_BASE_URL_REGEX.test(String(cfg.base_url))) {
      return t('admin.config.models.validation.invalidBaseUrl', { provider: id })
    }
    for (const field of MODEL_PROVIDER_REQUIRED_FIELDS) {
      if (!isFilled(field, cfg[field])) {
        const label = t(FIELD_LABEL_KEY[field])
        return t('admin.config.models.validation.missingField', { provider: id, field: label })
      }
    }
  }

  return null
}
