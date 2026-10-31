import { useEffect, useState } from 'react';
import { getCachedDashboardData, getTeamAnalyticsApi } from '../../api/userApi';

const getErrorMessage = (error) => (
  error.response?.data?.message || error.message || 'Unable to load team analytics.'
);

export default function AdminTeamAnalytics() {
  const cachedAnalytics = getCachedDashboardData('admin-team-analytics');
  const [developers, setDevelopers] = useState(cachedAnalytics?.data || []);
  const [totalSessions, setTotalSessions] = useState(cachedAnalytics?.total_sessions || 0);
  const [loading, setLoading] = useState(!cachedAnalytics);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const timeoutId = window.setTimeout(() => {
      getTeamAnalyticsApi()
        .then((response) => {
          if (!response.success || !Array.isArray(response.data)) {
            throw new Error(response.message || 'The server returned an invalid analytics response.');
          }
          if (isMounted) {
            setDevelopers(response.data);
            setTotalSessions(response.total_sessions || 0);
          }
        })
        .catch((requestError) => {
          if (isMounted && !controller.signal.aborted) {
            setError(getErrorMessage(requestError));
          }
        })
        .finally(() => {
          if (isMounted && !controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, 0);

    return () => {
      isMounted = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [refreshKey]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Team analytics</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Organization-wide developer performance and coding-session metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400">Developers</div>
          <div className="text-3xl font-extrabold text-slate-900 mt-1">{loading ? '—' : developers.length}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-400">Coding sessions</div>
          <div className="text-3xl font-extrabold text-slate-900 mt-1">{loading ? '—' : totalSessions}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        {loading ? (
          <p className="p-6 text-xs text-slate-400">Loading team analytics...</p>
        ) : error ? (
          <div className="p-6 text-xs text-rose-600" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => { setError(''); setLoading(true); setRefreshKey((key) => key + 1); }} className="mt-2 font-semibold underline">
              Try again
            </button>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-semibold border-b border-slate-200">
                <th className="p-4">Developer</th>
                <th className="p-4">Sessions</th>
                <th className="p-4">Avg efficiency</th>
                <th className="p-4">Avg quality</th>
                <th className="p-4">AI prompts / session</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {developers.map((developer) => (
                <tr key={developer.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-4">
                    <div className="font-bold text-slate-900">{developer.name}</div>
                    <div className="text-[11px] text-slate-400">{developer.email}</div>
                  </td>
                  <td className="p-4">{developer.sessions}</td>
                  <td className="p-4 text-blue-600 font-bold">{developer.avg_efficiency ?? '—'}</td>
                  <td className="p-4 text-emerald-600 font-bold">{developer.avg_quality ?? '—'}</td>
                  <td className="p-4">{developer.ai_prompts_per_session}</td>
                  <td className="p-4 capitalize">{developer.status}</td>
                </tr>
              ))}
              {developers.length === 0 && (
                <tr><td colSpan="6" className="p-6 text-center text-slate-400">No developer analytics are available yet.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
