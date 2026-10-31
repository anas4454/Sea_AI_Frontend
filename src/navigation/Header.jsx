import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';

export default function Header({ onMenuClick }) {
  const location = useLocation();

  // Dynamic breadcrumb text generator
  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path.includes('/results')) return 'Workspace / Task queue / TASK-104 / Results';
    if (path.includes('/workspace')) return 'Workspace / Task queue / TASK-104 / Coding workspace';
    if (path.includes('/tasks/')) return 'Workspace / Task queue / TASK-104';
    if (path.includes('/tasks')) return 'Workspace / Task queue';
    if (path.includes('/analytics')) return 'Workspace / My analytics';
    if (path.includes('/skills')) return 'Workspace / Skill development';
    return 'Workspace / Dashboard';
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0c162f] px-3 sm:h-16 sm:px-5 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          aria-controls="developer-sidebar"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 text-slate-200 transition-colors hover:bg-slate-800 lg:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="truncate text-xs font-medium text-slate-400 sm:text-sm">
          {getBreadcrumbs()}
        </div>
      </div>
      <div className="hidden shrink-0 items-center gap-4 sm:flex">
        <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
          Developer
        </span>
      </div>
    </header>
  );
}