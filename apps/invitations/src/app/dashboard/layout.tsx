import type { Viewport } from 'next';
import DashboardFonts from '@/app/components/dashboard-fonts';
import LiveRefresh from '@/app/components/live-refresh';

// Browser chrome matches the dashboard's sage background.
export const viewport: Viewport = { themeColor: '#e9efe6' };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DashboardFonts />
      <LiveRefresh />
      {children}
    </>
  );
}
