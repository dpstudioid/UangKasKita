import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import LoginPage from './LoginPage';
import DashboardPage from './DashboardPage';
import KasPage from './KasPage';
import IuranPage from './IuranPage';
import PinjamanPage from './PinjamanPage';
import ProfilePage from './ProfilePage';
import BottomNav from '@/components/BottomNav';

export default function Index() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [pageKey, setPageKey] = useState(0);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground animate-pulse">Memuat...</p>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  const pages: Record<string, React.ReactNode> = {
    dashboard: <DashboardPage key={pageKey} />,
    kas: <KasPage key={pageKey} />,
    iuran: <IuranPage key={pageKey} />,
    pinjaman: <PinjamanPage key={pageKey} />,
    profile: <ProfilePage key={pageKey} />,
  };

  function handleNavigate(page: string) {
    setActivePage(page);
    setPageKey(k => k + 1);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {pages[activePage]}
      </div>
      <BottomNav active={activePage} onNavigate={handleNavigate} />
    </div>
  );
}
