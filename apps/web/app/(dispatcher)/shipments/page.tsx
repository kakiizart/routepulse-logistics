import type { Metadata } from 'next';
import { SAMPLE_CUSTOMERS, SAMPLE_SHIPMENTS } from '@routepulse/shared';
import type { ShipmentStatus } from '@routepulse/shared';
import { ButtonLink } from '@/components/Button';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { getShipments } from '@/lib/api-client';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Shipments — RoutePulse' };

const STATUS_LABEL: Record<ShipmentStatus, string> = {
  pending: 'Pending',
  assigned: 'Assigned',
  in_transit: 'In Transit',
  delivered: 'Delivered',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

const STATUS_TONE: Record<ShipmentStatus, BadgeTone> = {
  pending: 'neutral',
  assigned: 'warning',
  in_transit: 'info',
  delivered: 'success',
  failed: 'danger',
  cancelled: 'neutral',
};

export default async function ShipmentsPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const token = session?.access_token;

  let shipments = SAMPLE_SHIPMENTS;
  let live = false;

  try {
    shipments = await getShipments(token);
    live = true;
  } catch {
    // fall back to bundled demo data
  }

  // Customer lookup works with demo IDs; live Postgres UUIDs fall through to "—"
  const customerMap = new Map(SAMPLE_CUSTOMERS.map((c) => [c.id, c]));

  const inTransit = shipments.filter((s) => s.status === 'in_transit').length;
  const delivered = shipments.filter((s) => s.status === 'delivered').length;
  const pending = shipments.filter(
    (s) => s.status === 'pending' || s.status === 'assigned',
  ).length;
  const totalWeight = shipments.reduce((s, sh) => s + sh.weightLb, 0);

  const tableRows = shipments.map((shipment) => {
    const customer = customerMap.get(shipment.customerId);
    const destCity = customer ? `${customer.address.city}, ${customer.address.state}` : null;
    return {
      tracking: (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {shipment.trackingNumber}
        </span>
      ),
      customer: customer ? (
        <span className="text-slate-700">{customer.name}</span>
      ) : (
        <span className="font-mono text-xs text-slate-400">
          {shipment.customerId.slice(-8)}
        </span>
      ),
      route: destCity ? (
        <span className="text-slate-600">
          Erie, PA{' '}
          <span className="text-slate-400">→</span>{' '}
          {destCity}
        </span>
      ) : (
        <span className="text-slate-400">—</span>
      ),
      status: (
        <StatusBadge tone={STATUS_TONE[shipment.status]}>
          {STATUS_LABEL[shipment.status]}
        </StatusBadge>
      ),
      weight: (
        <span className="font-semibold text-slate-900">{shipment.weightLb} lb</span>
      ),
    };
  });

  return (
    <>
      <PageHeader
        title="Shipments"
        description="Track all inbound and outbound shipments. Import a manifest to batch-add new deliveries."
        actions={
          <ButtonLink href="/shipments/import" variant="primary">
            <Icon name="upload" className="h-4 w-4" />
            Import Shipments
          </ButtonLink>
        }
      />

      <DataSourceNotice live={live} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Shipments" value={String(shipments.length)} icon="file" />
        <MetricCard label="In Transit" value={String(inTransit)} icon="truck" />
        <MetricCard label="Delivered" value={String(delivered)} icon="checkCircle" />
        <MetricCard
          label="Pending / Assigned"
          value={String(pending)}
          icon="clock"
          delta={`${totalWeight.toLocaleString()} lb total`}
          deltaTone="neutral"
        />
      </div>

      <Panel
        title="All Shipments"
        icon={<Icon name="file" className="h-5 w-5 text-slate-400" />}
        headerRight={
          <ButtonLink href="/shipments/import" size="sm">
            <Icon name="upload" className="h-3.5 w-3.5" />
            Import
          </ButtonLink>
        }
        bodyClassName=""
      >
        {shipments.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Icon name="file" className="h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-slate-500">No shipments yet</p>
            <p className="text-xs text-slate-400">
              Import a CSV manifest to add shipments to the system.
            </p>
          </div>
        ) : (
          <DataTable
            caption="All shipments with customer, delivery route, status, and weight"
            columns={[
              { key: 'tracking', header: 'Tracking #' },
              { key: 'customer', header: 'Customer' },
              { key: 'route', header: 'Origin → Destination' },
              { key: 'status', header: 'Status' },
              { key: 'weight', header: 'Weight', align: 'right' },
            ]}
            rows={tableRows}
          />
        )}
      </Panel>
    </>
  );
}
