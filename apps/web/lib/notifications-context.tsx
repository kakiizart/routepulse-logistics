'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

export type NotificationType = 'info' | 'warning' | 'alert';

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  timestamp: Date;
}

interface NotificationsContextValue {
  notifications: Notification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-1',
    title: 'Route ERP-104 departed 8 min late',
    body: 'Driver Marcus Johnson started route ERP-104 behind schedule — traffic delay on Peach St.',
    type: 'warning',
    read: false,
    timestamp: new Date(Date.now() - 8 * 60_000),
  },
  {
    id: 'notif-2',
    title: '5 shipments pending assignment',
    body: "Unassigned shipments will miss today's dispatch window if not assigned by 11:00 AM.",
    type: 'alert',
    read: false,
    timestamp: new Date(Date.now() - 22 * 60_000),
  },
  {
    id: 'notif-3',
    title: 'Route optimization available',
    body: 'New driver checked in — re-running the solver may save 4.2 mi on ERP-121.',
    type: 'info',
    read: false,
    timestamp: new Date(Date.now() - 47 * 60_000),
  },
];

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);

  function markRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount: notifications.filter((n) => !n.read).length,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be called inside <NotificationsProvider>');
  return ctx;
}
