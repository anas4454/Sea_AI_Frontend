import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { AlertCircle, Bot, CheckCircle2, Clock, LoaderCircle, Send, Sparkles } from 'lucide-react';
import {
  askAiAssistantApi,
  getCodeCompletionApi,
  saveWorkspaceDraftApi,
  startWorkspaceSessionApi,
  submitSessionApi,
} from '../../api/workspaceApi';

const normalizeLanguage = (language) => {
  const normalized = String(language || 'javascript').toLowerCase();
  return ({
    'c++': 'cpp',
    'c#': 'csharp',
    js: 'javascript',
    py: 'python',
  })[normalized] || normalized;
};

const getErrorMessage = (error) => (
  error.response?.data?.message || error.message || 'The workspace request failed.'
);

export default function CodingWorkspace() {
  const { taskId: assignmentId } = useParams();
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState(null);
  const [task, setTask] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [promptCount, setPromptCount] = useState(0);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiChat, setAiChat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [askingAi, setAskingAi] = useState(false);
  const [inlineAiNotice, setInlineAiNotice] = useState('');
  const [error, setError] = useState('');
  const [draftSaved, setDraftSaved] = useState(true);
  const sessionIdRef = useRef(null);
  const submittingRef = useRef(false);
  const submitHandlerRef = useRef(null);
  const lastSuggestionAtRef = useRef(0);

  const submitSession = useCallback(async (isTimeUp = false) => {
    if (!sessionIdRef.current || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError('');
    try {
      const response = await submitSessionApi({
        session_id: sessionIdRef.current,
        code,
        language,
        is_time_up: isTimeUp,
      });
      if (!response.success || !response.data?.id) {
        throw new Error(response.message || 'The server did not return the evaluated scorecard.');
      }
      navigate(`/workspace/${assignmentId}/results/${response.data.id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [assignmentId, code, language, navigate]);

  useEffect(() => {
    submitHandlerRef.current = submitSession;
  }, [submitSession]);

  useEffect(() => {
    let isMounted = true;
    startWorkspaceSessionApi({ assignment_id: assignmentId })
      .then((response) => {
        if (!response.success || !response.data?.id) {
          throw new Error(response.message || 'Unable to start this coding session.');
        }
        if (!isMounted) return;
        const activeSession = response.data;
        const sessionLanguage = normalizeLanguage(activeSession.language || activeSession.task?.language);
        sessionIdRef.current = activeSession.id;
        setSessionId(activeSession.id);
        setTask(activeSession.task || null);
        setLanguage(sessionLanguage);
        setCode(activeSession.code || '');
        setTimeLeft(activeSession.remaining_seconds || 0);
        setPromptCount(activeSession.prompts_count || 0);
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

  useEffect(() => {
    if (!sessionId) return undefined;

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          submitHandlerRef.current?.(true);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return undefined;

    const timeout = window.setTimeout(() => {
      setDraftSaved(false);
      saveWorkspaceDraftApi(sessionId, { code, language })
        .then(() => setDraftSaved(true))
        .catch((requestError) => setError(getErrorMessage(requestError)));
    }, 700);

    return () => window.clearTimeout(timeout);
  }, [code, language, sessionId]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  };

  const handleAskAi = async (event) => {
    event.preventDefault();
    if (!aiQuestion.trim() || askingAi || !sessionId) return;

    const question = aiQuestion.trim();
    setAiQuestion('');
    setAiChat((messages) => [...messages, { sender: 'user', text: question }]);
    setAskingAi(true);
    setError('');

    try {
      const response = await askAiAssistantApi({
        session_id: sessionId,
        question,
        code_context: code,
        language,
        task_context: task ? `${task.title}\n${task.description}` : '',
        conversation_history: aiChat.slice(-10).map((message) => ({
          role: message.sender === 'user' ? 'user' : 'assistant',
          content: message.text,
        })),
      });
      if (!response.success || !response.answer) {
        throw new Error(response.message || 'The AI assistant returned no answer.');
      }
      setPromptCount(response.prompts_used || promptCount + 1);
      setAiChat((messages) => [...messages, {
        sender: 'ai',
        text: response.answer,
        aiAvailable: response.ai_available !== false,
        notice: response.notice || '',
      }]);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setAiChat((messages) => [...messages, {
        sender: 'ai',
        text: `I couldn't complete that request: ${getErrorMessage(requestError)}`,
        aiAvailable: false,
      }]);
    } finally {
      setAskingAi(false);
    }
  };

  const handleEditorMount = (editor, monaco) => {
    editor.focus();
    const completionProvider = monaco.languages.registerInlineCompletionsProvider(
      { pattern: '**' },
      {
        debounceDelayMs: 1000,
        async provideInlineCompletions(model, position, _context, token) {
          if (!sessionIdRef.current) return { items: [] };
          if (Date.now() - lastSuggestionAtRef.current < 2500) return { items: [] };
          lastSuggestionAtRef.current = Date.now();

          const prefix = model.getValueUntilPosition(position).slice(-5000);
          if (!prefix.trim()) return { items: [] };
          const lastLine = model.getLineCount();
          const suffix = model.getValueInRange(new monaco.Range(
            position.lineNumber,
            position.column,
            lastLine,
            model.getLineMaxColumn(lastLine),
          )).slice(0, 2000);

          try {
            const response = await getCodeCompletionApi({
              session_id: sessionIdRef.current,
              code_prefix: prefix,
              code_suffix: suffix,
              language: model.getLanguageId(),
            });
            if (response.ai_available === false) {
              setInlineAiNotice(response.notice || 'AI inline suggestions are currently unavailable.');
              return { items: [] };
            }
            setInlineAiNotice('');
            if (token.isCancellationRequested || !response.success || !response.suggestion?.trim()) {
              return { items: [] };
            }
            return {
              items: [{
                insertText: response.suggestion,
                range: new monaco.Range(
                  position.lineNumber,
                  position.column,
                  position.lineNumber,
                  position.column,
                ),
              }],
            };
          } catch (requestError) {
            setInlineAiNotice(getErrorMessage(requestError));
            return { items: [] };
          }
        },
        disposeInlineCompletions() {},
      },
    );
    editor.onDidDispose(() => completionProvider.dispose());
  };

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-sm text-slate-500" role="status">
        <span className="flex items-center gap-2"><LoaderCircle size={18} className="animate-spin" /> Starting coding workspace...</span>
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div className="mx-auto max-w-3xl pt-8">
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-5rem)] min-h-[620px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex items-center gap-2 text-sm font-bold text-blue-300">
            <Sparkles size={16} /> SEA.AI Workspace
          </span>
          <select
            aria-label="Programming language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500"
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="php">PHP</option>
            <option value="cpp">C++</option>
            <option value="java">Java</option>
          </select>
          <span className="hidden max-w-sm truncate text-xs text-slate-400 md:inline">{task?.title}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 font-mono text-xs text-slate-200">
            <Clock size={14} /> {formatTime(timeLeft)}
          </span>
          <span className="hidden rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-300 sm:inline">
            AI prompts: {promptCount}
          </span>
          <span className="hidden text-xs text-slate-400 sm:inline">{draftSaved ? 'Draft saved' : 'Saving draft…'}</span>
          <button
            type="button"
            onClick={() => submitSession(false)}
            disabled={submitting}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCircle2 size={14} /> {submitting ? 'Reviewing…' : 'Submit task'}
          </button>
        </div>
      </header>

      {error && (
        <div className="flex items-center gap-2 border-b border-rose-900/50 bg-rose-950/50 px-4 py-2 text-xs text-rose-200" role="alert">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <section className="min-h-0 border-b border-slate-800 lg:col-span-8 lg:border-b-0 lg:border-r" aria-label="Code editor">
          <Editor
            height="100%"
            language={language}
            theme="vs-dark"
            value={code}
            onChange={(value) => setCode(value ?? '')}
            onMount={handleEditorMount}
            options={{
              fontSize: 14,
              minimap: { enabled: true },
              quickSuggestions: true,
              quickSuggestionsDelay: 500,
              inlineSuggest: { enabled: true },
              wordBasedSuggestions: true,
              automaticLayout: true,
              scrollBeyondLastLine: false,
            }}
          />
        </section>

        <aside className="flex min-h-0 flex-col bg-slate-900/70 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Bot size={16} className="text-blue-300" /> AI coding assistant
            </h2>
            <span className={`text-[10px] ${inlineAiNotice ? 'text-amber-300' : 'text-slate-500'}`}>
              {inlineAiNotice ? 'AI suggestions unavailable' : 'AI inline suggestions enabled'}
            </span>
          </div>
          {inlineAiNotice && (
            <p className="border-b border-amber-900/50 bg-amber-950/30 px-4 py-2 text-[11px] leading-relaxed text-amber-200" role="status">
              {inlineAiNotice}
            </p>
          )}
          {task?.description && (
            <div className="max-h-28 overflow-y-auto border-b border-slate-800 px-4 py-3 text-xs leading-relaxed text-slate-400">
              <strong className="mb-1 block text-slate-300">Task</strong>
              {task.description}
            </div>
          )}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs" aria-live="polite">
            {aiChat.length === 0 && (
              <p className="rounded-xl bg-slate-800 p-3 leading-relaxed text-slate-300">
                Ask about your approach, edge cases, or code. Monaco also offers AI inline suggestions as you type.
              </p>
            )}
            {aiChat.map((message, index) => (
              <div
                key={`${message.sender}-${index}`}
                className={`max-w-[90%] whitespace-pre-wrap rounded-xl p-3 leading-relaxed ${
                  message.sender === 'user' ? 'ml-auto bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {message.sender === 'ai' && message.aiAvailable === false && (
                  <strong className="mb-1 block text-amber-300">Fallback guidance · AI unavailable</strong>
                )}
                {message.text}
                {message.notice && <span className="mt-2 block text-[10px] text-amber-200">{message.notice}</span>}
              </div>
            ))}
            {askingAi && <p className="text-slate-400" role="status">AI is thinking…</p>}
          </div>
          <form onSubmit={handleAskAi} className="flex gap-2 border-t border-slate-800 p-3">
            <input
              type="text"
              aria-label="Ask AI assistant"
              placeholder="Ask the AI assistant..."
              value={aiQuestion}
              onChange={(event) => setAiQuestion(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              aria-label="Send question"
              disabled={askingAi || !aiQuestion.trim()}
              className="rounded-lg bg-blue-600 p-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={14} />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
