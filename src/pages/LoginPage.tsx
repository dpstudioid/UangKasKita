import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Wallet, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Restore remembered identifier
  useEffect(() => {
    const saved = localStorage.getItem('kas_remember_id');
    if (saved) {
      setIdentifier(saved);
      setRemember(true);
    }
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!identifier.trim()) { setError('Masukkan username atau kode operator'); return; }
    setLoading(true);

    if (remember) {
      localStorage.setItem('kas_remember_id', identifier.trim());
    } else {
      localStorage.removeItem('kas_remember_id');
    }

    const { error } = await signIn(identifier.trim(), password, remember);
    if (error) setError(error.message === 'Invalid login credentials' ? 'Password salah' : error.message);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-kas-bg2 flex flex-col justify-center px-7 py-10 animate-fade-in">
      {/* Logo */}
      <div className="text-center mb-12 animate-fade-in-up">
        <div className="w-[72px] h-[72px] bg-gradient-to-br from-primary to-orange-400 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-[0_8px_32px_hsl(var(--orange)/0.3)]">
          <Wallet className="text-white" size={32} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Uang Kas Kita</h1>
        <p className="text-sm text-muted-foreground mt-1">Manajemen Kas Internal Kantor</p>
      </div>

      <form onSubmit={handleLogin} className="flex flex-col gap-3.5 animate-fade-in-up stagger-1">
        {/* Identifier */}
        <div>
          <label className="text-xs font-bold text-muted-foreground tracking-wider uppercase mb-1.5 block">
            Username / Kode Operator
          </label>
          <input
            type="text"
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            placeholder="username atau kode operator"
            autoCapitalize="none"
            autoCorrect="off"
            className="w-full bg-card border-[1.5px] border-border rounded-[14px] px-[18px] py-3.5 text-foreground text-[15px] font-medium outline-none transition-all focus:border-primary placeholder:text-kas-text3"
            required
          />
        </div>

        {/* Password */}
        <div>
          <label className="text-xs font-bold text-muted-foreground tracking-wider uppercase mb-1.5 block">
            Password
          </label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-card border-[1.5px] border-border rounded-[14px] px-[18px] py-3.5 pr-12 text-foreground text-[15px] font-medium outline-none transition-all focus:border-primary placeholder:text-kas-text3"
              required
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Remember Me */}
        <label className="flex items-center gap-3 cursor-pointer select-none group">
          <div
            onClick={() => setRemember(!remember)}
            className={`w-5 h-5 rounded-[6px] border-2 flex items-center justify-center transition-all duration-200 ${
              remember
                ? 'bg-primary border-primary shadow-[0_0_0_3px_hsl(var(--orange)/0.2)]'
                : 'border-border bg-card'
            }`}
          >
            {remember && (
              <svg width="11" height="8" viewBox="0 0 11 8" fill="none" className="animate-pop-in">
                <path d="M1 3.5L4 6.5L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </div>
          <span className="text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
            Ingatkan saya
          </span>
        </label>

        {/* Error */}
        {error && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-2.5 animate-pop-in">
            <p className="text-sm text-destructive font-medium text-center">{error}</p>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="mt-2 bg-gradient-to-br from-primary to-orange-400 text-white rounded-2xl py-4 text-[15px] font-bold shadow-[0_8px_24px_hsl(var(--orange)/0.25)] btn-press disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Memuat...
            </>
          ) : 'Masuk'}
        </button>
      </form>

      <p className="text-[12px] text-muted-foreground text-center mt-8 animate-fade-in stagger-3">
        Belum punya akun? Hubungi Admin untuk pendaftaran.
      </p>
    </div>
  );
}
