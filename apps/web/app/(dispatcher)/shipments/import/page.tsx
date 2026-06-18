import type { Metadata } from 'next';
import { type Shipment } from '@routepulse/shared';
import { ActionBar } from '@/components/ActionBar';
import { Button, ButtonLink } from '@/components/Button';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { Icon } from '@/components/icons';
import { ImportWorkbench, type DemoPreviewRow } from '@/components/ImportWorkbench';
import { PageHeader } from '@/components/PageHeader';
import { loadImportData } from '@/lib/live-data';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Shipment Import — RoutePulse' };

/** Mocked validation outcomes by preview-row position for the pre-upload demo state. */
const ROW_VALIDATION: DemoPreviewRow['status'][] = [
  'valid',
  'valid',
  'review',
  'valid',
  'missing-window',
];

function windowLabel(s: Shipment) {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${fmt(s.windowStart)} – ${fmt(s.windowEnd)}`;
}

export default async function ShipmentImportPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const { rows, totalStops, live } = await loadImportData(session?.access_token);

  const initialPreview: DemoPreviewRow[] = rows.map(({ shipment, customerName, address }, i) => {
    const status = ROW_VALIDATION[i] ?? 'valid';
    return {
      customer: customerName,
      address,
      window: status === 'missing-window' ? null : windowLabel(shipment),
      weight: `${shipment.weightLb} lb`,
      priority: shipment.priority,
      status,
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

      <DataSourceNotice live={live} />

      <ImportWorkbench initialPreview={initialPreview} initialTotal={totalStops} />

      <ActionBar
        left={
          <span className="inline-flex items-center gap-2">
            <Icon name="checkCircle" className="h-4 w-4 text-emerald-500" />
            Validation runs locally on the API — no rows are saved until you confirm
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
