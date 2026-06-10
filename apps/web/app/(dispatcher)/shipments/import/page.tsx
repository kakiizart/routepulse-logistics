import type { Metadata } from 'next';
import { SAMPLE_CUSTOMERS, SAMPLE_SHIPMENTS, type Shipment } from '@routepulse/shared';
import { ActionBar } from '@/components/ActionBar';
import { Button, ButtonLink } from '@/components/Button';
import { DataTable } from '@/components/DataTable';
import { Icon, type IconName } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';

export const metadata: Metadata = { title: 'Shipment Import — RoutePulse' };

const VALIDATION_SUMMARY: { value: number; label: string; icon: IconName; tone: string }[] = [
  { value: 124, label: 'Total stops', icon: 'history', tone: 'bg-slate-100 text-slate-600' },
  { value: 119, label: 'Valid addresses', icon: 'checkCircle', tone: 'bg-emerald-50 text-emerald-600' },
  { value: 5, label: 'Need review', icon: 'alertTriangle', tone: 'bg-red-50 text-red-600' },
  { value: 3, label: 'High priority', icon: 'zap', tone: 'bg-blue-50 text-blue-600' },
  { value: 2, label: 'Duplicates detected', icon: 'file', tone: 'bg-amber-50 text-amber-600' },
];

const IMPORT_RULES: { label: string; done: boolean }[] = [
  { label: 'Customer Name', done: true },
  { label: 'Address', done: true },
  { label: 'City, State, ZIP', done: true },
  { label: 'Time Window', done: false },
  { label: 'Weight (lb)', done: false },
  { label: 'Priority', done: false },
  { label: 'Special Instructions', done: false },
];

const EXCEPTIONS: { row: number; customer: string; reason: string }[] = [
  { row: 42, customer: 'Millcreek Family Practice', reason: 'Invalid ZIP code format detected.' },
  { row: 87, customer: 'Lakeshore Veterinary', reason: 'Missing required time window.' },
  { row: 102, customer: 'Eastside Auto Parts', reason: 'Duplicate customer record.' },
  { row: 115, customer: 'Edinboro Office Solutions', reason: 'Address could not be geocoded.' },
  { row: 121, customer: 'Northcoast Restaurant Supply', reason: 'Duplicate customer record.' },
];

const PRIORITY_TONE: Record<Shipment['priority'], BadgeTone> = {
  standard: 'neutral',
  priority: 'info',
  express: 'warning',
  critical: 'danger',
};

/** Preview rows pulled from the seeded Erie shipments (weights in lb). */
const PREVIEW_IDS: { shipmentId: string; status: 'valid' | 'review' | 'missing-window' }[] = [
  { shipmentId: 'shp-2026-0001', status: 'valid' }, // Bayfront Medical Supply
  { shipmentId: 'shp-2026-0006', status: 'valid' }, // Erie Dental Group
  { shipmentId: 'shp-2026-0011', status: 'review' }, // Lakeview Clinic
  { shipmentId: 'shp-2026-0002', status: 'valid' }, // Harbor Logistics
  { shipmentId: 'shp-2026-0019', status: 'missing-window' }, // Northcoast Restaurant Supply
];

function windowLabel(s: Shipment) {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${fmt(s.windowStart)} – ${fmt(s.windowEnd)}`;
}

export default function ShipmentImportPage() {
  const previewRows = PREVIEW_IDS.map(({ shipmentId, status }) => {
    const shipment = SAMPLE_SHIPMENTS.find((s) => s.id === shipmentId)!;
    const customer = SAMPLE_CUSTOMERS.find((c) => c.id === shipment.customerId)!;
    return {
      customer: <span className="font-semibold text-slate-900">{customer.name}</span>,
      address: `${customer.address.line1}, ${customer.address.city}, ${customer.address.state} ${customer.address.postalCode}`,
      window:
        status === 'missing-window' ? (
          <span className="text-slate-400">—</span>
        ) : (
          windowLabel(shipment)
        ),
      weight: `${shipment.weightLb} lb`,
      priority: (
        <StatusBadge tone={PRIORITY_TONE[shipment.priority]}>{shipment.priority}</StatusBadge>
      ),
      status:
        status === 'valid' ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Valid
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            {status === 'review' ? 'Needs review' : 'Missing window'}
          </span>
        ),
    };
  });

  return (
    <>
      <PageHeader
        title="Import Delivery Stops"
        description="Upload shipments, validate addresses, and prepare routes for optimization with precision geospatial mapping."
        actions={
          <>
            <Button>
              <Icon name="download" className="h-4 w-4" />
              Download CSV Template
            </Button>
            <Button variant="subtle">
              <Icon name="history" className="h-4 w-4" />
              Import History
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
          {/* Dropzone */}
          <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-navy-900">
              <Icon name="upload" className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">Upload Manifest</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Drag and drop your CSV or Excel files here, or click to browse files from your
              computer.
            </p>
            <Button variant="primary" className="mt-5">
              Choose File
            </Button>
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Supported formats: .csv, .xlsx, .tsv
            </p>
          </div>

          {/* Validation summary */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            {VALIDATION_SUMMARY.map((s) => (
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
              <p className="text-sm text-slate-500">Showing 5 of 124 stops</p>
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
                </li>
              ))}
            </ul>
          </section>

          <Panel
            title={<span className="text-red-700">Exceptions ({EXCEPTIONS.length})</span>}
            icon={<Icon name="alertTriangle" className="h-5 w-5 text-red-500" />}
            bodyClassName=""
          >
            <ul className="divide-y divide-slate-100">
              {EXCEPTIONS.map((e) => (
                <li key={e.row} className="px-5 py-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Row #{e.row}: {e.customer}
                  </h3>
                  <p className="mt-0.5 text-sm text-red-600">{e.reason}</p>
                  <div className="mt-2 flex gap-4">
                    <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600 hover:text-slate-900">
                      <Icon name="file" className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600 hover:text-red-600">
                      <Icon name="x" className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="border-t border-slate-100 px-5 py-3 text-center">
              <button type="button" className="text-sm font-semibold text-slate-600 hover:text-slate-900">
                View All Exceptions
              </button>
            </footer>
          </Panel>
        </div>
      </div>

      <ActionBar
        left={
          <span className="inline-flex items-center gap-2">
            <Icon name="checkCircle" className="h-4 w-4 text-emerald-500" />
            All changes auto-saved to cloud draft at 10:41 AM
          </span>
        }
      >
        <Button variant="subtle">Save Draft</Button>
        <Button>Validate Addresses</Button>
        <ButtonLink href="/routes/optimization" variant="primary" className="uppercase tracking-[0.06em]">
          Continue to Route Optimization
        </ButtonLink>
      </ActionBar>
    </>
  );
}
