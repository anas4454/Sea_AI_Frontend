import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Gauge,
  Lightbulb,
  MessageSquareText,
  Trophy,
} from 'lucide-react';
import { getSessionResultApi } from '../../api/workspaceApi';

const formatTime = (seconds) => {
  const total = Number(seconds) || 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;
  return [hours, minutes, remainingSeconds].map((part) => String(part).padStart(2, '0')).join(':');
};

const getErrorMessage = (error) => (
  error.response?.data?.message || error.message || 'Unable to load this session result.'
);

export default function SessionResults() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    getSessionResultApi(sessionId)
      .then((response) => {
        if (!response.success || !response.data) {
          throw new Error(response.message || 'The server returned an invalid session result.');
        }
        if (isMounted) setResult(response.data);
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
  }, [sessionId]);

  if (loading) {
    return <div className="grid min-h-[50vh] place-items-center text-sm text-slate-500">Loading session results...</div>;
  }

  if (!result) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 pt-8">
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/tasks')}
          className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline"
        >
          <ArrowLeft size={15} /> Back to tasks
        </button>
      </div>
    );
  }

  const isTimeUp = result.status === 'time_up';
  const hasAiReview = result.scorecard?.ai_review_available !== false;
  const aiDetectionScore = result.scorecard?.ai_detection_score;
  const scoreCards = [
    { label: hasAiReview ? 'Overall score' : 'Basic score', value: result.overall_score, suffix: '/100', icon: Trophy, color: 'text-amber-600' },
    { label: hasAiReview ? 'Accuracy' : 'Submission signal', value: result.accuracy_score, suffix: '/100', icon: CheckCircle2, color: 'text-emerald-600' },
    { label: hasAiReview ? 'Efficiency score' : 'Time efficiency', value: result.efficiency_score, suffix: '/100', icon: Gauge, color: 'text-blue-600' },
    { label: hasAiReview ? 'Code quality' : 'Static code signal', value: result.code_quality_score, suffix: '/100', icon: Lightbulb, color: 'text-violet-600' },
    ...(hasAiReview && Number.isInteger(aiDetectionScore)
      ? [{ label: 'AI-style estimate', value: aiDetectionScore, suffix: '/100', icon: AlertTriangle, color: 'text-orange-600' }]
      : []),
    { label: 'AI prompts used', value: result.prompts_used, suffix: '', icon: MessageSquareText, color: 'text-violet-600' },
    { label: 'Time taken', value: result.time_taken_formatted || formatTime(result.time_taken_seconds), suffix: '', icon: Clock, color: 'text-slate-600' },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-6">
      <button
        type="button"
        onClick={() => navigate('/tasks')}
        className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={15} /> Back to tasks
      </button>

      <section className={`flex items-start gap-3 rounded-2xl border p-4 ${
        isTimeUp
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : hasAiReview
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-amber-200 bg-amber-50 text-amber-900'
      }`}>
        {isTimeUp || !hasAiReview
          ? <AlertTriangle className="mt-0.5 shrink-0" size={20} />
          : <CheckCircle2 className="mt-0.5 shrink-0" size={20} />}
        <div>
          <h1 className="text-sm font-bold">
            {isTimeUp
              ? 'Time is up — session submitted'
              : hasAiReview
                ? 'Task submitted successfully'
                : 'Task submitted with a basic fallback scorecard'}
          </h1>
          <p className="mt-1 text-xs opacity-80">
            {isTimeUp
              ? 'Your code was submitted when the task timer expired. Scores reflect the work saved before the deadline.'
              : hasAiReview
                ? 'The AI scorecard reviews task accuracy, solution efficiency, code quality, and your coding process.'
                : result.scorecard?.review_notice || 'The AI service is unavailable. The task was saved, but the fallback scores do not verify correctness.'}
          </p>
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <header className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{result.task_title || 'Coding task'}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Session {result.session_code} · {result.created_at}
            </p>
          </div>
          <span className={`w-fit rounded-full px-3 py-1 text-[11px] font-semibold ${
            isTimeUp ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
          }`}>
            {isTimeUp ? 'Time up' : 'Completed'}
          </span>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {scoreCards.map(({ label, value, suffix, icon: Icon, color }) => (
            <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center sm:p-4">
              <Icon size={18} className={`mx-auto mb-2 ${color}`} />
              <span className="block text-[11px] text-slate-500">{label}</span>
              <strong className="mt-1 block break-words text-lg font-bold text-slate-900">{value ?? 0}{suffix}</strong>
            </div>
          ))}
        </div>
        {hasAiReview && Number.isInteger(aiDetectionScore) && (
          <p className="text-xs leading-relaxed text-slate-500">
            {result.scorecard.ai_detection_note || 'This is only a model estimate; code style cannot prove who authored the submission.'}
          </p>
        )}

        {result.scorecard ? (
          <div className="space-y-4">
            <section className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <h3 className="text-sm font-bold text-slate-900">{hasAiReview ? 'AI review summary' : 'Submission summary'}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{result.scorecard.summary}</p>
            </section>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[
                { title: 'Strengths', items: result.scorecard.strengths, icon: CheckCircle2, color: 'text-emerald-700' },
                { title: 'Issues found', items: result.scorecard.issues, icon: AlertTriangle, color: 'text-amber-700' },
                { title: 'Recommendations', items: result.scorecard.recommendations, icon: Lightbulb, color: 'text-blue-700' },
              ].map(({ title, items, icon: Icon, color }) => (
                <section key={title} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <h3 className={`flex items-center gap-2 text-xs font-bold ${color}`}><Icon size={15} /> {title}</h3>
                  {items?.length ? (
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                      {items.map((item, index) => <li key={`${title}-${index}`}>{item}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">None reported.</p>
                  )}
                </section>
              ))}
            </div>

            {result.scorecard.criteria_analysis?.length > 0 && (
              <section className="rounded-xl border border-slate-100 p-4">
                <h3 className="text-sm font-bold text-slate-900">Acceptance criteria review</h3>
                <ul className="mt-3 divide-y divide-slate-100">
                  {result.scorecard.criteria_analysis.map((criterion, index) => (
                    <li key={`${criterion.criterion}-${index}`} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between">
                      <span className="text-xs font-semibold text-slate-800">{criterion.criterion}</span>
                      <span className="max-w-xl text-xs leading-relaxed text-slate-600">
                        <strong className="mr-1 capitalize text-slate-700">{criterion.status.replace('_', ' ')}</strong>
                        {criterion.explanation}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ) : (
          <p className="rounded-xl bg-amber-50 p-4 text-xs text-amber-800">
            A detailed AI review is not available for this earlier session.
          </p>
        )}

        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-700">Submitted code · {result.language || 'source'}</h3>
          <pre className="max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
            {result.final_code || '(No code was saved for this session.)'}
          </pre>
        </div>

        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="w-full rounded-xl bg-blue-600 py-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
        >
          Return to dashboard
        </button>
      </section>
    </div>
  );
}
