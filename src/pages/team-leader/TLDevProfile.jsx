import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getDeveloperProfileApi } from '../../api/userApi';

const getErrorMessage = (error) => (
  error.response?.data?.message || error.message || 'Unable to load this developer profile.'
);

const formatScore = (score) => (score === null || score === undefined ? 'N/A' : score);

export default function TLDevProfile() {
  const navigate = useNavigate();
  const { devId } = useParams();
  const [developer, setDeveloper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    getDeveloperProfileApi(devId)
      .then((response) => {
        if (!response.success || !response.data) {
          throw new Error(response.message || 'The server returned an invalid developer profile.');
        }
        if (isMounted) setDeveloper(response.data);
      })
      .catch((requestError) => {
        if (isMounted) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [devId]);

  if (loading) {
    return <p className="text-sm text-slate-500">Loading developer profile...</p>;
  }

  if (!developer) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <p className="text-sm text-rose-600" role="alert">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/tl/overview')}
          className="text-sm font-semibold text-blue-600 hover:underline"
        >
          Back to team overview
        </button>
      </div>
    );
  }

  const metrics = [
    {
      label: 'Avg Efficiency',
      value: formatScore(developer.avg_efficiency),
      detail: `${developer.completed_sessions} completed sessions`,
    },
    {
      label: 'Avg Code Quality',
      value: formatScore(developer.avg_quality),
      detail: 'Across completed sessions',
    },
    {
      label: 'Active Assignments',
      value: developer.active_assignments,
      detail: 'Currently in progress',
    },
    {
      label: 'Ready Assignments',
      value: developer.ready_assignments,
      detail: 'Waiting to be started',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <button
            onClick={() => navigate('/tl/overview')}
            className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft size={14} />
            <span>Back to team overview</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Developer profile</h1>
        </div>
      </div>

      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-xl font-extrabold text-blue-700">
            {developer.name?.trim().charAt(0).toUpperCase() || '?'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{developer.name}</h2>
            <p className="text-xs text-slate-500">
              {[developer.email, developer.job_title, developer.joined_at && `Joined ${developer.joined_at}`]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-700">
          {developer.status}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold uppercase text-slate-400">{metric.label}</div>
            <div className="mt-1 text-3xl font-extrabold text-slate-900">{metric.value}</div>
            <div className="text-[11px] text-slate-500">{metric.detail}</div>
          </div>
        ))}
      </div>

      <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900">Coding session history</h3>
        {developer.sessions_history.length === 0 ? (
          <p className="text-sm text-slate-500">No coding sessions have been recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Session</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Efficiency</th>
                  <th className="py-3">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {developer.sessions_history.map((session) => (
                  <tr key={session.session_code}>
                    <td className="py-3 pr-4 font-medium text-slate-800">{session.session_code}</td>
                    <td className="py-3 pr-4 text-slate-600">{session.date || 'N/A'}</td>
                    <td className="py-3 pr-4 capitalize text-slate-600">{session.status.replace('_', ' ')}</td>
                    <td className="py-3 pr-4 text-slate-600">{formatScore(session.efficiency)}</td>
                    <td className="py-3 text-slate-600">{formatScore(session.quality)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
