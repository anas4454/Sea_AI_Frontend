import api from './axios';

const timerActionQueues = new Map();

const queueTimerAction = (assignmentId, action) => {
  const queueKey = String(assignmentId);
  const previousAction = timerActionQueues.get(queueKey) || Promise.resolve();
  const currentAction = previousAction.catch(() => {}).then(action);
  timerActionQueues.set(queueKey, currentAction);
  currentAction.then(
    () => {
      if (timerActionQueues.get(queueKey) === currentAction) timerActionQueues.delete(queueKey);
    },
    () => {
      if (timerActionQueues.get(queueKey) === currentAction) timerActionQueues.delete(queueKey);
    },
  );

  return currentAction;
};

export const getDeveloperTasksApi = async () => {
  const response = await api.get('/developer/my-tasks');
  return response.data;
};

export const startWorkspaceSessionApi = async (payload) => {
  return queueTimerAction(payload.assignment_id, async () => {
    const response = await api.post('/developer/workspace/start', JSON.stringify(payload));
    return response.data;
  });
};

export const saveWorkspaceDraftApi = async (sessionId, payload) => {
  const response = await api.put(`/developer/workspace/session/${sessionId}/draft`, JSON.stringify(payload));
  return response.data;
};

export const submitSessionApi = async (payload) => {
  const response = await api.post('/developer/workspace/submit', JSON.stringify(payload));
  return response.data;
};

export const pauseWorkspaceSessionApi = async (sessionId, payload, assignmentId) => {
  return queueTimerAction(assignmentId, async () => {
    const response = await api.post(`/developer/workspace/session/${sessionId}/pause`, JSON.stringify(payload));
    return response.data;
  });
};

export const resumeWorkspaceSessionApi = async (sessionId, assignmentId) => {
  return queueTimerAction(assignmentId, async () => {
    const response = await api.post(`/developer/workspace/session/${sessionId}/resume`, JSON.stringify({}));
    return response.data;
  });
};

export const getSessionResultApi = async (sessionId) => {
  const response = await api.get(`/developer/workspace/session/${sessionId}`);
  return response.data;
};

export const askAiAssistantApi = async (payload) => {
  const response = await api.post('/developer/ai/ask', JSON.stringify(payload));
  return response.data;
};

export const getCodeCompletionApi = async (payload) => {
  const response = await api.post('/developer/ai/complete', JSON.stringify(payload));
  return response.data;
};