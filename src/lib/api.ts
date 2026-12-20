const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  health: () => request<{ status: string }>('/health'),

  dashboard: {
    stats: () => request<any>('/dashboard/stats'),
    uptimeHistory: (days = 14) => request<any>(`/dashboard/uptime-history?days=${days}`),
    recentActivity: () => request<any>('/dashboard/recent-activity'),
  },

  websites: {
    list: () => request<{ websites: any[] }>('/websites'),
    get: (id: string) => request<{ website: any; pages: any[]; recentChecks: any[] }>(`/websites/${id}`),
    create: (data: { name: string; url: string; pages?: { url: string; name: string; type?: string }[] }) =>
      request<{ website: any; pages: any[] }>('/websites', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request<{ website: any }>(`/websites/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) =>
      request<{ deleted: boolean }>(`/websites/${id}`, { method: 'DELETE' }),
    pause: (id: string) =>
      request<any>(`/websites/${id}/monitoring/pause`, { method: 'POST' }),
    resume: (id: string) =>
      request<any>(`/websites/${id}/monitoring/resume`, { method: 'POST' }),
    check: (id: string) =>
      request<{ result: any }>(`/websites/${id}/check`, { method: 'POST' }),
    history: (id: string, days = 7) =>
      request<{ checks: any[] }>(`/websites/${id}/history?days=${days}`),
    addPage: (websiteId: string, data: { url: string; name: string; type?: string }) =>
      request<{ page: any }>(`/websites/${websiteId}/pages`, { method: 'POST', body: JSON.stringify(data) }),
    removePage: (websiteId: string, pageId: string) =>
      request<{ deleted: boolean }>(`/websites/${websiteId}/pages/${pageId}`, { method: 'DELETE' }),
  },

  issues: {
    list: (params?: { status?: string; severity?: string }) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set('status', params.status);
      if (params?.severity) qs.set('severity', params.severity);
      return request<{ issues: any[] }>(`/issues?${qs}`);
    },
    get: (id: string) => request<{ issue: any }>(`/issues/${id}`),
    updateStatus: (id: string, status: string) =>
      request<{ issue: any }>(`/issues/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  },

  alerts: {
    list: (params?: { type?: string; unreadOnly?: boolean }) => {
      const qs = new URLSearchParams();
      if (params?.type) qs.set('type', params.type);
      if (params?.unreadOnly) qs.set('unreadOnly', 'true');
      return request<{ alerts: any[]; unreadCount: number }>(`/alerts?${qs}`);
    },
    markRead: (id: string) =>
      request<any>(`/alerts/${id}/read`, { method: 'PATCH' }),
    markAllRead: () =>
      request<any>('/alerts/mark-all-read', { method: 'POST' }),
  },

  scanner: {
    scan: (url: string) =>
      request<{ overallStatus: string; score: number; checks: any[]; scannedAt: string }>('/scanner', {
        method: 'POST', body: JSON.stringify({ url }),
      }),
  },

  ai: {
    protectionSummary: () => request<any>('/ai/protection-summary'),
    protectionTimeline: (limit = 50) => request<{ events: any[] }>(`/ai/protection-timeline?limit=${limit}`),
    anomalies: (status?: string) => {
      const qs = status ? `?status=${status}` : '';
      return request<{ anomalies: any[] }>(`/ai/anomalies${qs}`);
    },
    updateAnomalyStatus: (id: string, status: string) =>
      request<any>(`/ai/anomalies/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    predictions: () => request<{ predictions: any[] }>('/ai/predictions'),
    updatePredictionStatus: (id: string, status: string) =>
      request<any>(`/ai/predictions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    insights: () => request<{ insights: any[] }>('/ai/insights'),
    updateInsightStatus: (id: string, status: string) =>
      request<any>(`/ai/insights/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    healthScore: (websiteId: string) => request<any>(`/ai/health-scores/${websiteId}`),
    generateInsights: () => request<any>('/ai/generate-insights', { method: 'POST' }),
  },

  automation: {
    rules: () => request<{ rules: any[] }>('/automation/rules'),
    createRule: (data: any) =>
      request<{ rule: any }>('/automation/rules', { method: 'POST', body: JSON.stringify(data) }),
    updateRule: (id: string, data: any) =>
      request<any>(`/automation/rules/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteRule: (id: string) =>
      request<any>(`/automation/rules/${id}`, { method: 'DELETE' }),
    toggleRule: (id: string) =>
      request<{ enabled: boolean }>(`/automation/rules/${id}/toggle`, { method: 'PATCH' }),
    executions: (limit = 50) => request<{ executions: any[] }>(`/automation/executions?limit=${limit}`),
  },
};

export async function isBackendAvailable(): Promise<boolean> {
  try {
    await api.health();
    return true;
  } catch {
    return false;
  }
}
