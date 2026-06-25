'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCard, type AlertSeverity } from './AlertCard';
import { Icon } from './icons';
import { StatusBadge } from './StatusBadge';

type AlertAction = { label: string; primary?: boolean };

type AlertData = {
  id: string;
  severity: AlertSeverity;
  title: string;
  badge: string;
  body: string;
  meta?: { label: string; value: string }[];
  actions?: AlertAction[];
  driverPhone?: string;
  routeId?: string;
};

const INITIAL_ALERTS: AlertData[] = [
  {
    id: 'alert-presque-isle',
    severity: 'critical',
    title: 'Presque Isle Pharmacy',
    badge: 'High risk',
    body: 'Traffic delay on I-90 (eastbound).',
    meta: [
      { label: 'ETA', value: '11:45 AM (+22m)' },
      { label: 'Driver', value: 'D. Kim' },
    ],
    actions: [{ label: 'Reassign Stop', primary: true }, { label: 'Message Driver' }],
  },
  {
    id: 'alert-lakeview',
    severity: 'warning',
    title: 'Lakeview Clinic',
    badge: 'Medium risk',
    body: 'Tight time window (closes 1:00 PM).',
    actions: [{ label: 'Contact Driver' }, { label: 'Notify Customer' }],
  },
  {
    id: 'alert-harbor',
    severity: 'low',
    title: 'Harbor Logistics',
    badge: 'Low risk',
    body: 'Minor weather on the bayfront (rain).',
  },
];

export function RiskMonitor() {
  const [alerts, setAlerts] = useState<AlertData[]>(INITIAL_ALERTS);
  const [notice, setNotice] = useState<string | null>(null);
  const router = useRouter();

  function dismiss(id: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  function showNotice(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  }

  function handleAction(alert: AlertData, label: string) {
    switch (label) {
      case 'Call Driver':
      case 'Contact Driver':
        if (alert.driverPhone) {
          window.location.href = `tel:${alert.driverPhone}`;
        } else {
          showNotice('Contact driver via dispatch radio.');
        }
        dismiss(alert.id);
        break;

      case 'Message Driver':
      case 'Notify Customer':
        showNotice('Message logged — no reply channel configured. Use dispatch radio.');
        dismiss(alert.id);
        break;

      case 'Reassign Stop': {
        const confirmed = window.confirm(
          `Reassign stop for "${alert.title}"?\n\nThis will remove the current assignment and return the stop to the queue.`,
        );
        if (confirmed) dismiss(alert.id);
        break;
      }

      case 'Dispatch Next Truck':
        router.push('/optimization');
        break;

      case 'View Route':
        router.push(alert.routeId ? `/routes/${alert.routeId}` : '/routes');
        break;

      default:
        showNotice(`Action taken: ${label}`);
        dismiss(alert.id);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Icon name="alertTriangle" className="h-5 w-5 text-amber-500" />
        <h2 className="text-base font-semibold text-slate-900">Risk Monitor</h2>
        <StatusBadge
          tone={alerts.length > 0 ? 'warning' : 'neutral'}
          className="ml-auto"
        >
          {alerts.length} {alerts.length === 1 ? 'alert' : 'alerts'}
        </StatusBadge>
      </div>

      {notice ? (
        <div className="rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700" role="status">
          {notice}
        </div>
      ) : null}

      {alerts.length === 0 ? (
        <p className="text-sm text-slate-500">No active alerts.</p>
      ) : null}

      {alerts.map((alert) => (
        <AlertCard
          key={alert.id}
          severity={alert.severity}
          title={alert.title}
          badge={alert.badge}
          body={alert.body}
          meta={alert.meta}
          actions={alert.actions}
          onAction={(label) => handleAction(alert, label)}
        />
      ))}
    </div>
  );
}
