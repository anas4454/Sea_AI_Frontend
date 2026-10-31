import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, BarChart3, Cpu, LogOut, X } from 'lucide-react';

export default function AdminSidebar({ isMobileOpen, setIsMobileOpen }) {
  const navigate = useNavigate();

  const navItems = [
    { label: 'Platform overview', path: '/admin/overview', icon: LayoutDashboard },
    { label: 'Users & roles', path: '/admin/users', icon: Users },
    { label: 'Team analytics', path: '/admin/analytics', icon: BarChart3 },
  ];

  const content = (
    <div className="flex flex-col justify-between h-full p-4">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between mb-6 px-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Cpu className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold text-white tracking-tight">SEA.AI</span>
          </div>
          {setIsMobileOpen && (
            <button
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-1"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <div className="px-3 pb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Administration
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-blue-600/20 text-blue-400 font-bold border border-blue-500/30'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Footer */}
      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 space-y-3">
        <div>
          <div className="text-xs font-bold text-white">Emma Wilson</div>
          <div className="text-[11px] text-slate-400">Administrator</div>
        </div>
        <button
          onClick={() => navigate('/login')}
          className="flex items-center gap-2 text-xs text-rose-400 hover:text-rose-300 font-semibold w-full pt-1"
        >
          <LogOut size={14} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Laptop / Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#0c162f] text-slate-300 flex-col h-screen sticky top-0 border-r border-slate-800/80 shrink-0">
        {content}
      </aside>

      {/* Mobile / Tablet Collapsible Drawer */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsMobileOpen(false)} />
          <aside className="relative w-72 bg-[#0c162f] text-slate-300 h-full shadow-2xl z-10">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}