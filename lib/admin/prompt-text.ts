/** Lấy text thuần từ HTML prompt (TipTap) để validate không rỗng. */
export function promptTextContent(html: string): string {
  if (!html.trim()) return ''
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u00a0/g, ' ')
    .trim()
}
