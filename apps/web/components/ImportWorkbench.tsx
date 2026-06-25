'use client';

import { useEffect, useRef, useState } from 'react';
import { Button, buttonClasses } from '@/components/Button';
import { DataTable } from '@/components/DataTable';
import { Icon, type IconName } from '@/components/icons';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import {
  uploadShipmentManifest,
  type ImportRow,
  type ShipmentImportResult,
} from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { sessionGet, sessionRemove, sessionSet } from '@/lib/session-store';

const IMPORT_SESSION_KEY = 'rp_import_result';

/** Demo preview row computed server-side (bundled data, pre-upload state). */
export interface DemoPreviewRow {
  customer: string;
  address: string;
  window: string | null;
  weight: string;
  priority: string;
  status: 'valid' | 'review' | 'missing-window';
}

interface ImportWorkbenchProps {
  initialPreview: DemoPreviewRow[];
  initialTotal: number;
}

const PREVIEW_LIMIT = 8;
const EXCEPTION_LIMIT = 6;

const PRIORITY_TONE: Record<string, BadgeTone> = {
  // shared/seed vocabulary (demo rows)
  standard: 'neutral',
  priority: 'info',
  express: 'warning',
  critical: 'danger',
  // CSV import vocabulary (API rows)
  low: 'neutral',
  normal: 'neutral',
  high: 'warning',
  urgent: 'danger',
};

const IMPORT_RULES: { label: string; done: boolean }[] = [
  { label: 'Customer Name', done: true },
  { label: 'Address', done: true },
  { label: 'City, State, ZIP', done: true },
  { label: 'Time Window', done: true },
  { label: 'Weight (lb)', done: true },
  { label: 'Priority', done: true },
  { label: 'Special Instructions', done: false },
];

const DEMO_EXCEPTIONS: { row: number; customer: string; reason: string }[] = [
  { row: 42, customer: 'Millcreek Family Practice', reason: 'Invalid ZIP code format detected.' },
  { row: 87, customer: 'Lakeshore Veterinary', reason: 'Missing required time window.' },
  { row: 102, customer: 'Eastside Auto Parts', reason: 'Duplicate customer record.' },
  { row: 115, customer: 'Edinboro Office Solutions', reason: 'Address could not be geocoded.' },
  { row: 121, customer: 'Northcoast Restaurant Supply', reason: 'Duplicate customer record.' },
];

