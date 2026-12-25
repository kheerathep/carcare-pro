import { NavLink } from 'react-router-dom';
import { BarChart3, CalendarDays, CarFront, LayoutDashboard, Wrench } from 'lucide-react';

const navItems = [
  { to: '/dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
  { to: '/my-cars', label: 'รถของฉัน', icon: CarFront },
  { to: '/repairs', label: 'ซ่อม', icon: Wrench },
  { to: '/appointments', label: 'นัดหมาย', icon: CalendarDays },
  { to: '/analytics', label: 'สถิติ', icon: BarChart3 },
];

export default function MobileBottomNav() {
  return (
    <nav
      aria-label="เมนูหลักมือถือ"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 px-2 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 my-1.5 text-[11px] font-semibold transition-all ${
                isActive
                  ? 'text-primary-600 dark:text-primary-400 bg-primary-50/80 dark:bg-primary-500/10'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`
            }
          >
            <Icon size={20} strokeWidth={2} />
            <span className="truncate max-w-full px-1">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
