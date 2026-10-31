import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getTeamTaskApi, updateTeamTaskApi } from '../../api/userApi';

const emptyTask = {
  title: '',
  description: '',
  acceptance_criteria: '',
  difficulty: 'Intermediate',
  priority: 'medium',
  language: '',
  benchmark_time_minutes: 45,
  status: 'published',
};

const getErrorMessage = (error) => {
  const validationMessage = Object.values(error.response?.data?.errors || {})
    .flat()
    .find((message) => typeof message === 'string');

  return error.response?.data?.message || validationMessage || error.message || 'Unable to complete this request.';
};

export default function TLTaskEdit() {
  const navigate = useNavigate();
  const { taskId } = useParams();
  const [task, setTask] = useState(emptyTask);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    getTeamTaskApi(taskId)
      .then((response) => {
        if (!response.success || !response.data) {
          throw new Error(response.message || 'The server returned an invalid task response.');
        }
        if (isMounted) {
          setTask({
            ...response.data,
            acceptance_criteria: (response.data.acceptance_criteria || []).join('\n'),
          });
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [taskId]);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await updateTeamTaskApi(taskId, {
        ...task,
        benchmark_time_minutes: Number(task.benchmark_time_minutes),
        acceptance_criteria: task.acceptance_criteria
          .split('\n')
          .map((criterion) => criterion.trim())
          .filter(Boolean),
      });
      navigate('/tl/tasks');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-xs text-slate-400">Loading task...</p>;
  }

  if (error && !task.id) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <p className="text-xs text-rose-600" role="alert">{error}</p>
        <button type="button" onClick={() => navigate('/tl/tasks')} className="text-xs font-semibold text-blue-600 hover:underline">
          Back to task management
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Edit task</h1>
          <p className="text-xs text-slate-500 mt-1">{task.task_code}</p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate('/tl/tasks')} className="px-4 py-2.5 bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2.5 bg-blue-600 disabled:bg-blue-300 text-white font-semibold text-xs rounded-xl shadow-md">
            {saving ? 'Saving...' : 'Save task'}
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-600" role="alert">{error}</p>}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 text-xs">
        <label className="block space-y-1">
          <span className="font-bold text-slate-500">Task title *</span>
          <input required maxLength="255" value={task.title} onChange={(event) => setTask({ ...task, title: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </label>
        <label className="block space-y-1">
          <span className="font-bold text-slate-500">Task description *</span>
          <textarea required rows={4} value={task.description} onChange={(event) => setTask({ ...task, description: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </label>
        <label className="block space-y-1">
          <span className="font-bold text-slate-500">Acceptance criteria * (one per line)</span>
          <textarea required rows={4} value={task.acceptance_criteria} onChange={(event) => setTask({ ...task, acceptance_criteria: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="space-y-1">
            <span className="font-bold text-slate-500 block">Difficulty *</span>
            <select value={task.difficulty} onChange={(event) => setTask({ ...task, difficulty: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <option>Beginner</option><option>Intermediate</option><option>Expert</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-500 block">Priority *</span>
            <select value={task.priority || 'medium'} onChange={(event) => setTask({ ...task, priority: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-500 block">Language *</span>
            <input required maxLength="100" value={task.language} onChange={(event) => setTask({ ...task, language: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-500 block">Benchmark (minutes) *</span>
            <input required min="1" type="number" value={task.benchmark_time_minutes} onChange={(event) => setTask({ ...task, benchmark_time_minutes: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="font-bold text-slate-500">Status *</span>
          <select value={task.status} onChange={(event) => setTask({ ...task, status: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
          </select>
        </label>
      </div>
    </form>
  );
}
