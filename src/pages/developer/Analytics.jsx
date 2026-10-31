import { Download } from 'lucide-react';

export default function Analytics() {
  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">My analytics</h1>
          <p className="mt-1 text-xs text-slate-500">
            See the patterns behind your performance, not just the latest score.
          </p>
        </div>
        <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md sm:w-auto">
          <Download size={14} />
          <span>Export PDF</span>
        </button>
      </div>

      {/* Analytics Score Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {[
          { label: 'Average efficiency', score: '86', change: '+4 pts' },
          { label: 'Productivity score', score: '92', change: '+5 pts' },
          { label: 'Code quality score', score: '88', change: '+3 pts' },
          { label: 'AI dependency', score: '4.0', change: '-1.2' },
        ].map((card) => (
          <div key={card.label} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase">{card.label}</span>
            <div className="text-3xl font-bold text-slate-900">{card.score}</div>
            <span className="text-xs font-semibold text-emerald-600">{card.change}</span>
          </div>
        ))}
      </div>

      {/* Main Graphs Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
          <h3 className="text-base font-bold text-slate-900">Efficiency over time</h3>
          <div className="h-56 w-full pt-4">
            <svg className="w-full h-full" viewBox="0 0 300 100">
              <path d="M 0 50 L 50 40 L 100 45 L 150 30 L 200 35 L 250 20 L 300 25" fill="none" stroke="#2563eb" strokeWidth="3" />
            </svg>
          </div>
        </div>

        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
          <h3 className="text-base font-bold text-slate-900">Quality vs syntax errors</h3>
          <div className="h-56 w-full pt-4">
            <svg className="w-full h-full" viewBox="0 0 300 100">
              <path d="M 0 30 L 100 25 L 200 20 L 300 15" fill="none" stroke="#2563eb" strokeWidth="3" />
              <path d="M 0 60 L 100 70 L 200 80 L 300 85" fill="none" stroke="#06b6d4" strokeWidth="3" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}