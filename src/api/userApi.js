import api from './axios';

const dashboardCache = new Map();
const pendingRequests = new Map();
const DASHBOARD_CACHE_TTL = 30_000;
const CACHE_STORAGE_PREFIX = 'sea-ai-dashboard:';
let cacheVersion = 0;

const readCachedEntry = (key) => {
  const memoryEntry = dashboardCache.get(key);
  if (memoryEntry) {
    if (memoryEntry.expiresAt > Date.now()) return memoryEntry;
    dashboardCache.delete(key);
  }

  try {
    const serializedEntry = sessionStorage.getItem(`${CACHE_STORAGE_PREFIX}${key}`);
    if (!serializedEntry) return undefined;

    const entry = JSON.parse(serializedEntry);
    if (entry.expiresAt <= Date.now()) {
      sessionStorage.removeItem(`${CACHE_STORAGE_PREFIX}${key}`);
      return undefined;
    }

    dashboardCache.set(key, entry);
    return entry;
  } catch (error) {
    try {
      sessionStorage.removeItem(`${CACHE_STORAGE_PREFIX}${key}`);
    } catch (storageError) {
      console.warn('Could not remove unreadable dashboard cache:', storageError);
    }
    console.warn('Could not read cached dashboard data:', error);
    return undefined;
  }
};

const writeCachedEntry = (key, entry) => {
  dashboardCache.set(key, entry);
  try {
    sessionStorage.setItem(`${CACHE_STORAGE_PREFIX}${key}`, JSON.stringify(entry));
  } catch (error) {
    console.warn('Could not persist cached dashboard data for this tab:', error);
  }
};

const getCachedRequest = (key, request, ttl = DASHBOARD_CACHE_TTL) => {
  const cached = readCachedEntry(key);
  if (cached) return Promise.resolve(cached.data);

  const pending = pendingRequests.get(key);
  if (pending) return pending;

  const requestVersion = cacheVersion;
  let requestPromise;
  requestPromise = request()
    .then((data) => {
      if (requestVersion === cacheVersion) {
        writeCachedEntry(key, { data, expiresAt: Date.now() + ttl });
      }
      return data;
    })
    .finally(() => {
      if (pendingRequests.get(key) === requestPromise) {
        pendingRequests.delete(key);
      }
    });

  pendingRequests.set(key, requestPromise);
  return requestPromise;
};

const invalidateDashboardCache = (...keys) => {
  cacheVersion += 1;
  for (const cacheKey of dashboardCache.keys()) {
    if (keys.some((key) => key.endsWith(':') ? cacheKey.startsWith(key) : cacheKey === key)) {
      dashboardCache.delete(cacheKey);
    }
  }
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const storageKey = sessionStorage.key(index);
      if (
        storageKey?.startsWith(CACHE_STORAGE_PREFIX)
        && keys.some((key) => key.endsWith(':')
          ? storageKey.startsWith(`${CACHE_STORAGE_PREFIX}${key}`)
          : storageKey === `${CACHE_STORAGE_PREFIX}${key}`)
      ) {
        sessionStorage.removeItem(storageKey);
      }
    }
  } catch (error) {
    console.warn('Could not clear cached dashboard data:', error);
  }
  pendingRequests.clear();
};

export const clearDashboardCache = () => {
  cacheVersion += 1;
  dashboardCache.clear();
  pendingRequests.clear();
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const storageKey = sessionStorage.key(index);
      if (storageKey?.startsWith(CACHE_STORAGE_PREFIX)) {
        sessionStorage.removeItem(storageKey);
      }
    }
  } catch (error) {
    console.warn('Could not clear cached dashboard data:', error);
  }
};

export const getCachedDashboardData = (key) => {
  return readCachedEntry(key)?.data;
};

const getUserListCacheKey = (roleFilter = '', search = '') => (
  `admin-users:${JSON.stringify([roleFilter, search])}`
);

export const getUserApi = async (roleFilter = '', search = '') => {
  return getCachedRequest(getUserListCacheKey(roleFilter, search), async () => {
    const response = await api.get('/admin/users', {
      params: {
        ...(roleFilter && { role: roleFilter }),
        ...(search && { search }),
      },
    });
    return response.data;
  });
};

export const getCachedUserList = (roleFilter = '', search = '') => {
  return getCachedDashboardData(getUserListCacheKey(roleFilter, search));
};

export const createUserApi = async (userData) => {
  const response = await api.post('/admin/users', userData);
  invalidateDashboardCache('admin-users:', 'team-developers', 'admin-team-analytics');
  return response.data;
};

export const updateUserApi = async (userId, userData) => {
  const response = await api.put(`/admin/users/${userId}`, userData);
  invalidateDashboardCache('admin-users:', 'team-developers', 'admin-team-analytics');
  return response.data;
};

export const getTeamDevelopersApi = async () => {
  return getCachedRequest('team-developers', async () => {
    const response = await api.get('/tl/developers');
    return response.data;
  });
};

export const getDeveloperProfileApi = async (devId) => {
  const response = await api.get(`/tl/developers/${devId}`);
  return response.data;
};

export const getTeamAnalyticsApi = async () => {
  return getCachedRequest('admin-team-analytics', async () => {
    const response = await api.get('/admin/analytics/overview');
    return response.data;
  });
};

export const getTeamTasksApi = async () => {
  return getCachedRequest('team-tasks', async () => {
    const response = await api.get('/tl/tasks');
    return response.data;
  });
};

export const getTeamTaskApi = async (taskId) => {
  const response = await api.get(`/tl/tasks/${taskId}`);
  return response.data;
};

export const createTeamTaskApi = async (task) => {
  const response = await api.post('/tl/tasks', task);
  invalidateDashboardCache('team-tasks');
  return response.data;
};

export const updateTeamTaskApi = async (taskId, task) => {
  const response = await api.put(`/tl/tasks/${taskId}`, task);
  invalidateDashboardCache('team-tasks');
  return response.data;
};

export const getTeamAssignmentsApi = async () => {
  return getCachedRequest('team-assignments', async () => {
    const response = await api.get('/tl/assignments');
    return response.data;
  });
};

export const createTeamAssignmentApi = async (assignment) => {
  const response = await api.post('/tl/assignments', assignment);
  invalidateDashboardCache('team-assignments', 'team-tasks');
  return response.data;
};

export const updateTeamAssignmentApi = async (assignmentId, assignment) => {
  const response = await api.put(`/tl/assignments/${assignmentId}/status`, assignment);
  invalidateDashboardCache('team-assignments');
  return response.data;
};

export const getDeveloperTaskApi = async (assignmentId) => {
  const response = await api.get(`/developer/my-tasks/${assignmentId}`);
  return response.data;
};

export const updateDeveloperTaskStatusApi = async (assignmentId, status) => {
  const response = await api.put(`/developer/my-tasks/${assignmentId}/status`, { status });
  invalidateDashboardCache('team-assignments');
  return response.data;
};