'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Shipment } from '@routepulse/shared';
import { Icon } from './icons';
import { StatusBadge, type BadgeTone } from './StatusBadge';
import { useAuth } from '@/lib/auth-context';
import { getShipments } from '@/lib/api-client';

const STATUS_TONE: Record<Shipment['status'], BadgeTone> = {
  pending: 'neutral',
  assigned: 'info',
  in_transit: 'warning',
  delivered: 'success',
  failed: 'danger',
  cancelled: 'neutral',
};

// Module-level cache — one fetch per browser session per token.
let cachedShipments: Shipment[] | null = null;
let fetchPromise: Promise<Shipment[]> | null = null;

async function loadShipments(token?: string): Promise<Shipment[]> {
  if (cachedShipments) return cachedShipments;
  if (!fetchPromise) {
    fetchPromise = getShipments(token).then((data) => {
      cachedShipments = data;
      return data;
    }).catch(() => {
      fetchPromise = null;
      return [];
    });
  }
  return fetchPromise;
}

function filterShipments(shipments: Shipment[], query: string): Shipment[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return shipments
    .filter(
      (s) =>
        s.trackingNumber.toLowerCase().includes(q) ||
        s.status.replace('_', ' ').toLowerCase().includes(q) ||
        s.priority.toLowerCase().includes(q),
    )
    .slice(0, 8);
}

function formatWindow(s: Shipment): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${fmt(s.windowStart)} – ${fmt(s.windowEnd)}`;
}

export function SearchBar() {
  const { token } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSearch = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setResults([]);
        setOpen(false);
        return;
      }
      setLoading(true);
      try {
        const shipments = await loadShipments(token ?? undefined);
        const filtered = filterShipments(shipments, q);
        setResults(filtered);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setQuery(val);
    setActiveIndex(-1);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void runSearch(val), 300);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      if (results[activeIndex]) navigate();
    }
  }

  function navigate() {
    setOpen(false);
    setQuery('');
    router.push('/shipments/import');
  }

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  // Cleanup debounce on unmount
  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <label className="relative block">
        <span className="sr-only">Search shipments</span>
        {loading ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
            <svg
              className="h-4 w-4 animate-spin text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 0 1 8-8V0C5.4 0 0 5.4 0 12h4z"
              />
            </svg>
          </span>
        ) : (
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
        )}
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (query.trim() && results.length > 0) setOpen(true);
          }}
          placeholder="Search routes, drivers, or active orders…"
          className="w-full rounded-md border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          role="combobox"
          aria-expanded={open}
          aria-controls="search-results-listbox"
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `search-result-${activeIndex}` : undefined}
        />
      </label>

      {open && (
        <ul
          id="search-results-listbox"
          role="listbox"
          aria-label="Shipment search results"
          className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {results.length === 0 ? (
            <li
              role="option"
              aria-selected={false}
              className="px-4 py-3 text-sm text-slate-400"
            >
              No results for &ldquo;{query}&rdquo;
            </li>
          ) : (
            results.map((s, i) => (
              <li
                key={s.id}
                id={`search-result-${i}`}
                role="option"
                aria-selected={i === activeIndex}
              >
                <button
                  type="button"
                  onClick={() => navigate()}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 ${i === activeIndex ? 'bg-slate-50' : ''}`}
                >
                  <Icon name="file" className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-slate-900">{s.trackingNumber}</span>
                    <span className="block text-xs text-slate-400">{formatWindow(s)}</span>
                  </span>
                  <StatusBadge tone={STATUS_TONE[s.status]}>
                    {s.status.replace('_', ' ')}
                  </StatusBadge>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
