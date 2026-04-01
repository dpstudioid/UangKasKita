import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { getMonthName } from '@/lib/format';
import { toast } from '@/hooks/use-toast';
import { Check, X, Zap, ChevronRight } from 'lucide-react';

export default function IuranPage() {
  const { user, isAdmin } = useAuth();
  const [iuranList, setIuranList] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [showVerify, setShowVerify] = useState(false);

  const now = new Date();
  const bulan = now.getMonth() + 1;
  const tahun = now.getFullYear();

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    const { data: iurans } = await supabase.from('iuran').select('*').eq('bulan', bulan).eq('tahun', tahun);
    if (iurans) setIuranList(iurans);
    const { data: profs } = await supabase.from('profiles').select('*');
    if (profs) {
      const map: Record<string, any> = {};
      profs.forEach(p => { map[p.user_id] = p; });
      setProfiles(map);
    }
  }

  const lunas = iuranList.filter(i => i.status === 'lunas').length;
  const pending = iuranList.filter(i => i.status === 'pending').length;
  const belum = iuranList.filter(i => i.status === 'belum').length;
  const total = iuranList.length;
  const pct = total > 0 ? Math.round((lunas / total) * 100) : 0;
  const pendingList = iuranList.filter(i => i.status === 'pending');

  async function confirmIuran(iuranId: string) {
    const { error } = await supabase.from('iuran').update({ status: 'pending', confirmed_at: new Date().toISOString() }).eq('id', iuranId);
    if (!error) { toast({ title: '✅ Iuran dikonfirmasi, menunggu verifikasi admin' }); fetchData(); }
  }

  async function verifyIuran(iuranId: string, approve: boolean) {
    if (approve) {
      await supabase.from('iuran').update({ status: 'lunas', verified_by: user?.id }).eq('id', iuranId);
      toast({ title: '✅ Pembayaran disetujui' });
    } else {
      await supabase.from('iuran').update({ status: 'belum', confirmed_at: null }).eq('id', iuranId);
      toast({ title: '❌ Pembayaran ditolak' });
    }
    fetchData();
  }

  const getBadgeClass = (status: string) => {
    if (status === 'lunas') return 'bg-kas-green/15 text-kas-green';
    if (status === 'pending') return 'bg-kas-yellow/15 text-kas-yellow';
    return 'bg-kas-red/15 text-kas-red';
  };

  const getAvatarBg = (status: string) => {
    if (status === 'lunas') return 'bg-gradient-to-br from-primary to-orange-400';
    if (status === 'pending') return 'bg-gradient-to-br from-kas-yellow to-yellow-600';
    return 'bg-gradient-to-br from-kas-red to-red-700';
  };

  return (
    <div className="pb-4 animate-page">
      <div className="px-5 pt-5 flex items-center justify-between animate-fade-in-up">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Iuran</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">{getMonthName(bulan)} {tahun}</p>
        </div>
        {isAdmin && pending > 0 && (
          <button onClick={() => setShowVerify(true)} className="w-[38px] h-[38px] bg-card rounded-xl flex items-center justify-center border border-border text-muted-foreground relative card-hover animate-bounce-in">
            <Check size={18} />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full text-[9px] font-bold text-white flex items-center justify-center animate-glow-pulse">{pending}</span>
          </button>
        )}
      </div>

      {/* Progress Card */}
      <div className="mx-5 my-4 bg-card rounded-[20px] p-[18px] border border-border animate-fade-in-up stagger-1">
        <div className="flex justify-between items-center mb-3.5">
          <p className="text-[15px] font-bold">Progress Pembayaran</p>
          <p className="text-2xl font-bold text-primary">{pct}%</p>
        </div>
        <div className="h-2.5 bg-kas-bg3 rounded-full overflow-hidden mb-3">
          <div className="h-full bg-gradient-to-r from-kas-orange-dark to-primary rounded-full animate-progress" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex gap-4">
          <div><p className="text-base font-bold text-kas-green">{lunas}</p><p className="text-[11px] text-muted-foreground mt-0.5">Lunas</p></div>
          <div><p className="text-base font-bold text-kas-yellow">{pending}</p><p className="text-[11px] text-muted-foreground mt-0.5">Pending</p></div>
          <div><p className="text-base font-bold text-primary">{belum}</p><p className="text-[11px] text-muted-foreground mt-0.5">Belum</p></div>
          <div><p className="text-base font-bold text-muted-foreground">{total}</p><p className="text-[11px] text-muted-foreground mt-0.5">Total</p></div>
        </div>
      </div>

      {/* Verify Banner */}
      {isAdmin && pending > 0 && (
        <button onClick={() => setShowVerify(true)} className="mx-5 mb-4 w-[calc(100%-40px)] bg-gradient-to-r from-kas-yellow/15 to-kas-yellow/5 border border-kas-yellow/30 rounded-2xl p-3.5 flex items-center gap-3 animate-fade-in-up stagger-2 card-hover">
          <Zap size={24} className="text-kas-yellow" />
          <div className="flex-1 text-left">
            <p className="text-[13px] font-bold text-kas-yellow">{pending} Menunggu Verifikasi <span className="inline-block w-2 h-2 bg-primary rounded-full animate-pulse-dot ml-1" /></p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Ketuk untuk approve/reject</p>
          </div>
          <ChevronRight size={18} className="text-kas-yellow" />
        </button>
      )}

      {/* Staff List */}
      <div className="mx-5">
        <p className="text-[11px] text-kas-text3 font-bold tracking-wider uppercase mb-2 animate-fade-in-up stagger-2">Daftar Staff ({total})</p>
        {iuranList.map((iuran, i) => {
          const prof = profiles[iuran.user_id];
          const isOwn = iuran.user_id === user?.id;
          return (
            <div key={iuran.id} className="flex items-center gap-3 p-3 bg-card rounded-[14px] mb-2 border border-border animate-fade-in-up card-hover" style={{ animationDelay: `${i * 0.05 + 0.2}s` }}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base font-bold text-white shrink-0 ${getAvatarBg(iuran.status)}`}>
                {prof?.avatar_initials || '??'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{prof?.nama || 'Unknown'}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{prof?.departemen || ''}</p>
              </div>
              {iuran.status === 'belum' && isOwn && !isAdmin ? (
                <button onClick={() => confirmIuran(iuran.id)} className="px-3 py-1.5 bg-primary/20 border border-primary/40 rounded-lg text-primary text-xs font-bold btn-press">
                  Konfirmasi
                </button>
              ) : (
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${getBadgeClass(iuran.status)}`}>
                  {iuran.status}
                </span>
              )}
            </div>
          );
        })}
        {total === 0 && <p className="text-center text-muted-foreground text-sm py-8">Belum ada data iuran bulan ini</p>}
      </div>

      {/* Verify Modal */}
      {showVerify && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end animate-fade-in" onClick={() => setShowVerify(false)}>
          <div className="bg-kas-card2 rounded-t-[28px] p-7 pb-10 w-full border-t border-border animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 bg-border rounded mx-auto mb-5" />
            <h3 className="text-lg font-bold text-center mb-2">⚡ Verifikasi Pembayaran</h3>
            <p className="text-sm text-muted-foreground text-center mb-6">{pending} pembayaran menunggu verifikasi</p>
            {pendingList.map(iuran => {
              const prof = profiles[iuran.user_id];
              return (
                <div key={iuran.id} className="bg-kas-bg3 rounded-[14px] p-3 mb-2 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-sm font-bold text-white shrink-0">
                    {prof?.avatar_initials || '??'}
                  </div>
                  <div className="flex-1">
                    <p className="text-[13px] font-bold">{prof?.nama || 'Unknown'}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{iuran.confirmed_at ? new Date(iuran.confirmed_at).toLocaleDateString('id-ID') : ''}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => verifyIuran(iuran.id, true)} className="px-3 py-1.5 bg-kas-green/20 border border-kas-green/40 rounded-lg text-kas-green text-xs font-bold btn-press">
                      <Check size={14} />
                    </button>
                    <button onClick={() => verifyIuran(iuran.id, false)} className="px-3 py-1.5 bg-kas-red/15 border border-kas-red/30 rounded-lg text-kas-red text-xs font-bold btn-press">
                      <X size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
