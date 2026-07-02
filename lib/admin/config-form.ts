export function parseJson<T>(raw: string, fallback: T): T {
  if (!raw.trim()) return fallback
  try {
    const parsed = JSON.parse(raw)
    return (parsed ?? fallback) as T
  } catch {
    return fallback
  }
}

export function stringifyJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}
