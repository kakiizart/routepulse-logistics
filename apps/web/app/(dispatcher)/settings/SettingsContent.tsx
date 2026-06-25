'use client';

import { useState, useEffect } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { buttonClasses } from '@/components/Button';
import { useAuth } from '@/lib/auth-context';

const US_TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HT)' },
];

const ROLE_TONE: Record<string, BadgeTone> = {
  admin: 'warning',
  dispatcher: 'info',
  driver: 'neutral',
};

type SettingsTab = 'profile' | 'organization';

const TABS: { id: SettingsTab; label: string; icon: IconName }[] = [
  { id: 'profile', label: 'Profile', icon: 'users' },
  { id: 'organization', label: 'Organization', icon: 'building' },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function SettingsContent() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [timezone, setTimezone] = useState('America/New_York');
  const [saved, setSaved] = useState(false);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? 'Dispatcher';
  const email = user?.email ?? '—';
  const role = (user?.user_metadata?.role as string | undefined) ?? 'dispatcher';

  useEffect(() => {
    const stored = localStorage.getItem('rp_timezone');
    if (stored) setTimezone(stored);
  }, []);

  function handleSave() {
    localStorage.setItem('rp_timezone', timezone);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your profile and organization preferences."
      />

      <div className="flex gap-8">
        {/* Vertical section nav */}
        <nav aria-label="Settings sections" className="w-44 shrink-0">
          <ul className="flex flex-col gap-0.5">
            {TABS.map((tab) => (
              <li key={tab.id}>
                <button
                  type="button"
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                  }`}
                >
                  <Icon name={tab.icon} className="h-4 w-4 shrink-0" />
                  {tab.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Content */}
        <div className="min-w-0 flex-1">
          {activeTab === 'profile' && (
            <Panel title="Profile">
              <div className="flex max-w-lg flex-col gap-6">
                {/* Avatar + name summary */}
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xl font-bold text-white">
                    {initials(displayName)}
                  </span>
                  <div>
                    <p className="text-base font-semibold text-slate-900">{displayName}</p>
                    <StatusBadge
                      tone={ROLE_TONE[role] ?? 'neutral'}
                      className="mt-1 capitalize"
                    >
                      {role}
                    </StatusBadge>
                  </div>
                </div>

                <hr className="border-slate-100" />

                <div className="grid gap-4">
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      Display Name
                    </p>
                    <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900">
                      {displayName}
                    </p>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      Email
                    </p>
                    <div className="flex items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
                      {email}
                      <span className="ml-auto rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Read-only
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      Role
                    </p>
                    <div className="flex items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
                      <StatusBadge
                        tone={ROLE_TONE[role] ?? 'neutral'}
                        className="capitalize"
                      >
                        {role}
                      </StatusBadge>
                      <span className="ml-auto text-xs text-slate-400">Assigned by admin</span>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          )}

          {activeTab === 'organization' && (
            <Panel title="Organization">
              <div className="flex max-w-lg flex-col gap-6">
                <div className="grid gap-4">
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      Organization Name
                    </p>
                    <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900">
                      RoutePulse Logistics
                    </p>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      Organization ID
                    </p>
                    <div className="flex items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
                      <span className="font-mono text-xs text-slate-500">org-erp-erie-001</span>
                      <span className="ml-auto rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Read-only
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="tz-select"
                      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                    >
                      Timezone
                    </label>
                    <select
                      id="tz-select"
                      value={timezone}
                      onChange={(e) => {
                        setTimezone(e.target.value);
                        setSaved(false);
                      }}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {US_TIMEZONES.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSave}
                    className={buttonClasses('primary')}
                  >
                    <Icon name="check" className="h-4 w-4" />
                    Save Preferences
                  </button>
                  {saved && (
                    <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                      <Icon name="checkCircle" className="h-4 w-4" />
                      Saved
                    </span>
                  )}
                </div>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
