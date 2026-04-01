import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatShort, formatDate } from '@/lib/format';
import { TrendingUp, TrendingDown, Wallet, Plus, ArrowUpRight, ArrowDownRight, ShoppingBag, RotateCcw, HandCoins } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

type FilterType = 'Semua' | 'Masuk' | 'Keluar' | 'Iuran' | 'Pinjaman';

export default function KasPage() {
  const { isAdmin } = useAuth();
  const [txs, setTxs] = useState<any[]>([]);
  const [filter, setFilter] = useState<FilterType>('Semua');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ tipe: 'masuk', jumlah: '', kategori: '', deskripsi: '' });

  useEffect(() => { fetchTxs(); }, []);

  async function fetchTxs() {
    const { data } = await supabase.from('transactions').select('*').order('tanggal', { ascending: false });
    if (data) setTxs(data);
  }

  const filtered = txs.filter(tx => {
    if (filter === 'Semua') return true;
    if (filter === 'Masuk') return tx.tipe === 'masuk';
    if (filter === 'Keluar') return tx.tipe === 'keluar';
    if (filter === 'Iuran') return tx.kategori === 'Iuran Bulanan';
    if (filter === 'Pinjaman') return tx.kategori === 'Pinjaman Staff' || tx.kategori === 'Pengembalian Pinjaman';
    return true;
  });

  const totalMasuk = txs.filter(t => t.tipe === 'masuk').reduce((s, t) => s + t.jumlah, 0);
  const totalKeluar = txs.filter(t => t.tipe === 'keluar').reduce((s, t) => s + t.jumlah, 0);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from('transactions').insert({
      tipe: form.tipe as 'masuk' | 'keluar',
      jumlah: parseInt(form.jumlah),
      kategori: form.kategori || 'Lainnya',
      deskripsi: form.deskripsi,
    });
    if (!error) {
      toast({ title: '✅ Transaksi berhasil ditambahkan' });
      setShowAdd(false);
      setForm({ tipe: 'masuk', jumlah: '', kategori: '', deskripsi: '' });
      fetchTxs();
    } else {
      toast({ title: '❌ Gagal menambah transaksi', variant: 'destructive' });
    }
  }

  const getIcon = (tx: any) => {
    if (tx.tipe === 'masuk') return <ArrowUpRight size={20} className="text-kas-green" />;
    return <ArrowDownRight size={20} className="text-kas-red" />;
  };

  return (
    <div className="pb-4 animate-page">
      <div className="px-5 pt-5 flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Kas</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">Semua Transaksi</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowAdd(true)} className="w-[38px] h-[38px] bg-card rounded-xl flex items-center justify-center border border-border text-muted-foreground">
            <Plus size={18} />
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-2 px-5 py-3 overflow-x-auto no-scrollbar">
        {(['Semua', 'Masuk', 'Keluar', 'Iuran', 'Pinjaman'] as FilterType[]).map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-[7px] rounded-full text-xs font-bold whitespace-nowrap border-[1.5px] transition-all ${filter === f ? 'bg-primary border-primary text-white' : 'bg-card border-border text-muted-foreground'}`}>
            {f}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="flex gap-2.5 mx-5 mb-4">
        <div className="flex-1 bg-card rounded-2xl p-3.5 border border-border text-center">
          <TrendingUp size={18} className="text-kas-green mx-auto mb-1.5" />
          <p className="text-[15px] font-bold text-kas-green">{formatShort(totalMasuk)}</p>
          <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">Total Masuk</p>
        </div>
        <div className="flex-1 bg-card rounded-2xl p-3.5 border border-border text-center">
          <TrendingDown size={18} className="text-kas-red mx-auto mb-1.5" />
          <p className="text-[15px] font-bold text-kas-red">{formatShort(totalKeluar)}</p>
          <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">Total Keluar</p>
        </div>
        <div className="flex-1 bg-card rounded-2xl p-3.5 border border-border text-center">
          <Wallet size={18} className="text-kas-blue mx-auto mb-1.5" />
          <p className="text-[15px] font-bold text-kas-blue">{formatShort(totalMasuk - totalKeluar)}</p>
          <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">Net</p>
        </div>
      </div>

      {/* List */}
      <div className="mx-5">
        {filtered.map(tx => (
          <div key={tx.id} className="flex items-center gap-3 p-3.5 bg-card rounded-2xl mb-2 border border-border active:scale-[0.98] transition-transform">
            <div className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${tx.tipe === 'masuk' ? 'bg-kas-green/15' : 'bg-kas-red/15'}`}>
              {getIcon(tx)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{tx.deskripsi || tx.kategori}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{tx.kategori}</p>
            </div>
            <div className="text-right">
              <p className={`text-sm font-bold ${tx.tipe === 'masuk' ? 'text-kas-green' : 'text-kas-red'}`}>
                {tx.tipe === 'masuk' ? '+' : '-'}{formatShort(tx.jumlah)}
              </p>
              <p className="text-[11px] text-kas-text3 mt-0.5">{formatDate(tx.tanggal)}</p>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Belum ada transaksi</p>}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end" onClick={() => setShowAdd(false)}>
          <div className="bg-kas-card2 rounded-t-[28px] p-7 pb-10 w-full border-t border-border" onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 bg-border rounded mx-auto mb-5" />
            <h3 className="text-lg font-bold text-center mb-6">Tambah Transaksi</h3>
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              <div className="flex gap-2">
                <button type="button" onClick={() => setForm(f => ({ ...f, tipe: 'masuk' }))} className={`flex-1 py-3 rounded-[14px] text-sm font-bold border-[1.5px] ${form.tipe === 'masuk' ? 'bg-kas-green/20 border-kas-green/40 text-kas-green' : 'bg-card border-border text-foreground'}`}>
                  Masuk
                </button>
                <button type="button" onClick={() => setForm(f => ({ ...f, tipe: 'keluar' }))} className={`flex-1 py-3 rounded-[14px] text-sm font-bold border-[1.5px] ${form.tipe === 'keluar' ? 'bg-kas-red/20 border-kas-red/40 text-kas-red' : 'bg-card border-border text-foreground'}`}>
                  Keluar
                </button>
              </div>
              <input type="number" placeholder="Jumlah (Rp)" value={form.jumlah} onChange={e => setForm(f => ({ ...f, jumlah: e.target.value }))} className="w-full bg-card border-[1.5px] border-border rounded-[14px] px-4 py-3.5 text-foreground outline-none focus:border-primary placeholder:text-kas-text3" required />
              <input placeholder="Kategori" value={form.kategori} onChange={e => setForm(f => ({ ...f, kategori: e.target.value }))} className="w-full bg-card border-[1.5px] border-border rounded-[14px] px-4 py-3.5 text-foreground outline-none focus:border-primary placeholder:text-kas-text3" />
              <input placeholder="Deskripsi" value={form.deskripsi} onChange={e => setForm(f => ({ ...f, deskripsi: e.target.value }))} className="w-full bg-card border-[1.5px] border-border rounded-[14px] px-4 py-3.5 text-foreground outline-none focus:border-primary placeholder:text-kas-text3" />
              <button type="submit" className="mt-2 bg-gradient-to-br from-primary to-orange-400 text-white rounded-2xl py-4 text-[15px] font-bold shadow-[0_8px_24px_hsl(var(--orange)/0.25)] active:scale-[0.97] transition-transform">
                Simpan
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
