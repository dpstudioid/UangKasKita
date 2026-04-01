import { useAuth } from '@/contexts/AuthContext';
import { LogOut, Shield, Bell, Moon, HelpCircle, UserPlus, X, Eye, EyeOff, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatRupiah } from '@/lib/format';
import { toast } from '@/hooks/use-toast';

export default function ProfilePage() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const [stats, setStats] = useState({ iuranLunas: 0, iuranTotal: 0, pinjamanSisa: 0 });
  const [showAddUser, setShowAddUser] = useState(false);
  const [allMembers, setAllMembers] = useState<any[]>([]);
  const [showMembers, setShowMembers] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchStats();
    if (isAdmin) fetchMembers();
  }, [user, isAdmin]);

  async function fetchStats() {
    const now = new Date();
    const { data: iurans } = await supabase.from('iuran').select('status').eq('user_id', user!.id).eq('tahun', now.getFullYear());
    const lunas = iurans?.filter(i => i.status === 'lunas').length || 0;
    const total = iurans?.length || 0;
    const { data: pinjamans } = await supabase.from('pinjaman').select('sisa').eq('user_id', user!.id).eq('status', 'aktif');
    const sisa = pinjamans?.reduce((s, p) => s + p.sisa, 0) || 0;
    setStats({ iuranLunas: lunas, iuranTotal: total, pinjamanSisa: sisa });
  }

  async function fetchMembers() {
    const { data: profs } = await supabase.from('profiles').select('*');
    const { data: roles } = await supabase.from('user_roles').select('user_id, role');
    if (profs && roles) {
      const roleMap: Record<string, string> = {};
      roles.forEach(r => { roleMap[r.user_id] = r.role; });
      setAllMembers(profs.map(p => ({ ...p, role: roleMap[p.user_id] || 'anggota' })));
    }
  }

  return (
    <div className="pb-4 animate-page">
      <div className="px-5 pt-5 flex items-center justify-between animate-fade-in-up">
        <h1 className="text-[22px] font-bold tracking-tight">Profil</h1>
        {isAdmin && (
          <button
            onClick={() => setShowAddUser(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-primary/15 border border-primary/30 rounded-xl text-primary text-xs font-bold btn-press"
          >
            <UserPlus size={14} /> Tambah Anggota
          </button>
        )}
      </div>

      {/* Profile Card */}
      <div className="mx-5 my-4 bg-card rounded-[20px] p-5 border border-border flex items-center gap-4 animate-fade-in-up stagger-1">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-xl font-bold text-white shrink-0 shadow-[0_4px_16px_hsl(var(--orange)/0.25)]">
          {profile?.avatar_initials || '??'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-lg font-bold truncate">{profile?.nama || 'User'}</p>
          {profile?.username && <p className="text-xs text-muted-foreground">@{profile.username}</p>}
          {profile?.kode_operator && <p className="text-xs text-muted-foreground">Kode: <span className="font-bold text-primary">{profile.kode_operator}</span></p>}
          <div className="flex items-center gap-1.5 mt-1">
            <Shield size={12} className="text-primary" />
            <span className="text-xs font-semibold text-primary">{isAdmin ? 'Admin' : 'Anggota'}</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-2.5 mx-5 mb-4 animate-fade-in-up stagger-2">
        <div className="flex-1 bg-card rounded-2xl p-4 border border-border text-center">
          <p className="text-lg font-bold text-kas-green">{stats.iuranLunas}/{stats.iuranTotal}</p>
          <p className="text-[11px] text-muted-foreground font-semibold mt-1">Iuran Lunas</p>
        </div>
        <div className="flex-1 bg-card rounded-2xl p-4 border border-border text-center">
          <p className="text-lg font-bold text-kas-red">{formatRupiah(stats.pinjamanSisa)}</p>
          <p className="text-[11px] text-muted-foreground font-semibold mt-1">Sisa Pinjaman</p>
        </div>
      </div>

      {/* Admin: Daftar Anggota */}
      {isAdmin && (
        <div className="mx-5 mb-4 animate-fade-in-up stagger-3">
          <button
            onClick={() => setShowMembers(!showMembers)}
            className="w-full flex items-center justify-between bg-card rounded-[20px] p-4 border border-border"
          >
            <div className="flex items-center gap-3">
              <Users size={18} className="text-primary" />
              <span className="text-sm font-bold">Daftar Anggota</span>
            </div>
            <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full font-bold">{allMembers.length}</span>
          </button>
          {showMembers && (
            <div className="mt-2 space-y-2 animate-fade-in-up">
              {allMembers.map((m, i) => (
                <div key={m.id} className="flex items-center gap-3 bg-card rounded-[14px] p-3 border border-border animate-fade-in-up" style={{ animationDelay: `${i * 0.04}s` }}>
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-sm font-bold text-white shrink-0">
                    {m.avatar_initials || m.nama?.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{m.nama}</p>
                    <p className="text-[11px] text-muted-foreground">{m.username ? `@${m.username}` : ''}{m.kode_operator ? ` · ${m.kode_operator}` : ''}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${m.role === 'admin' ? 'bg-primary/15 text-primary' : 'bg-kas-green/15 text-kas-green'}`}>
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Settings */}
      <div className="mx-5 mb-4 animate-fade-in-up stagger-4">
        <p className="text-xs font-bold text-muted-foreground tracking-wider uppercase mb-3">Pengaturan</p>
        <div className="bg-card rounded-[20px] border border-border overflow-hidden">
          <SettingRow icon={<Bell size={18} />} label="Notifikasi" toggle />
          <SettingRow icon={<Moon size={18} />} label="Mode Gelap" toggle defaultOn />
          <SettingRow icon={<HelpCircle size={18} />} label="Bantuan" />
        </div>
      </div>

      {/* Logout */}
      <button
        onClick={signOut}
        className="mx-5 w-[calc(100%-40px)] py-4 bg-kas-red/10 border-[1.5px] border-kas-red/30 rounded-[14px] text-kas-red text-sm font-bold flex items-center justify-center gap-2 btn-press transition-colors animate-fade-in-up stagger-5"
      >
        <LogOut size={16} /> Keluar
      </button>

      {/* Modal Tambah Anggota (Admin Only) */}
      {showAddUser && (
        <AddUserModal onClose={() => { setShowAddUser(false); fetchMembers(); }} />
      )}
    </div>
  );
}

function AddUserModal({ onClose }: { onClose: () => void }) {
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [kodeOperator, setKodeOperator] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'anggota' | 'admin'>('anggota');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-generate avatar initials
  const avatarInitials = nama.trim().split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!nama.trim()) { setError('Nama lengkap wajib diisi'); return; }
    if (!username.trim()) { setError('Username wajib diisi'); return; }
    if (!kodeOperator.trim()) { setError('Kode operator wajib diisi'); return; }
    if (password.length < 6) { setError('Password minimal 6 karakter'); return; }

    setLoading(true);
    try {
      // Use edge function create-user (runs with service role)
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

     const res = await fetch(`https://bmlcfclxlsqkmoxiihel.supabase.co/functions/v1/create-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtbGNmY2x4bHNxa21veGlpaGVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5Nzg3OTYsImV4cCI6MjA5MDU1NDc5Nn0.U1NDkaGeIFJFgSISGoTs-tZ5sSLYGpyW27Eyp-VRPEA',
        },
        body: JSON.stringify({
          nama: nama.trim(),
          username: username.trim().toLowerCase(),
          kode_operator: kodeOperator.trim().toUpperCase(),
          password,
          role,
          avatar_initials: avatarInitials,
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Gagal membuat akun');

      toast({ title: `✅ Anggota "${nama}" berhasil ditambahkan` });
      onClose();
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  }

  const inputClass = "w-full bg-kas-bg3 border-[1.5px] border-border rounded-[14px] px-[18px] py-3.5 text-foreground text-[14px] font-medium outline-none transition-all focus:border-primary placeholder:text-kas-text3";

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-end animate-fade-in" onClick={onClose}>
      <div className="bg-kas-card2 rounded-t-[28px] p-7 pb-10 w-full border-t border-border animate-slide-up max-h-[90vh] overflow-y-auto no-scrollbar" onClick={e => e.stopPropagation()}>
        <div className="w-10 h-1 bg-border rounded mx-auto mb-5" />
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold">👤 Tambah Anggota Baru</h3>
          <button onClick={onClose} className="w-8 h-8 bg-border/50 rounded-full flex items-center justify-center btn-press">
            <X size={14} className="text-muted-foreground" />
          </button>
        </div>

        {/* Preview avatar */}
        <div className="flex justify-center mb-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-2xl font-bold text-white shadow-[0_4px_16px_hsl(var(--orange)/0.25)]">
            {avatarInitials || '??'}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase mb-1.5 block">Nama Lengkap</label>
            <input type="text" value={nama} onChange={e => setNama(e.target.value)} placeholder="Budi Santoso" className={inputClass} required />
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase mb-1.5 block">Username</label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} placeholder="budi_santoso" autoCapitalize="none" className={inputClass} required />
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase mb-1.5 block">Kode Operator</label>
            <input type="text" value={kodeOperator} onChange={e => setKodeOperator(e.target.value.toUpperCase().replace(/\s/g, ''))} placeholder="OPR001" className={inputClass} required />
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase mb-1.5 block">Password</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 6 karakter" className={inputClass + ' pr-12'} required />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Role selector */}
          <div>
            <label className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase mb-1.5 block">Role</label>
            <div className="flex gap-2">
              {(['anggota', 'admin'] as const).map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`flex-1 py-3 rounded-[14px] border text-sm font-bold transition-all btn-press ${role === r ? 'bg-primary/20 border-primary text-primary' : 'bg-kas-bg3 border-border text-muted-foreground'}`}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-2.5 animate-pop-in">
              <p className="text-sm text-destructive font-medium text-center">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 bg-gradient-to-br from-primary to-orange-400 text-white rounded-2xl py-4 text-[15px] font-bold shadow-[0_6px_20px_hsl(var(--orange)/0.3)] btn-press disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Membuat Akun...</>
            ) : (
              <><UserPlus size={16} />Tambah Anggota</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function SettingRow({ icon, label, toggle, defaultOn }: { icon: React.ReactNode; label: string; toggle?: boolean; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn ?? false);
  return (
    <div className="flex items-center px-4 py-3.5 border-b border-border last:border-b-0">
      <span className="text-muted-foreground mr-3">{icon}</span>
      <span className="flex-1 text-sm font-semibold">{label}</span>
      {toggle && (
        <button
          onClick={() => setOn(!on)}
          className={`w-11 h-[26px] rounded-[13px] relative transition-colors border btn-press ${on ? 'bg-primary border-primary' : 'bg-kas-bg3 border-border'}`}
        >
          <span className={`absolute top-[3px] left-[3px] w-[18px] h-[18px] bg-white rounded-full shadow-sm transition-transform ${on ? 'translate-x-[18px]' : ''}`} />
        </button>
      )}
    </div>
  );
}
