import { useEffect, useState } from 'react';
import { createTeamAssignmentApi, getTeamAssignmentsApi, getTeamDevelopersApi, getTeamTasksApi, updateTeamAssignmentApi } from '../../api/userApi';

const getErrorMessage = (error) => {
  const validationMessage = Object.values(error.response?.data?.errors || {})
    .flat()
    .find((message) => typeof message === 'string');

  return error.response?.data?.message || validationMessage || error.message || 'Unable to complete this request.';
};

export default function TLAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [form, setForm] = useState({ task_id: '', developer_id: '', due_date: '', assignment_note: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingAssignmentId, setUpdatingAssignmentId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
        getTeamAssignmentsApi(),
        getTeamTasksApi(),
        getTeamDevelopersApi(),
      ])
      .then(([assignmentResponse, taskResponse, developerResponse]) => {
        if (!assignmentResponse.success || !taskResponse.success || !developerResponse.success) {
          throw new Error('The server returned an invalid assignments response.');
        }
        if (isMounted) {
          setAssignments(assignmentResponse.data);
          setTasks(taskResponse.data.filter((task) => task.status === 'published'));
          setDevelopers(developerResponse.data.filter((developer) => developer.status === 'active'));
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
  }, [refreshKey]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);

    try {
      const response = await createTeamAssignmentApi({
        ...form,
        task_id: Number(form.task_id),
        developer_id: Number(form.developer_id),
      });
      if (!response.success || !response.data) {
        throw new Error(response.message || 'The server did not confirm the assignment.');
      }
      setAssignments((currentAssignments) => [response.data, ...currentAssignments]);
      setForm({ task_id: '', developer_id: '', due_date: '', assignment_note: '' });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (assignmentId, status) => {
    setError('');
    setUpdatingAssignmentId(assignmentId);

    try {
      const response = await updateTeamAssignmentApi(assignmentId, { status });
      if (!response.success || !response.data) {
        throw new Error(response.message || 'The server did not confirm the status update.');
      }
      setAssignments((currentAssignments) => currentAssignments.map((assignment) => (
        assignment.id === assignmentId ? response.data : assignment
      )));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setUpdatingAssignmentId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Assignments</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Assign published tasks to developers and track their progress.
        </p>
      </div>

      {error && (
        <div className="text-xs text-rose-600" role="alert">
          <p>{error}</p>
          {!loading && assignments.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setLoading(true);
                setRefreshKey((key) => key + 1);
              }}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
          {loading ? (
            <p className="p-6 text-xs text-slate-400">Loading assignments...</p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-semibold border-b border-slate-200">
                  <th className="p-4">Task / developer</th>
                  <th className="p-4">Due date</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {assignments.map((assignment) => (
                  <tr key={assignment.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{assignment.task?.task_id} {assignment.task?.title}</div>
                      <div className="text-[11px] text-slate-400">{assignment.developer?.name}</div>
                    </td>
                    <td className="p-4">{assignment.due_date ? new Date(assignment.due_date).toLocaleString() : 'No due date'}</td>
                    <td className="p-4">
                      <select
                        aria-label={`Status for ${assignment.task?.title}`}
                        value={assignment.status}
                        disabled={updatingAssignmentId === assignment.id}
                        onChange={(event) => handleStatusChange(assignment.id, event.target.value)}
                        className="p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="ready">Ready</option>
                        <option value="in_progress">In progress</option>
                        <option value="completed">Completed</option>
                        <option value="overdue">Overdue</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {assignments.length === 0 && (
                  <tr><td colSpan="3" className="p-6 text-center text-slate-400">No assignments have been created yet.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <form onSubmit={handleCreate} className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-sm">New assignment</h2>
          <label className="block space-y-1 text-xs">
            <span className="text-slate-500 font-semibold">Task *</span>
            <select required value={form.task_id} onChange={(event) => setForm({ ...form, task_id: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <option value="">Select a task</option>
              {tasks.map((task) => <option key={task.id} value={task.id}>{task.id} · {task.title}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-slate-500 font-semibold">Developer *</span>
            <select required value={form.developer_id} onChange={(event) => setForm({ ...form, developer_id: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <option value="">Select a developer</option>
              {developers.map((developer) => <option key={developer.id} value={developer.id}>{developer.name}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-slate-500 font-semibold">Deadline *</span>
            <input required type="datetime-local" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-slate-500 font-semibold">Note</span>
            <textarea rows={2} value={form.assignment_note} onChange={(event) => setForm({ ...form, assignment_note: event.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
          </label>
          <button type="submit" disabled={!tasks.length || !developers.length || isSubmitting} className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-xs rounded-xl shadow-md">
            {isSubmitting ? 'Assigning...' : 'Assign task'}
          </button>
        </form>
      </div>
    </div>
  );
}
