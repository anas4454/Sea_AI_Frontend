import { useLocation } from 'react-router-dom';
import { Menu, Cpu } from 'lucide-react';

export default function TLHeader({ setIsMobileOpen }) {
  const location = useLocation();

  const getBreadcrumb = () => {
    if (location.pathname.includes('/dev-profile')) return 'Team / Team overview / Developer profile';
    if (location.pathname.includes('/analytics')) return 'Team / Team analytics';
    return 'Team / Team overview';
  };

  return (
    <header className="h-16 bg-[#0c162f] border-b border-slate-800/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Menu Icon */}
        <button
          onClick={() => setIsMobileOpen(true)}
          className="lg:hidden p-2 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800"
        >
          <Menu size={20} />
        </button>

        {/* Mobile Brand Title */}
        <div className="flex lg:hidden items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-lg flex items-center justify-center">
            <Cpu className="text-white w-4 h-4" />
          </div>
          <span className="text-base font-extrabold text-white">SEA.AI</span>
        </div>

        <div className="hidden sm:block text-xs font-semibold text-slate-400">
          {getBreadcrumb()}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold rounded-full">
          Team Lead / Supervisor
        </span>
      </div>
    </header>
  );
}