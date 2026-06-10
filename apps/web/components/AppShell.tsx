import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/** Fixed-fluid hybrid: 260px navy rail + fluid content on the slate-50 canvas. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto w-full max-w-content flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
