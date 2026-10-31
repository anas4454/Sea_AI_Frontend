import { useNavigate } from 'react-router-dom';
import { TrendingUp, Target, Shield, Sparkles, ArrowRight, Play } from 'lucide-react';

export default function DevDashboard() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Good morning, Maya</h1>
          <p className="mt-1 text-sm text-slate-500">
            Here's how your development is progressing. Keep the momentum going.
          </p>
        </div>
        <button
          onClick={() => navigate('/tasks')}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition-all hover:bg-blue-700 sm:w-auto"
        >
          <span>View task queue</span>
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Top Metrics Cards Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400 mb-2">Overall efficiency</div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-slate-900">86</span>
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-0.5">
              <TrendingUp size={12} /> 4 pts
            </span>
          </div>
          <div className="text-xs text-slate-400 mt-1">Out of 100 · vs. previous period</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400 mb-2">Completed sessions</div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-slate-900">24</span>
            <span className="text-xs font-semibold text-emerald-600">+6</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">16h 55m of focused development</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400 mb-2">Assigned tasks</div>
          <div className="text-4xl font-bold text-slate-900">4</div>
          <div className="text-xs text-slate-400 mt-1">1 in progress · 3 ready to start</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400 mb-2">On-time completion</div>
          <div className="text-4xl font-bold text-slate-900">96%</div>
          <div className="text-xs text-slate-400 mt-1">23 of 24 submitted on time</div>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Target size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Productivity</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">92</div>
            <div className="text-xs text-slate-400 mt-0.5">Correctness & completion</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Shield size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Code quality</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">88</div>
            <div className="text-xs text-slate-400 mt-0.5">Maintainability & complexity</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Sparkles size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">AI dependency</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">4.0</div>
            <div className="text-xs text-slate-400 mt-0.5">Medium · prompts per session</div>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Trend Graph & Active Session Card */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Efficiency Trend Line Chart */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6 lg:col-span-7">
          <div>
            <h3 className="text-base font-bold text-slate-900">Your efficiency is trending up</h3>
            <p className="text-xs text-slate-500">Last 24 sessions · Oct 1–15, 2026</p>
          </div>
          <div className="h-52 w-full pt-4">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 400 120">
              <line x1="0" y1="20" x2="400" y2="20" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="60" x2="400" y2="60" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="100" x2="400" y2="100" stroke="#f1f5f9" strokeWidth="1" />
              <path
                d="M 0 50 L 50 45 L 100 52 L 150 42 L 200 48 L 250 35 L 300 42 L 350 30 L 400 35"
                fill="none"
                stroke="#2563eb"
                strokeWidth="3"
              />
            </svg>
          </div>
        </div>

        {/* Active Session Resume Card */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="text-xs font-semibold uppercase text-slate-400">Continue where you left off</div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-md">In progress</span>
              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-semibold rounded-md">Intermediate</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Build a paginated REST API</h2>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Add validated pagination, predictable metadata, and robust tests to the products endpoint.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:pt-6">
            <div className="text-xs text-slate-500">
              Session S-025 · <span className="text-emerald-600 font-semibold">23:14 elapsed</span>
            </div>
            <button
              onClick={() => navigate('/workspace/TASK-104')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-all hover:bg-blue-700 sm:w-auto"
            >
              <Play size={14} />
              <span>Resume session</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}