import { Home, Wallet, Users, HandCoins, UserCircle } from 'lucide-react';

interface BottomNavProps {
  active: string;
  onNavigate: (page: string) => void;
}

const navItems = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'kas', label: 'Kas', icon: Wallet },
  { id: 'iuran', label: 'Iuran', icon: Users },
  { id: 'pinjaman', label: 'Pinjaman', icon: HandCoins },
  { id: 'profile', label: 'Profil', icon: UserCircle },
];

export default function BottomNav({ active, onNavigate }: BottomNavProps) {
  return (
    <nav className="h-[72px] bg-card border-t border-border flex items-center justify-around shrink-0 relative z-10">
      {navItems.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onNavigate(id)}
          className="flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all relative btn-press"
        >
          <span className={`transition-all duration-200 ${active === id ? '-translate-y-1 scale-110' : 'scale-100'}`}>
            <Icon
              size={22}
              className={`transition-colors duration-200 ${active === id ? 'text-primary' : 'text-kas-text3'}`}
              strokeWidth={active === id ? 2.5 : 2}
            />
          </span>
          <span className={`text-[10px] font-semibold tracking-wide transition-colors duration-200 ${active === id ? 'text-primary' : 'text-kas-text3'}`}>
            {label}
          </span>
          {active === id && (
            <span className="absolute bottom-1 w-5 h-[3px] bg-primary rounded-t animate-bounce-in" />
          )}
        </button>
      ))}
    </nav>
  );
}
