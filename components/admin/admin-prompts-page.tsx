'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { adminFetch } from '@/lib/admin/client';
import {
  parsePrompts,
  stringifyPrompts,
  validatePromptsDocument,
} from '@/lib/admin/prompt-groups';
import { adminT } from '@/lib/admin/messages';
import {
  getRichTextFields,
  pickLocalized,
  type ConfigBundleMeta,
  type ConfigFieldMeta,
} from '@/lib/admin/config-meta';
import { getByPath, setByPath } from '@/lib/admin/config-path';
import { parseJson, stringifyJson } from '@/lib/admin/config-form';
import { AdminPageLayout } from '@/components/admin/admin-page-layout';
import { AdminTabList } from '@/components/admin/admin-tab-list';
import { PromptRichEditor } from '@/components/admin/prompt-rich-editor';
import { useAdminConfigStore } from '@/stores/adminConfigStore';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AdminPromptsPageSkeleton } from '@/components/skeletons/prompt-editor-skeleton';
import { useI18n } from '@/hooks/use-i18n';
import type { Locale, MessageKey } from '@/lib/i18n';

type ConfigRes = {
  success: boolean;
  data: { config: Record<string, string>; meta?: ConfigBundleMeta };
};

function promptTabLabel(field: ConfigFieldMeta, locale: Locale): string {
  const full = pickLocalized(locale, field.label, field.path);
  const separator = full.includes(' – ') ? ' – ' : full.includes(' - ') ? ' - ' : null;
  if (separator) {
    const parts = full.split(separator);
    return parts[parts.length - 1]?.trim() || full;
  }
  return full;
}

const PROMPT_I18N_KEYS: Record<string, { label: MessageKey; description: MessageKey }> = {
  'agent.system': {
    label: 'admin.prompts.tab.agent.system',
    description: 'admin.prompts.desc.agent.system',
  },
  'agent.synth_system': {
    label: 'admin.prompts.tab.agent.synth_system',
    description: 'admin.prompts.desc.agent.synth_system',
  },
  'review_summary.system': {
    label: 'admin.prompts.tab.review_summary.system',
    description: 'admin.prompts.desc.review_summary.system',
  },
  'review_summary.prompt': {
    label: 'admin.prompts.tab.review_summary.prompt',
    description: 'admin.prompts.desc.review_summary.prompt',
  },
  'aspect_group.system': {
    label: 'admin.prompts.tab.aspect_group.system',
    description: 'admin.prompts.desc.aspect_group.system',
  },
  'aspect_group.prompt': {
    label: 'admin.prompts.tab.aspect_group.prompt',
    description: 'admin.prompts.desc.aspect_group.prompt',
  },
  'aspect_summary.system': {
    label: 'admin.prompts.tab.aspect_summary.system',
    description: 'admin.prompts.desc.aspect_summary.system',
  },
  'aspect_summary.prompt': {
    label: 'admin.prompts.tab.aspect_summary.prompt',
    description: 'admin.prompts.desc.aspect_summary.prompt',
  },
};

function promptFieldPath(field: ConfigFieldMeta): string {
  return field.path.trim();
}

