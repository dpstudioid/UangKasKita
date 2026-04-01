import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatRupiah, formatShort } from '@/lib/format';
import { toast } from '@/hooks/use-toast';
import { HandCoins, Users, TrendingUp, CheckCircle, Plus } from 'lucide-react';

export default function PinjamanPage() {
  const { isAdmin } = useAuth();
  const [pinjamans, setPinjamans] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [allProfiles, setAllProfiles] = useState<any[]>([]);
  const [form, setForm] = useState({ user_id: '', jumlah: '' });

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    const { data: ps } = await supabase.from('pinjaman').select('*').order('created_at', { ascending: false });
    if (ps) setPinjamans(ps);
    const { data: profs } = await supabase.from('profiles').select('*');
    if (profs) {
      const map: Record<string, any> = {};
      profs.forEach(p => { map[p.user_id] = p; });
      setProfiles(map);
      setAllProfiles(profs);
    }
  }

  const totalPinjaman = pinjamans.reduce((s, p) => s + p.jumlah, 0);
  const totalSisa = pinjamans.filter(p => p.status === 'aktif').reduce((s, p) => s + p.sisa, 0);
  const aktifCount = pinjamans.filter(p => p.status === 'aktif').length;
  const lunasCount = pinjamans.filter(p => p.status === 'lunas').length;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const jumlah = parseInt(form.jumlah);
    const { error } = await supabase.from('pinjaman').insert({
      user_id: form.user_id,
      jumlah,
      sisa: jumlah,
    });
    if (!error) {
      // Also add as keluar transaction
      await supabase.from('transactions').insert({
        tipe: 'keluar',
        jumlah,
        kategori: 'Pinjaman Staff',
        deskripsi: `Pinjaman – ${profiles[form.user_id]?.nama || 'Staff'}`,
      });
      toast({ title: '✅ Pinjaman berhasil ditambahkan' });
      setShowAdd(false);
      setForm({ user_id: '', jumlah: '' });
      fetchData();
    } else {
      toast({ title: '❌ Gagal menambah pinjaman', variant: 'destructive' });
    }
  }

  async function addCicilan(pinjamanId: string, sisa: number) {
    const jumlahStr = prompt('Jumlah cicilan (Rp):');
    if (!jumlahStr) return;
    const jumlah = parseInt(jumlahStr);
    if (isNaN(jumlah) || jumlah <= 0) return;

    await supabase.from('cicilan').insert({ pinjaman_id: pinjamanId, jumlah });
    const newSisa = Math.max(0, sisa - jumlah);
    await supabase.from('pinjaman').update({
      sisa: newSisa,
      status: newSisa <= 0 ? 'lunas' : 'aktif',
    }).eq('id', pinjamanId);

    // Add as masuk transaction
    const pinjaman = pinjamans.find(p => p.id === pinjamanId);
    await supabase.from('transactions').insert({
      tipe: 'masuk',
      jumlah,
      kategori: 'Pengembalian Pinjaman',
      deskripsi: `Cicilan – ${profiles[pinjaman?.user_id]?.nama || 'Staff'}`,
    });

    toast({ title: '✅ Cicilan berhasil dicatat' });
    fetchData();
  }

  return (
    <div className="pb-4 animate-page">
      <div className="px-5 pt-5 flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Pinjaman</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">Kelola Pinjaman Staff</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowAdd(true)} className="w-[38px] h-[38px] bg-card rounded-xl flex items-center justify-center border border-border text-muted-foreground">
            <Plus size={18} />
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-2.5 mx-5 my-4">
        <SumCard icon={<HandCoins size={18} className="text-kas-blue" />} value={formatShort(totalPinjaman)} label="Total Pinjaman" />
        <SumCard icon={<TrendingUp size={18} className="text-kas-red" />} value={formatShort(totalSisa)} label="Sisa Pinjaman" />
        <SumCard icon={<Users size={18} className="text-primary" />} value={String(aktifCount)} label="Aktif" />
        <SumCard icon={<CheckCircle size={18} className="text-kas-green" />} value={String(lunasCount)} label="Lunas" />
      </div>

      {/* List */}
      <div className="mx-5">
        <p className="text-[11px] text-kas-text3 font-bold tracking-wider uppercase mb-2">Daftar Pinjaman</p>
        {pinjamans.map(p => {
          const prof = profiles[p.user_id];
          const progress = p.jumlah > 0 ? ((p.jumlah - p.sisa) / p.jumlah) * 100 : 0;
          return (
            <div key={p.id} className="bg-card rounded-[18px] p-4 mb-2.5 border border-border">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-[15px] font-bold">{prof?.nama || 'Unknown'}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{new Date(p.tanggal_mulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${p.status === 'aktif' ? 'bg-kas-blue/15 text-kas-blue' : 'bg-kas-green/15 text-kas-green'}`}>
                  {p.status}
                </span>
              </div>
              <div className="flex justify-between mb-2.5">
                <div>
                  <p className="text-[15px] font-bold text-kas-red">{formatShort(p.sisa)}</p>
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">Sisa</p>
                </div>
                <div className="text-right">
                  <p className="text-[15px] font-bold text-kas-green">{formatShort(p.jumlah - p.sisa)}</p>
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">Terbayar</p>
                </div>
              </div>
              <div className="h-2 bg-kas-bg3 rounded overflow-hidden mb-2">
                <div className="h-full bg-gradient-to-r from-kas-blue to-blue-400 rounded transition-all duration-700" style={{ width: `${progress}%` }} />
              </div>
              {isAdmin && p.status === 'aktif' && (
                <button onClick={() => addCicilan(p.id, p.sisa)} className="w-full mt-2 py-2.5 bg-kas-blue/15 border border-kas-blue/30 rounded-[14px] text-kas-blue text-sm font-bold">
                  + Catat Cicilan
                </button>
              )}
            </div>
          );
        })}
        {pinjamans.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Belum ada pinjaman</p>}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end" onClick={() => setShowAdd(false)}>
          <div className="bg-kas-card2 rounded-t-[28px] p-7 pb-10 w-full border-t border-border" onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 bg-border rounded mx-auto mb-5" />
            <h3 className="text-lg font-bold text-center mb-6">Tambah Pinjaman Baru</h3>
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              <select value={form.user_id} onChange={e => setForm(f => ({ ...f, user_id: e.target.value }))} className="w-full bg-card border-[1.5px] border-border rounded-[14px] px-4 py-3.5 text-foreground outline-none focus:border-primary" required>
                <option value="">Pilih Staff...</option>
                {allProfiles.map(p => <option key={p.user_id} value={p.user_id}>{p.nama}</option>)}
              </select>
              <input type="number" placeholder="Jumlah Pinjaman (Rp)" value={form.jumlah} onChange={e => setForm(f => ({ ...f, jumlah: e.target.value }))} className="w-full bg-card border-[1.5px] border-border rounded-[14px] px-4 py-3.5 text-foreground outline-none focus:border-primary placeholder:text-kas-text3" required />
              <button type="submit" className="mt-2 bg-gradient-to-br from-primary to-orange-400 text-white rounded-2xl py-4 text-[15px] font-bold shadow-[0_8px_24px_hsl(var(--orange)/0.25)] active:scale-[0.97] transition-transform">
                Tambah Pinjaman
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SumCard({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="bg-card rounded-[18px] p-4 border border-border">
      <div className="mb-2">{icon}</div>
      <p className="text-lg font-bold tracking-tight">{value}</p>
      <p className="text-[11px] text-muted-foreground font-semibold mt-1">{label}</p>
    </div>
  );
}
