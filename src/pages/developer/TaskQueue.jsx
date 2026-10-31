import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code, ArrowRight, Info, Search } from 'lucide-react';
import { getDeveloperTasksApi } from '../../api/workspaceApi';

export default function TaskQueue() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('assigned');
  const [search, setSearch] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    getDeveloperTasksApi()
      .then((response) => {
        if (!response.success || !Array.isArray(response.data)) {
          throw new Error(response.message || 'The server returned an invalid task list.');
        }
        if (isMounted) setAssignments(response.data);
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(requestError.response?.data?.message || requestError.message || 'Unable to load your tasks.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return assignments.filter((assignment) => {
      const task = assignment;
      const matchesStatus = filter === 'assigned'
        || (filter === 'in-progress' && task.assignment_status === 'in_progress')
        || (filter === 'completed' && task.assignment_status === 'completed');
      const matchesSearch = !query
        || (task.task_code || '').toLowerCase().includes(query)
        || (task.title || '').toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [assignments, filter, search]);

  const activeAssignment = assignments.find((assignment) => assignment.assignment_status === 'in_progress');

  const getStatusStyles = (status) => {
    if (status === 'in_progress') return 'bg-blue-50 text-blue-700';
    if (status === 'completed') return 'bg-emerald-50 text-emerald-700';
    if (status === 'overdue') return 'bg-rose-50 text-rose-700';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Your task queue</h1>
          <p className="mt-1 text-sm text-slate-500">
            A focused path from your next task to your next breakthrough.
          </p>
        </div>
        <span className="px-3 py-1 bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold rounded-full">
          {assignments.length} assigned {assignments.length === 1 ? 'task' : 'tasks'}
        </span>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:p-4">
        <div className="flex max-w-full items-center gap-1 overflow-x-auto border-b border-slate-200 sm:gap-2">
          {['assigned', 'in-progress', 'completed'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`shrink-0 px-3 py-2 text-xs font-semibold capitalize border-b-2 transition-all sm:px-4 ${
                filter === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.replace('-', ' ')}
            </button>
          ))}
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <div className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search task or ID..."
              aria-label="Search task or ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Active Session Info Alert Box */}
      {activeAssignment && (
        <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/80 p-4">
          <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs text-blue-900 leading-relaxed">
            <span className="font-semibold block mb-0.5">You have a task in progress</span>
            Continue {activeAssignment.task_code} · {activeAssignment.title}.
          </div>
        </div>
      )}

      {/* Task Cards List */}
      <div className="space-y-4">
        {loading && (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            Loading your assignments...
          </p>
        )}
        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center text-sm text-rose-600" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => { setError(''); setLoading(true); setRefreshKey((key) => key + 1); }} className="mt-3 font-semibold underline">
              Try again
            </button>
          </div>
        )}
        {!loading && !error && filteredTasks.map((task) => (
          <div
            key={task.assignment_id}
            className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:border-slate-300 sm:p-6 md:flex-row md:items-center"
          >
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <div className="shrink-0 rounded-2xl bg-slate-100 p-3.5 text-blue-600">
                <Code size={22} />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">{task.task_code}</span>
                  <span className={`px-2.5 py-0.5 text-xs font-semibold border rounded-md ${
                    task.difficulty === 'Beginner' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : task.difficulty === 'Expert' ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {task.difficulty}
                  </span>
                  <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-md ${getStatusStyles(task.assignment_status)}`}>
                    {task.assignment_status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{task.title}</h3>
                <p className="text-xs text-slate-500 max-w-2xl">{task.description}</p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-slate-400">
                  <span>{task.language}</span>
                  <span>•</span>
                  <span>{task.benchmark_time_minutes} min estimated</span>
                  <span>•</span>
                  <span>Due {task.due_date ? new Date(task.due_date).toLocaleString() : 'No due date'}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => navigate(`/tasks/${task.assignment_id}`)}
              className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md transition-all hover:bg-blue-700 md:w-auto"
            >
              <span>{task.assignment_status === 'in_progress' ? 'Resume task' : 'View task'}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        ))}
        {!loading && !error && filteredTasks.length === 0 && (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No tasks match your search.
          </p>
        )}
      </div>
    </div>
  );
}