export function AdminPromptsPage() {
  const { t, locale } = useI18n();
  const qc = useQueryClient();
  const { setKey, resetDraft } = useAdminConfigStore();
  const [localRaw, setLocalRaw] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'config'],
    queryFn: () => adminFetch<ConfigRes>('/api/admin/config'),
  });

  const promptsMeta = data?.data?.meta?.items?.PROMPTS;
  const richFields = useMemo(
    () => getRichTextFields(promptsMeta?.fields),
    [promptsMeta?.fields],
  );

  useEffect(() => {
    if (!richFields.length) return;
    if (!activeTab || !richFields.some((field) => field.path === activeTab)) {
      setActiveTab(richFields[0].path);
    }
  }, [richFields, activeTab]);

  const rawValue = useMemo(() => {
    if (dirty && localRaw != null) return localRaw;
    return data?.data?.config?.PROMPTS ?? '';
  }, [data, dirty, localRaw]);

  const dataObj = useMemo(
    () => parseJson<Record<string, unknown>>(rawValue, parsePrompts(rawValue)),
    [rawValue],
  );
  const liveValidationError = useMemo(() => {
    if (!dirty) return null;
    return validatePromptsDocument(parsePrompts(rawValue), { t: adminT });
  }, [dirty, rawValue]);

  const pageTitle = pickLocalized(locale, promptsMeta?.label, t('admin.prompts.title'));
  const activeField = richFields.find((field) => field.path === activeTab);

  const tabs = richFields.map((field) => {
    const path = promptFieldPath(field);
    const known = PROMPT_I18N_KEYS[path];
    return {
      id: field.path,
      label: known ? t(known.label) : promptTabLabel(field, locale),
    };
  });

  const patchField = (path: string, value: string) => {
    setDirty(true);
    setLocalRaw((prev) => {
      const base = parseJson<Record<string, unknown>>(
        prev ?? data?.data?.config?.PROMPTS ?? '',
        structuredClone(dataObj) as Record<string, unknown>,
      );
      const next = structuredClone(base) as Record<string, unknown>;
      setByPath(next, path, value);
      return stringifyJson(next);
    });
  };

  const saveMut = useMutation({
    mutationFn: (raw: string) =>
      adminFetch('/api/admin/config', {
        method: 'PATCH',
        json: { updates: { PROMPTS: raw } },
      }),
    onSuccess: () => {
      setSuccess(t('admin.prompts.saved'));
      setError(null);
      setDirty(false);
      setLocalRaw(null);
      resetDraft();
      qc.invalidateQueries({ queryKey: ['admin', 'config'] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleSave = () => {
    const currentDoc = parsePrompts(rawValue);
    const validation = liveValidationError ?? validatePromptsDocument(currentDoc, { t: adminT });
    if (validation) {
      setError(validation);
      return;
    }
    const raw = dirty && localRaw != null ? localRaw : stringifyPrompts(currentDoc);
    setKey('PROMPTS', raw);
    saveMut.mutate(raw);
  };

  return (
    <AdminPageLayout
      title={pageTitle}
      description={t('admin.prompts.description')}
      actions={
        dirty ? (
          <Button
            onClick={handleSave}
            disabled={saveMut.isPending || Boolean(liveValidationError)}
          >
            <Save className="size-4" />
            {t('admin.prompts.save')}
          </Button>
        ) : null
      }
    >
      {liveValidationError || error ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{liveValidationError ?? error}</AlertDescription>
        </Alert>
      ) : null}
      {success ? (
        <Alert className="mb-4">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? (
        <AdminPromptsPageSkeleton />
      ) : richFields.length > 0 && activeField ? (
        <>
          <AdminTabList
            className="mb-6"
            tabs={tabs}
            active={activeTab}
            onChange={setActiveTab}
          />
          <div className="space-y-2">
            {(() => {
              const path = promptFieldPath(activeField);
              const known = PROMPT_I18N_KEYS[path];
              const normalizedLabel = known
                ? t(known.label)
                : pickLocalized(locale, activeField.label, activeField.path);
              const normalizedDescription = known
                ? t(known.description)
                : pickLocalized(locale, activeField.description);

              return (
                <>
            <p className="text-sm font-medium">
                    {normalizedLabel}
            </p>
                  {normalizedDescription ? (
              <p className="text-muted-foreground text-xs leading-relaxed">
                      {normalizedDescription}
              </p>
            ) : null}
                </>
              );
            })()}
            <PromptRichEditor
              key={activeField.path}
              value={
                typeof getByPath(dataObj, activeField.path) === 'string'
                  ? (getByPath(dataObj, activeField.path) as string)
                  : ''
              }
              onChange={(html) => patchField(activeField.path, html)}
            />
          </div>
        </>
      ) : (
        <p className="text-muted-foreground text-sm">{t('admin.prompts.empty')}</p>
      )}
    </AdminPageLayout>
  );
}