function StatusCell({ tone, label }: { tone: 'ok' | 'warn' | 'bad'; label: string }) {
  const color =
    tone === 'ok' ? 'text-emerald-600' : tone === 'warn' ? 'text-amber-600' : 'text-red-600';
  const dot = tone === 'ok' ? 'bg-emerald-500' : tone === 'warn' ? 'bg-amber-500' : 'bg-red-500';
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function apiRowStatus(row: ImportRow): { tone: 'ok' | 'warn' | 'bad'; label: string } {
  if (row.status === 'valid') return { tone: 'ok', label: 'Valid' };
  if (row.status === 'duplicate') return { tone: 'warn', label: 'Duplicate' };
  return row.errors.length > 0
    ? { tone: 'bad', label: 'Needs review' }
    : { tone: 'warn', label: 'Check warnings' };
}

export function ImportWorkbench({ initialPreview, initialTotal }: ImportWorkbenchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<ShipmentImportResult | null>(null);
  const { token } = useAuth();

  useEffect(() => {
    const saved = sessionGet<ShipmentImportResult | null>(IMPORT_SESSION_KEY, null);
    if (saved) setResult(saved);
  }, []);

  async function handleFile(file: File) {
    setUploading(true);
    setError(null);
    setFileName(file.name);
    sessionRemove(IMPORT_SESSION_KEY);
    try {
      const importResult = await uploadShipmentManifest(file, token ? { token } : undefined);
      sessionSet(IMPORT_SESSION_KEY, importResult);
      setResult(importResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setUploading(false);
    }
  }

  const summary = result
    ? {
        total: result.summary.totalRows,
        valid: result.summary.validRows,
        review: result.summary.reviewRows,
        highPriority: result.summary.highPriorityRows,
        duplicates: result.summary.duplicateRows,
      }
    : {
        total: initialTotal,
        valid: initialTotal - 5,
        review: 5,
        highPriority: 3,
        duplicates: 2,
      };

  const summaryCards: { value: number; label: string; icon: IconName; tone: string }[] = [
    { value: summary.total, label: 'Total stops', icon: 'history', tone: 'bg-slate-100 text-slate-600' },
    { value: summary.valid, label: 'Valid rows', icon: 'checkCircle', tone: 'bg-emerald-50 text-emerald-600' },
    { value: summary.review, label: 'Need review', icon: 'alertTriangle', tone: 'bg-red-50 text-red-600' },
    { value: summary.highPriority, label: 'High priority', icon: 'zap', tone: 'bg-blue-50 text-blue-600' },
    { value: summary.duplicates, label: 'Duplicates detected', icon: 'file', tone: 'bg-amber-50 text-amber-600' },
  ];

  const previewRows = result
    ? result.rows.slice(0, PREVIEW_LIMIT).map((row) => {
        const status = apiRowStatus(row);
        return {
          customer: (
            <span className="font-semibold text-slate-900">{row.customerName || '—'}</span>
          ),
          address: [row.address, row.city, `${row.state} ${row.zip}`.trim()]
            .filter(Boolean)
            .join(', '),
          window: row.deliveryWindow || <span className="text-slate-400">—</span>,
          weight: row.packageWeight != null ? `${row.packageWeight} lb` : '—',
          priority: (
            <StatusBadge tone={PRIORITY_TONE[row.priority] ?? 'neutral'}>
              {row.priority || '—'}
            </StatusBadge>
          ),
          status: <StatusCell tone={status.tone} label={status.label} />,
        };
      })
    : initialPreview.map((row) => ({
        customer: <span className="font-semibold text-slate-900">{row.customer}</span>,
        address: row.address,
        window: row.window ?? <span className="text-slate-400">—</span>,
        weight: row.weight,
        priority: (
          <StatusBadge tone={PRIORITY_TONE[row.priority] ?? 'neutral'}>{row.priority}</StatusBadge>
        ),
        status:
          row.status === 'valid' ? (
            <StatusCell tone="ok" label="Valid" />
          ) : (
            <StatusCell tone="bad" label={row.status === 'review' ? 'Needs review' : 'Missing window'} />
          ),
      }));

  const exceptions = result
    ? result.rows
        .filter((row) => row.status !== 'valid')
        .slice(0, EXCEPTION_LIMIT)
        .map((row) => ({
          row: row.rowNumber,
          customer: row.customerName || '(missing name)',
          reason: row.errors[0] ?? row.warnings[0] ?? 'Needs review.',
        }))
    : DEMO_EXCEPTIONS;
  const exceptionCount = result ? result.summary.reviewRows : DEMO_EXCEPTIONS.length;

  return (
    <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
      <div className="min-w-0 space-y-6">
        {error ? (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
          >
            <Icon name="alertTriangle" className="h-4 w-4 shrink-0" />
            <span>
              <strong className="font-semibold">Upload failed:</strong> {error}
            </span>
          </div>
        ) : null}

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files[0];
            if (file && !uploading) void handleFile(file);
          }}
          className={`rounded-lg border-2 border-dashed bg-white px-6 py-10 text-center transition-colors ${
            dragActive ? 'border-navy-900 bg-blue-50/50' : 'border-slate-300'
          }`}
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-navy-900">
            <Icon name="upload" className={`h-7 w-7 ${uploading ? 'animate-pulse' : ''}`} />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            {uploading ? 'Validating manifest…' : 'Upload Manifest'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {uploading
              ? `Checking ${fileName ?? 'your file'} against the import rules.`
              : 'Drag and drop your CSV files here, or click to browse files from your computer.'}
          </p>
          <button
            type="button"
            className={`${buttonClasses('primary')} mt-5 disabled:opacity-60`}
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'Validating…' : 'Choose File'}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            className="sr-only"
            aria-label="Upload CSV manifest"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          {result && fileName && !uploading ? (
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <Icon name="checkCircle" className="h-4 w-4" />
              Validated {fileName} — {result.summary.totalRows} rows
            </p>
          ) : (
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Supported formats: .csv, .tsv
            </p>
          )}
        </div>

        {/* Validation summary */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {summaryCards.map((s) => (
            <div
              key={s.label}
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-card"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${s.tone}`}>
                <Icon name={s.icon} className="h-5 w-5" />
              </span>
              <span>
                <span className="tnum block text-xl font-bold leading-tight text-slate-900">
                  {s.value}
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {s.label}
                </span>
              </span>
            </div>
          ))}
        </div>

        {/* Stops preview */}
        <Panel
          title="Stops Preview"
          headerRight={
            <>
              <Button size="sm" aria-label="Filter stops">
                <Icon name="filter" className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" aria-label="Preview settings">
                <Icon name="settings" className="h-3.5 w-3.5" />
              </Button>
            </>
          }
          bodyClassName=""
        >
          <DataTable
            caption="Preview of imported delivery stops"
            columns={[
              { key: 'customer', header: 'Customer' },
              { key: 'address', header: 'Address', className: 'max-w-[260px]' },
              { key: 'window', header: 'Time Window' },
              { key: 'weight', header: 'Weight', align: 'right' },
              { key: 'priority', header: 'Priority' },
              { key: 'status', header: 'Status' },
            ]}
            rows={previewRows}
          />
          <footer className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
            <p className="text-sm text-slate-500">
              Showing {previewRows.length} of {summary.total} stops
            </p>
            <div className="flex gap-1.5">
              <Button size="sm" aria-label="Previous page">
                <Icon name="chevronLeft" className="h-4 w-4" />
              </Button>
              <Button size="sm" aria-label="Next page">
                <Icon name="chevronRight" className="h-4 w-4" />
              </Button>
            </div>
          </footer>
        </Panel>
      </div>

      {/* Right rail */}
      <div className="space-y-6">
        <section className="rounded-lg bg-navy-900 p-5 text-slate-300 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Icon name="info" className="h-5 w-5" />
            Import Rules
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Ensure your CSV contains these specific headers for automatic mapping.
          </p>
          <ul className="mt-4 space-y-2.5">
            {IMPORT_RULES.map((rule) => (
              <li key={rule.label} className="flex items-center gap-2.5 text-sm">
                {rule.done ? (
                  <Icon name="checkCircle" className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-500" />
                )}
                {rule.label}
                {rule.done ? null : <span className="text-xs text-slate-500">(optional)</span>}
              </li>
            ))}
          </ul>
        </section>

        <Panel
          title={<span className="text-red-700">Exceptions ({exceptionCount})</span>}
          icon={<Icon name="alertTriangle" className="h-5 w-5 text-red-500" />}
          bodyClassName=""
        >
          {exceptions.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No exceptions — every row passed validation.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {exceptions.map((e) => (
                <li key={`${e.row}-${e.customer}`} className="px-5 py-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Row #{e.row}: {e.customer}
                  </h3>
                  <p className="mt-0.5 text-sm text-red-600">{e.reason}</p>
                  <div className="mt-2 flex gap-4">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600 hover:text-slate-900"
                    >
                      <Icon name="file" className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600 hover:text-red-600"
                    >
                      <Icon name="x" className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <footer className="border-t border-slate-100 px-5 py-3 text-center">
            <button type="button" className="text-sm font-semibold text-slate-600 hover:text-slate-900">
              View All Exceptions
            </button>
          </footer>
        </Panel>
      </div>
    </div>
  );
}
