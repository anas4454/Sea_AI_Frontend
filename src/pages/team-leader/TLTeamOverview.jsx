import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCachedDashboardData, getTeamDevelopersApi } from '../../api/userApi';
import { ChevronRight, Download } from 'lucide-react';

export default function TLTeamOverview() {
  const navigate = useNavigate();
  const [developers, setDevelopers] = useState(() => getCachedDashboardData('team-developers')?.data || []);
  const [loading, setLoading] = useState(() => !getCachedDashboardData('team-developers'));
  const [fetchError, setFetchError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchDevelopers = useCallback(async (signal) => {
    try {
      const res = await getTeamDevelopersApi();
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.message || 'The server returned an invalid developers response.');
      }
      if (!signal.aborted) setDevelopers(res.data);
    } catch (err) {
      if (!signal.aborted) {
        console.error('Failed to load team developers:', err);
        setFetchError(err.response?.data?.message || err.message || 'Failed to load team developers.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      fetchDevelopers(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchDevelopers, refreshKey]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Team performance, in perspective</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Understand team progress and individual developer contributions dynamically.
          </p>
        </div>
        <button className="px-4 py-2.5 bg-blue-600 text-white font-semibold text-xs rounded-xl shadow-md flex items-center gap-2">
          <Download size={14} />
          <span>Export Report</span>
        </button>
      </div>

      {/* Dynamic Team Roster Cards Grid */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900">Assigned Team Developers</h3>
        
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading team developers">
            {['first', 'second', 'third'].map((card) => (
              <div key={`developer-loading-${card}`} className="animate-pulse space-y-4 rounded-xl border border-slate-200 p-4">
                <div className="space-y-2">
                  <div className="h-4 w-32 rounded bg-slate-100" />
                  <div className="h-3 w-44 rounded bg-slate-100" />
                </div>
                <div className="h-4 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div className="text-xs text-rose-600" role="alert">
            <p>{fetchError}</p>
            <button
              onClick={() => {
                setFetchError('');
                setLoading(true);
                setRefreshKey((key) => key + 1);
              }}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : developers.length === 0 ? (
          <p className="text-xs text-slate-400">No developers registered in the system yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {developers.map((dev) => (
              <div
                key={dev.id}
                onClick={() => navigate(`/tl/dev-profile/${dev.id}`)}
                className="p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer space-y-3 bg-slate-50/50"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{dev.name}</h4>
                    <p className="text-[11px] text-slate-500">{dev.email}</p>
                  </div>
                  <ChevronRight size={18} className="text-slate-400" />
                </div>
                <div className="flex justify-between text-xs pt-2 border-t border-slate-200/60">
                  <span>Avg Efficiency: <strong className="text-blue-600">{dev.avg_efficiency ?? 'N/A'}</strong></span>
                  <span>Avg Quality: <strong className="text-emerald-600">{dev.avg_quality ?? 'N/A'}</strong></span>
                </div>
                <p className="text-[11px] text-slate-500">{dev.completed_sessions} completed sessions</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}