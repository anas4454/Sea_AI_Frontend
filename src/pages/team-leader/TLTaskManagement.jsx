import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { createTeamTaskApi, getCachedDashboardData, getTeamTasksApi } from '../../api/userApi';

const emptyTask = {
  title: '',
  description: '',
  acceptance_criteria: '',
  difficulty: 'Intermediate',
  priority: 'medium',
  language: '',
  benchmark_time_minutes: 45,
};

const getErrorMessage = (error) => {
  const validationMessage = Object.values(error.response?.data?.errors || {})
    .flat()
    .find((message) => typeof message === 'string');

  return error.response?.data?.message || validationMessage || error.message || 'Unable to complete this request.';
};

export default function TLTaskManagement() {
  const navigate = useNavigate();
  const cachedTasks = getCachedDashboardData('team-tasks');
  const [tasks, setTasks] = useState(cachedTasks?.data || []);
  const [loading, setLoading] = useState(!cachedTasks);
  const [fetchError, setFetchError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [task, setTask] = useState(emptyTask);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchTasks = useCallback(async (signal) => {
    try {
      const response = await getTeamTasksApi();
      if (!response.success || !Array.isArray(response.data)) {
        throw new Error(response.message || 'The server returned an invalid tasks response.');
      }
      if (!signal?.aborted) setTasks(response.data);
    } catch (error) {
      if (!signal?.aborted) {
        setFetchError(getErrorMessage(error));
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      fetchTasks(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchTasks, refreshKey]);

  const handleCreateTask = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFormError('');
    setIsSubmitting(true);

    try {
      const response = await createTeamTaskApi({
        ...task,
        benchmark_time_minutes: Number(task.benchmark_time_minutes),
        acceptance_criteria: task.acceptance_criteria
          .split('\n')
          .map((criterion) => criterion.trim())
          .filter(Boolean),
      });

      if (!response.success || !response.data) {
        throw new Error(response.message || 'The server did not confirm task creation.');
      }

      setTasks((currentTasks) => [response.data, ...currentTasks]);
      setTask(emptyTask);
      setIsCreating(false);
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Task management</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Create and maintain the tasks assigned to your developers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setIsCreating((open) => !open);
          }}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus size={14} />
          <span>{isCreating ? 'Cancel' : 'Create task'}</span>
        </button>
      </div>

      {isCreating && (
        <form onSubmit={handleCreateTask} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-sm">New task</h2>
          {formError && <p className="text-xs text-rose-600" role="alert">{formError}</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Title *</span>
              <input required maxLength="255" value={task.title} onChange={(event) => setTask({ ...task, title: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Language *</span>
              <input required maxLength="100" value={task.language} onChange={(event) => setTask({ ...task, language: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-slate-600">Description *</span>
              <textarea required rows={3} value={task.description} onChange={(event) => setTask({ ...task, description: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-slate-600">Acceptance criteria * (one per line)</span>
              <textarea required rows={3} value={task.acceptance_criteria} onChange={(event) => setTask({ ...task, acceptance_criteria: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Difficulty *</span>
              <select value={task.difficulty} onChange={(event) => setTask({ ...task, difficulty: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Expert</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Priority *</span>
              <select value={task.priority} onChange={(event) => setTask({ ...task, priority: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Benchmark (minutes) *</span>
              <input required min="1" type="number" value={task.benchmark_time_minutes} onChange={(event) => setTask({ ...task, benchmark_time_minutes: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
            </label>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : 'Save task'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        {loading ? (
          <table className="w-full animate-pulse text-left text-xs" aria-label="Loading tasks">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-400">
                <th className="p-4">Task</th>
                <th className="p-4">Difficulty</th>
                <th className="p-4">Priority</th>
                <th className="p-4">Language</th>
                <th className="p-4">Benchmark</th>
                <th className="p-4">Assigned</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody aria-hidden="true">
              {['first', 'second', 'third', 'fourth'].map((row) => (
                <tr key={`task-loading-${row}`} className="border-b border-slate-100">
                  <td className="p-4"><div className="h-4 w-40 rounded bg-slate-100" /></td>
                  <td className="p-4"><div className="h-4 w-20 rounded bg-slate-100" /></td>
                  <td className="p-4"><div className="h-4 w-20 rounded bg-slate-100" /></td>
                  <td className="p-4"><div className="h-4 w-16 rounded bg-slate-100" /></td>
                  <td className="p-4"><div className="h-4 w-12 rounded bg-slate-100" /></td>
                  <td className="p-4"><div className="h-4 w-8 rounded bg-slate-100" /></td>
                  <td className="p-4"><div className="ml-auto h-4 w-16 rounded bg-slate-100" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : fetchError ? (
          <div className="p-6 text-xs text-rose-600" role="alert">
            <p>{fetchError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setFetchError('');
                setRefreshKey((key) => key + 1);
              }}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-semibold border-b border-slate-200">
                <th className="p-4">Task</th>
                <th className="p-4">Difficulty</th>
                <th className="p-4">Priority</th>
                <th className="p-4">Language</th>
                <th className="p-4">Benchmark</th>
                <th className="p-4">Assigned</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {tasks.map((currentTask, index) => (
                <tr key={currentTask.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-4 font-bold text-slate-900">Task {String(index + 1).padStart(2, '0')}.{currentTask.title}</td>
                  <td className="p-4">{currentTask.difficulty}</td>
                  <td className="p-4 capitalize">{currentTask.priority || 'medium'}</td>
                  <td className="p-4">{currentTask.language}</td>
                  <td className="p-4">{currentTask.benchmark_time_minutes} min</td>
                  <td className="p-4">{currentTask.assignments_count ?? 0}</td>
                  <td className="p-4 text-right">
                    <button type="button" onClick={() => navigate(`/tl/tasks/${currentTask.id}`)} className="text-blue-600 hover:underline font-semibold">
                      Edit task
                    </button>
                  </td>
                </tr>
              ))}
              {tasks.length === 0 && (
                <tr><td colSpan="7" className="p-6 text-center text-slate-400">No tasks have been created yet.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
