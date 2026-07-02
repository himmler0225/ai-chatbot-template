'use client';

import { Textarea } from '@/components/ui/textarea';
import { ConfigSection } from '@/components/admin/config-section';

export function JsonConfigEditor({
  title,
  description,
  value,
  onChange,
  rows = 18,
}: {
  title: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <ConfigSection title={title} description={description}>
      <Textarea
        className="min-h-[280px] font-mono text-xs leading-relaxed"
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
    </ConfigSection>
  );
}
