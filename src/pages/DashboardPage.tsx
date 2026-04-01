import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatRupiah, formatShort, formatDate, getMonthName } from '@/lib/format';
import {
  TrendingUp, TrendingDown, Users, HandCoins,
  ArrowUpRight, ArrowDownRight, AlertTriangle, Clock, Check, X
} from 'lucide-react';

export default function DashboardPage() {
  const { profile, isAdmin, user } = useAuth();
  const [stats, setStats] = useState({ saldo: 0, masuk: 0, keluar: 0, iuranCount: 0, pinjamanAktif: 0 });
  const [recentTx, setRecentTx] = useState<any[]>([]);
  const [chartData, setChartData] = useState<{ month: string; masuk: number; keluar: number }[]>([]);

  // Popup state — sequential: iuran first, then pending
  const [showIuranPopup, setShowIuranPopup] = useState(false);
  const [myIuranStatus, setMyIuranStatus] = useState<'belum' | 'pending' | 'lunas' | null>(null);
  const [showPendingPopup, setShowPendingPopup] = useState(false);
  const [pendingStaff, setPendingStaff] = useState<{ nama: string; avatar_initials: string; id: string }[]>([]);
  const alertShown = useRef(false);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    const { data: txs } = await supabase.from('transactions').select('*').order('tanggal', { ascending: false });
    if (txs) {
      const masuk = txs.filter(t => t.tipe === 'masuk').reduce((s, t) => s + t.jumlah, 0);
      const keluar = txs.filter(t => t.tipe === 'keluar').reduce((s, t) => s + t.jumlah, 0);
      setStats(prev => ({ ...prev, saldo: masuk - keluar, masuk, keluar }));
      setRecentTx(txs.slice(0, 5));
      buildChartData(txs);
    }

    const now = new Date();
    const bulan = now.getMonth() + 1;
    const tahun = now.getFullYear();

    const { count: iuranCount } = await supabase.from('iuran').select('*', { count: 'exact', head: true }).eq('status', 'lunas').eq('bulan', bulan).eq('tahun', tahun);
    const { count: pinjamanAktif } = await supabase.from('pinjaman').select('*', { count: 'exact', head: true }).eq('status', 'aktif');
    setStats(prev => ({ ...prev, iuranCount: iuranCount || 0, pinjamanAktif: pinjamanAktif || 0 }));

    if (!alertShown.current) {
      alertShown.current = true;
      await loadAlerts(bulan, tahun);
    }
  }

  async function loadAlerts(bulan: number, tahun: number) {
    // 1) Cek iuran sendiri (semua role termasuk admin)
    if (user) {
      const { data: myIuran } = await supabase
        .from('iuran').select('status')
        .eq('user_id', user.id).eq('bulan', bulan).eq('tahun', tahun)
        .single();

      if (myIuran) {
        setMyIuranStatus(myIuran.status as any);
        if (myIuran.status !== 'lunas') {
          setTimeout(() => setShowIuranPopup(true), 700);
          return; // pending popup akan muncul setelah iuran popup ditutup
        }
      }
    }

    // Jika iurannya lunas, langsung cek pending (khusus admin)
    if (isAdmin) await loadPendingStaff(bulan, tahun);
  }

  async function loadPendingStaff(bulan: number, tahun: number) {
    const { data: pendingIurans } = await supabase
      .from('iuran').select('user_id').eq('status', 'pending').eq('bulan', bulan).eq('tahun', tahun);
    if (pendingIurans && pendingIurans.length > 0) {
      const userIds = pendingIurans.map(i => i.user_id);
      const { data: profs } = await supabase
        .from('profiles').select('user_id, nama, avatar_initials').in('user_id', userIds);
      if (profs && profs.length > 0) {
        setPendingStaff(profs.map(p => ({ nama: p.nama, avatar_initials: p.avatar_initials || '', id: p.user_id })));
        setTimeout(() => setShowPendingPopup(true), 300);
      }
    }
  }

  async function handleCloseIuranPopup() {
    setShowIuranPopup(false);
    // Setelah popup iuran ditutup, tampilkan popup pending (khusus admin)
    if (isAdmin) {
      const now = new Date();
      await loadPendingStaff(now.getMonth() + 1, now.getFullYear());
    }
  }

  function buildChartData(txs: any[]) {
    const now = new Date();
    const months: { month: string; masuk: number; keluar: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = getMonthName(d.getMonth() + 1).slice(0, 3);
      const mTxs = txs.filter(t => t.tanggal?.startsWith(key));
      months.push({
        month: label,
        masuk: mTxs.filter(t => t.tipe === 'masuk').reduce((s, t) => s + t.jumlah, 0),
        keluar: mTxs.filter(t => t.tipe === 'keluar').reduce((s, t) => s + t.jumlah, 0),
      });
    }
    setChartData(months);
  }

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Selamat Pagi';
    if (h < 17) return 'Selamat Siang';
    return 'Selamat Malam';
  };

  const maxChart = Math.max(...chartData.map(d => Math.max(d.masuk, d.keluar)), 1);
  const bulanIni = getMonthName(new Date().getMonth() + 1);

  return (
    <div className="pb-4 animate-page">
      {/* Header */}
      <div className="px-5 pt-5 pb-2 animate-fade-in-up">
        <p className="text-sm text-muted-foreground">{greeting()} 👋</p>
        <h1 className="text-[22px] font-bold tracking-tight">{profile?.nama || 'User'}</h1>
      </div>

      {/* Saldo Card */}
      <div className="mx-5 my-4 bg-gradient-to-br from-kas-orange-dark via-primary to-orange-400 rounded-3xl p-[22px] relative overflow-hidden shadow-[0_12px_40px_hsl(var(--orange)/0.28)] animate-fade-in-up stagger-1 card-hover">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/[0.08] rounded-full animate-float-orb" />
        <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-white/[0.05] rounded-full" />
        <p className="text-white/70 text-xs font-semibold tracking-wider uppercase">Saldo Kas</p>
        <p className="text-white text-[28px] font-bold tracking-tight mt-1">{formatRupiah(stats.saldo)}</p>
        <div className="flex gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center">
              <ArrowUpRight size={14} className="text-white" />
            </div>
            <div>
              <p className="text-white/60 text-[9px] font-semibold uppercase">Masuk</p>
              <p className="text-white text-sm font-bold">{formatShort(stats.masuk)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center">
              <ArrowDownRight size={14} className="text-white" />
            </div>
            <div>
              <p className="text-white/60 text-[9px] font-semibold uppercase">Keluar</p>
              <p className="text-white text-sm font-bold">{formatShort(stats.keluar)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2.5 mx-5 mb-4">
        {[
          { icon: <TrendingUp size={18} className="text-kas-green" />, value: formatShort(stats.masuk), label: 'Total Masuk', color: 'green' },
          { icon: <TrendingDown size={18} className="text-kas-red" />, value: formatShort(stats.keluar), label: 'Total Keluar', color: 'red' },
          { icon: <Users size={18} className="text-kas-yellow" />, value: String(stats.iuranCount), label: 'Iuran Lunas', color: 'yellow' },
          { icon: <HandCoins size={18} className="text-primary" />, value: String(stats.pinjamanAktif), label: 'Pinjaman Aktif', color: 'orange' },
        ].map((s, i) => (
          <StatCard key={s.label} {...s} delay={i} />
        ))}
      </div>

      {/* Grafik Arus Kas */}
      {chartData.length > 0 && (
        <div className="mx-5 mb-4 bg-card rounded-[20px] p-[18px] border border-border animate-fade-in-up stagger-3">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[15px] font-bold">Arus Kas 6 Bulan</p>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-kas-green inline-block" />Masuk</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-kas-red inline-block" />Keluar</span>
            </div>
          </div>
          <div className="flex items-end gap-1.5 h-[90px]">
            {chartData.map((d, i) => (
              <div key={d.month} className="flex-1 flex flex-col items-center gap-0.5">
                <div className="w-full flex items-end gap-0.5 h-[72px]">
                  <div
                    className="flex-1 bg-gradient-to-t from-kas-green to-kas-green/50 rounded-t-[4px]"
                    style={{ height: `${Math.max(4, (d.masuk / maxChart) * 100)}%`, transition: `height 0.7s cubic-bezier(0.22,1,0.36,1) ${i * 0.06}s` }}
                  />
                  <div
                    className="flex-1 bg-gradient-to-t from-kas-red to-kas-red/50 rounded-t-[4px]"
                    style={{ height: `${Math.max(4, (d.keluar / maxChart) * 100)}%`, transition: `height 0.7s cubic-bezier(0.22,1,0.36,1) ${i * 0.06 + 0.05}s` }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground font-semibold">{d.month}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="mx-5 animate-fade-in-up stagger-4">
        <div className="text-xs font-bold text-muted-foreground tracking-wider uppercase mb-3.5 flex justify-between items-center">
          <span>Aktivitas Terbaru</span>
          <span className="text-[10px] bg-primary text-white px-2 py-0.5 rounded-full font-bold normal-case tracking-normal animate-bounce-in">{recentTx.length}</span>
        </div>
        {recentTx.map((tx, i) => (
          <div key={tx.id} className="flex items-center gap-3 py-3 border-b border-border last:border-b-0 animate-fade-in-up" style={{ animationDelay: `${i * 0.06 + 0.25}s` }}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.tipe === 'masuk' ? 'bg-kas-green/15' : 'bg-kas-red/15'}`}>
              {tx.tipe === 'masuk' ? <ArrowUpRight size={18} className="text-kas-green" /> : <ArrowDownRight size={18} className="text-kas-red" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{tx.deskripsi || tx.kategori}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{formatDate(tx.tanggal)}</p>
            </div>
            <span className={`text-sm font-bold ${tx.tipe === 'masuk' ? 'text-kas-green' : 'text-kas-red'}`}>
              {tx.tipe === 'masuk' ? '+' : '-'}{formatShort(tx.jumlah)}
            </span>
          </div>
        ))}
        {recentTx.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-8">Belum ada transaksi</p>
        )}
      </div>

      {/* ======== POPUP 1: IURAN (semua user, wajib tombol) ======== */}
      {showIuranPopup && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center px-6 animate-fade-in">
          <div className="bg-kas-card2 rounded-[28px] p-7 w-full border border-border animate-pop-in relative overflow-hidden">
            {/* decorative top strip */}
            <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-[28px] ${myIuranStatus === 'belum' ? 'bg-gradient-to-r from-kas-red to-red-400' : 'bg-gradient-to-r from-kas-yellow to-yellow-400'}`} />

            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${myIuranStatus === 'belum' ? 'bg-kas-red/15' : 'bg-kas-yellow/15'}`}>
              <AlertTriangle size={28} className={myIuranStatus === 'belum' ? 'text-kas-red' : 'text-kas-yellow'} />
            </div>

            <h3 className="text-[18px] font-bold text-center mb-1.5">
              {myIuranStatus === 'belum' ? '⚠️ Iuran Belum Dibayar' : '⏳ Iuran Menunggu Verifikasi'}
            </h3>
            <p className="text-sm text-muted-foreground text-center mb-5">
              {myIuranStatus === 'belum'
                ? `Iuran kamu bulan ${bulanIni} belum dibayar. Pilih salah satu di bawah.`
                : `Pembayaran iuran bulan ${bulanIni} sudah dikonfirmasi dan sedang menunggu verifikasi admin.`}
            </p>

            {myIuranStatus === 'belum' ? (
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={handleCloseIuranPopup}
                  className="w-full bg-gradient-to-br from-primary to-orange-400 text-white rounded-2xl py-3.5 font-bold btn-press shadow-[0_6px_20px_hsl(var(--orange)/0.3)] flex items-center justify-center gap-2"
                >
                  <Check size={16} /> Sudah Bayar
                </button>
                <button
                  onClick={handleCloseIuranPopup}
                  className="w-full bg-card border border-border text-muted-foreground rounded-2xl py-3.5 font-bold btn-press flex items-center justify-center gap-2"
                >
                  <X size={16} /> Belum Bayar
                </button>
              </div>
            ) : (
              <button
                onClick={handleCloseIuranPopup}
                className="w-full bg-gradient-to-br from-kas-yellow to-yellow-600 text-black rounded-2xl py-3.5 font-bold btn-press"
              >
                Oke, Saya Mengerti
              </button>
            )}
          </div>
        </div>
      )}

      {/* ======== POPUP 2: PENDING STAFF (khusus admin, setelah popup 1 ditutup) ======== */}
      {showPendingPopup && !showIuranPopup && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center px-6 animate-fade-in">
          <div className="bg-kas-card2 rounded-[28px] p-7 w-full border border-border animate-pop-in relative overflow-hidden max-h-[85vh] flex flex-col">
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-[28px] bg-gradient-to-r from-kas-yellow to-yellow-400" />

            <div className="w-14 h-14 bg-kas-yellow/15 rounded-2xl flex items-center justify-center mx-auto mb-4 shrink-0">
              <Clock size={28} className="text-kas-yellow" />
            </div>

            <h3 className="text-[18px] font-bold text-center mb-1.5 shrink-0">⚡ Perlu Konfirmasi Admin</h3>
            <p className="text-sm text-muted-foreground text-center mb-5 shrink-0">
              <span className="text-foreground font-bold">{pendingStaff.length} staff</span> sudah konfirmasi iuran bulan {bulanIni} dan menunggu verifikasi kamu.
            </p>

            <div className="overflow-y-auto no-scrollbar space-y-2 mb-5 flex-1">
              {pendingStaff.map((s, i) => (
                <div key={s.id} className="flex items-center gap-3 bg-kas-yellow/10 border border-kas-yellow/20 rounded-xl px-3.5 py-2.5 animate-fade-in-up" style={{ animationDelay: `${i * 0.06}s` }}>
                  <div className="w-9 h-9 bg-gradient-to-br from-kas-yellow to-yellow-600 rounded-[10px] flex items-center justify-center text-sm font-bold text-white shrink-0">
                    {s.avatar_initials || s.nama.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate text-kas-yellow">{s.nama}</p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-kas-yellow animate-pulse-dot shrink-0" />
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowPendingPopup(false)}
              className="w-full bg-gradient-to-br from-kas-yellow to-yellow-600 text-black rounded-2xl py-3.5 font-bold btn-press shrink-0"
            >
              Segera Konfirmasi di Iuran
            </button>
            <button
              onClick={() => setShowPendingPopup(false)}
              className="w-full mt-2 text-muted-foreground text-sm font-semibold py-2 btn-press"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, value, label, color, delay }: { icon: React.ReactNode; value: string; label: string; color: string; delay: number }) {
  const topColors: Record<string, string> = { green: 'bg-kas-green', red: 'bg-kas-red', yellow: 'bg-kas-yellow', orange: 'bg-primary' };
  const glowColors: Record<string, string> = {
    green: 'shadow-[0_4px_16px_hsl(142_71%_45%/0.12)]',
    red: 'shadow-[0_4px_16px_hsl(0_84%_60%/0.12)]',
    yellow: 'shadow-[0_4px_16px_hsl(48_96%_53%/0.12)]',
    orange: 'shadow-[0_4px_16px_hsl(var(--orange)/0.15)]',
  };
  return (
    <div
      className={`bg-card rounded-[18px] p-4 border border-border relative overflow-hidden card-hover animate-fade-in-up ${glowColors[color]}`}
      style={{ animationDelay: `${delay * 0.07 + 0.15}s` }}
    >
      <div className={`absolute top-0 left-0 right-0 h-[3px] rounded-t-[18px] ${topColors[color]}`} />
      <div className="mb-2.5">{icon}</div>
      <p className="text-lg font-bold tracking-tight">{value}</p>
      <p className="text-[11px] text-muted-foreground font-semibold mt-0.5 tracking-wide">{label}</p>
    </div>
  );
}
