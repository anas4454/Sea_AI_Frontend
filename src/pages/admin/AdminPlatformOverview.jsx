import { Download } from 'lucide-react';

export default function AdminPlatformOverview() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Platform overview</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Welcome, Emma. A clear view of platform adoption, workload, and health.
          </p>
        </div>
        <button className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 self-start sm:self-auto">
          <Download size={14} />
          <span>Export platform report</span>
        </button>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
        <span>Oct 1–15, 2026 · Organization-wide</span>
        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 font-semibold rounded-full border border-emerald-200">
          ● All systems operational
        </span>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="text-xs font-semibold uppercase text-slate-400">Registered users</div>
          <div className="text-3xl font-extrabold text-slate-900">24</div>
          <div className="text-[11px] text-emerald-600 font-bold">+3</div>
          <div className="text-[11px] text-slate-400 mt-1">18 developers · 4 leads · 2 admins</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="text-xs font-semibold uppercase text-slate-400">Published tasks</div>
          <div className="text-3xl font-extrabold text-slate-900">32</div>
          <div className="text-[11px] text-slate-400 mt-1">12 Beginner · 14 Intermediate · 6 Expert</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="text-xs font-semibold uppercase text-slate-400">Completed sessions</div>
          <div className="text-3xl font-extrabold text-slate-900">384</div>
          <div className="text-[11px] text-emerald-600 font-bold">↑ 18%</div>
          <div className="text-[11px] text-slate-400 mt-1">Across 4 teams this period</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="text-xs font-semibold uppercase text-slate-400">Platform efficiency</div>
          <div className="text-3xl font-extrabold text-slate-900">81</div>
          <div className="text-[11px] text-emerald-600 font-bold">↑ 3 pts</div>
          <div className="text-[11px] text-slate-400 mt-1">Average of developer mean scores</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Session activity</h3>
          <p className="text-xs text-slate-500">Completed sessions · Daily volume</p>
          <div className="h-48 w-full flex items-end justify-between gap-3 pt-6 border-b border-slate-100 pb-2">
            {[25, 35, 30, 40, 32, 45].map((val) => (
              <div key={val} className="flex-1 bg-blue-600 rounded-t-lg transition-all" style={{ height: `${val * 3}px` }} />
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Platform efficiency trend</h3>
          <p className="text-xs text-slate-500">Organization-wide · 0–100 score</p>
          <div className="h-48 w-full pt-4">
            <svg className="w-full h-full" viewBox="0 0 300 100">
              <path d="M 0 30 L 50 25 L 100 35 L 150 20 L 200 30 L 250 15 L 300 20" fill="none" stroke="#2563eb" strokeWidth="3" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}