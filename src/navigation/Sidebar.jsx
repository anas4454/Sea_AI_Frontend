import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, BarChart2, Award, Cpu, LogOut, X } from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Task queue', path: '/tasks', icon: CheckSquare },
    { label: 'My analytics', path: '/analytics', icon: BarChart2 },
    { label: 'Skill development', path: '/skills', icon: Award },
  ];

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
        />
      )}
      <aside
        id="developer-sidebar"
        aria-label="Developer navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-72 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#0c162f] text-slate-300 transition-transform duration-200 lg:z-40 lg:h-screen lg:w-64 lg:translate-x-0 lg:transition-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-lg shadow-blue-500/20">
                <Cpu className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">SEA.AI</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-6 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Your Workspace
          </div>

          <nav className="space-y-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-600/20 font-semibold text-blue-400'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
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

        <div className="m-3 space-y-3 rounded-xl border border-slate-800/80 bg-slate-900/60 p-4">
          <div>
            <div className="text-sm font-semibold text-white">Maya Chen</div>
            <div className="text-xs text-slate-400">Developer</div>
          </div>
          <button
            onClick={() => {
              onClose();
              navigate('/login');
            }}
            className="flex w-full items-center gap-2 text-xs font-medium text-rose-400 transition-colors hover:text-rose-300"
          >
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}