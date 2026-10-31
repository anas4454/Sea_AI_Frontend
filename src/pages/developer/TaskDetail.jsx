import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Play } from 'lucide-react';
import { getDeveloperTaskApi, updateDeveloperTaskStatusApi } from '../../api/userApi';

const getErrorMessage = (error) => (
  error.response?.data?.message
  || Object.values(error.response?.data?.errors || {}).flat().find((message) => typeof message === 'string')
  || error.message
  || 'Unable to load this assignment.'
);

export default function TaskDetail() {
  const navigate = useNavigate();
  const { taskId: assignmentId } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    getDeveloperTaskApi(assignmentId)
      .then((response) => {
        if (!response.success || !response.data?.task) {
          throw new Error(response.message || 'The server returned an invalid assignment.');
        }
        if (isMounted) setAssignment(response.data);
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
  }, [assignmentId]);

  const updateStatus = async (status) => {
    setSaving(true);
    setError('');
    try {
      const response = await updateDeveloperTaskStatusApi(assignmentId, status);
      if (!response.success || !response.data) {
        throw new Error(response.message || 'The server did not confirm the status update.');
      }
      setAssignment(response.data);
      return true;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleStart = async () => {
    if (assignment.status !== 'in_progress') {
      const updated = await updateStatus('in_progress');
      if (!updated) return;
    }
    navigate(`/workspace/${assignmentId}`);
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading assignment...</p>;
  }

  if (!assignment) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <p className="text-sm text-rose-600" role="alert">{error}</p>
        <button type="button" onClick={() => navigate('/tasks')} className="text-sm font-semibold text-blue-600 hover:underline">
          Back to task queue
        </button>
      </div>
    );
  }

  const task = assignment.task;
  const isCompleted = assignment.status === 'completed';

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-8">
      <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-2">
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft size={14} />
            <span>Back to task queue</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{task.title}</h1>
          <p className="text-xs text-slate-500">{task.task_code} · Assigned by {assignment.assigner?.name || 'Team Lead'}</p>
        </div>
        <button
          type="button"
          onClick={handleStart}
          disabled={saving || isCompleted}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
        >
          <Play size={16} />
          <span>{saving ? 'Updating...' : isCompleted ? 'Task completed' : assignment.status === 'in_progress' ? 'Resume task' : 'Start task'}</span>
        </button>
      </div>

      {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-8">
          <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Overview</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{task.description}</p>
            {assignment.assignment_note && (
              <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
                <h3 className="mb-1 font-semibold">Team lead note</h3>
                <p className="whitespace-pre-wrap">{assignment.assignment_note}</p>
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Acceptance criteria</h2>
            {Array.isArray(task.acceptance_criteria) && task.acceptance_criteria.length > 0 ? (
              <div className="space-y-3">
                {task.acceptance_criteria.map((criterion) => (
                  <div key={criterion} className="flex items-start gap-3 text-sm text-slate-700">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-blue-600" />
                    <span>{criterion}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No acceptance criteria provided.</p>
            )}
          </section>
        </div>

        <aside className="space-y-4 sm:space-y-6 lg:col-span-4">
          <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="border-b border-slate-100 pb-3 text-sm font-bold text-slate-900">Assignment details</h2>
            <dl className="space-y-3 text-xs">
              <div><dt className="text-slate-400">Status</dt><dd className="font-semibold capitalize text-slate-800">{assignment.status.replace('_', ' ')}</dd></div>
              <div><dt className="text-slate-400">Deadline</dt><dd className="font-semibold text-slate-800">{assignment.due_date ? new Date(assignment.due_date).toLocaleString() : 'No due date'}</dd></div>
              <div><dt className="text-slate-400">Estimated time</dt><dd className="font-semibold text-slate-800">{task.benchmark_time_minutes} minutes</dd></div>
              <div><dt className="text-slate-400">Difficulty / priority</dt><dd className="font-semibold text-slate-800">{task.difficulty} / {task.priority}</dd></div>
              <div><dt className="text-slate-400">Environment</dt><dd className="font-semibold text-slate-800">{task.language}</dd></div>
            </dl>
          </section>

          {!isCompleted && (
            <p className="text-xs leading-relaxed text-slate-500">
              Submit your code from the workspace to complete this assignment and receive a scorecard.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
