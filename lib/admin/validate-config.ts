import { JSON_CONFIG_KEYS } from '@/lib/admin/config-keys'
import { parseJson } from '@/lib/admin/config-form'
import { isMaskedSecret } from '@/lib/admin/mask'
import { validateModelsConfig } from '@/lib/admin/models-config'
import {
  COUNTRY_CODE_REGEX,
  PROXY_DIRECT_VALUE_REGEX,
  PROXY_POOL_KEY_REGEX,
  URL_REGEX,
} from '@/lib/admin/constants/proxy-pools'

type TFn = (key: string, opts?: Record<string, string>) => string

const AGENT_INT_FIELDS = [
  'max_iter',
  'max_comments',
  'max_comment_len',
  'max_list_items',
  'max_result_chars',
  'curated_top_n',
] as const

function validateJson(raw: string, key: string, t: TFn): string | null {
  if (!raw.trim()) {
    return t('admin.config.validation.empty', { key })
  }
  try {
    JSON.parse(raw)
  } catch {
    return t('admin.config.validation.invalidJson', { key })
  }
  return null
}

function isSecretFilled(value: unknown): boolean {
  return typeof value === 'string' && (value.trim().length > 0 || isMaskedSecret(value))
}

export function validateAgentConfig(raw: string, t: TFn): string | null {
  const jsonErr = validateJson(raw, 'AI_AGENT', t)
  if (jsonErr) return jsonErr

  const data = parseJson<Record<string, unknown>>(raw, {})
  for (const field of AGENT_INT_FIELDS) {
    const val = data[field]
    if (typeof val !== 'number' || val <= 0) {
      return t('admin.config.agent.validation.field', {
        field: t(`admin.config.agent.${field}`),
      })
    }
  }
  return null
}

export function validateServicesConfig(raw: string, t: TFn): string | null {
  const jsonErr = validateJson(raw, 'SERVICES', t)
  if (jsonErr) return jsonErr

  const data = parseJson<Record<string, Record<string, unknown>>>(raw, {})
  const miner = data.data_miner ?? {}
  if (!String(miner.url ?? '').trim()) {
    return t('admin.config.services.validation.missing', { field: 'data_miner.url' })
  }
  if (!isSecretFilled(miner.key)) {
    return t('admin.config.services.validation.missing', { field: 'data_miner.key' })
  }
  return null
}

export function validateRateLimitConfig(raw: string, t: TFn): string | null {
  const jsonErr = validateJson(raw, 'RATE_LIMIT', t)
  if (jsonErr) return jsonErr

  const data = parseJson<{ apis?: Record<string, string> }>(raw, {})
  const apis = data.apis ?? {}
  const requiredApis = ['agent', 'youtube', 'qr', 'shorten']
  for (const api of requiredApis) {
    if (!String(apis[api] ?? '').trim()) {
      return t('admin.config.limits.validation.missing', { api })
    }
  }
  return null
}

type ProxyPool = {
  key?: string
  countries?: string[]
  provider?: { type?: string; value?: string; url?: string; query?: Record<string, string> }
}

type ProxyProvider = {
  type?: string
  value?: string
  url?: string
  query?: Record<string, string>
}

function hasValidCountries(countries: unknown): boolean {
  return (
    Array.isArray(countries) &&
    countries.length > 0 &&
    countries.every((c) => typeof c === 'string' && COUNTRY_CODE_REGEX.test(c.trim().toUpperCase()))
  )
}

function validateProxyProvider(
  provider: ProxyProvider | undefined,
  label: string,
  t: TFn,
): string | null {
  if (!provider?.type) {
    return t('admin.config.proxy.validation.missing', { pool: label, field: 'provider' })
  }

  if (provider.type === 'direct') {
    const directValue = String(provider.value ?? '')
    if (!directValue.trim() && !isMaskedSecret(directValue)) {
      return t('admin.config.proxy.validation.missing', { pool: label, field: 'direct value' })
    }
    if (!isMaskedSecret(directValue) && !PROXY_DIRECT_VALUE_REGEX.test(directValue.trim())) {
      return t('admin.config.proxy.validation.invalidDirect', { pool: label })
    }
    return null
  }

  if (provider.type === 'api') {
    const url = String(provider.url ?? '').trim()
    if (!url) {
      return t('admin.config.proxy.validation.missing', { pool: label, field: 'api url' })
    }
    if (!URL_REGEX.test(url)) {
      return t('admin.config.proxy.validation.invalidApiUrl', { pool: label })
    }
    return null
  }

  return t('admin.config.proxy.validation.invalidProviderType', { pool: label })
}

export function validateProxyPoolsConfig(raw: string, t: TFn): string | null {
  const jsonErr = validateJson(raw, 'PROXY_POOLS', t)
  if (jsonErr) return jsonErr

  let pools: ProxyPool[]
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return t('admin.config.proxy.validation.mustBeArray')
    }
    pools = parsed
  } catch {
    return t('admin.config.validation.invalidJson', { key: 'PROXY_POOLS' })
  }

  for (let i = 0; i < pools.length; i++) {
    const pool = pools[i] ?? {}
    const label = pool.key?.trim() || `#${i + 1}`
    if (!pool.key?.trim()) {
      return t('admin.config.proxy.validation.missing', { pool: label, field: 'key' })
    }
    if (!PROXY_POOL_KEY_REGEX.test(pool.key.trim())) {
      return t('admin.config.proxy.validation.invalidKey', { pool: label })
    }
    if (!hasValidCountries(pool.countries)) {
      return t('admin.config.proxy.validation.missing', { pool: label, field: 'countries' })
    }
    const providerErr = validateProxyProvider(pool.provider, label, t)
    if (providerErr) {
      return providerErr
    }
  }
  return null
}

const VALIDATORS: Record<string, (raw: string, t: TFn) => string | null> = {
  AI_MODELS: (raw, t) => validateModelsConfig(raw, { t }),
  AI_AGENT: validateAgentConfig,
  SERVICES: validateServicesConfig,
  RATE_LIMIT: validateRateLimitConfig,
  PROXY_POOLS: validateProxyPoolsConfig,
}

export function validateAdminConfigDraft(
  draft: Record<string, string>,
  t: TFn,
): string | null {
  for (const [key, raw] of Object.entries(draft)) {
    const specific = VALIDATORS[key]
    if (specific) {
      const err = specific(raw, t)
      if (err) return err
      continue
    }
    if (JSON_CONFIG_KEYS.has(key)) {
      const err = validateJson(raw, key, t)
      if (err) return err
    }
  }
  return null
}
