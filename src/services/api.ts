import {
  AuthUser,
  Category,
  HomeResponse,
  NoteRecord,
  SankalpOverviewResponse,
  SankalpRecord,
  Subcategory,
  TaskRecord,
  TrackResponse,
} from '../types';

const TOKEN_STORAGE_KEY = 'sankalp_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    if (
      res.status === 401 &&
      !url.startsWith('/api/auth/login') &&
      !url.startsWith('/api/auth/register')
    ) {
      setStoredToken(null);
      window.dispatchEvent(new Event('sankalp:unauthorized'));
    }
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  // Auth
  login(payload: { email: string; password: string }) {
    return request<{ user: AuthUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  register(payload: { name: string; email: string; password: string }) {
    return request<{ user: AuthUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getMe() {
    return request<{ user: AuthUser }>('/api/auth/me');
  },
  updateProfile(payload: {
    name?: string;
    current_password?: string;
    new_password?: string;
  }) {
    return request<{ user: AuthUser; token: string }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  getHome(date?: string) {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request<HomeResponse>(`/api/home${qs}`);
  },

  toggleCompletion(payload: {
    type: 'TASK' | 'SUBTASK';
    id: number;
    done: boolean;
    date?: string;
  }) {
    return request<{ type: 'TASK' | 'SUBTASK'; id: number; date: string; done: boolean }>(
      '/api/completions/toggle',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  getTrack(params: {
    days?: 7 | 30;
    sankalp_id?: number | null;
    task_id?: number | null;
    subtask_id?: number | null;
  }) {
    const qs = new URLSearchParams();
    qs.set('days', String(params.days || 7));
    if (params.sankalp_id) qs.set('sankalp_id', String(params.sankalp_id));
    if (params.task_id) qs.set('task_id', String(params.task_id));
    if (params.subtask_id) qs.set('subtask_id', String(params.subtask_id));
    return request<TrackResponse>(`/api/track?${qs.toString()}`);
  },

  // Categories & Subcategories
  getCategories() {
    return request<{ categories: Category[]; subcategories: Subcategory[] }>('/api/categories');
  },
  createCategory(title: string) {
    return request<{ category: Category }>('/api/categories', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },
  updateCategory(id: number, title: string) {
    return request<{ category: Category }>(`/api/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
  },
  deleteCategory(id: number) {
    return request<{ deleted: boolean }>(`/api/categories/${id}`, { method: 'DELETE' });
  },
  createSubcategory(categoryId: number, title: string) {
    return request<{ subcategory: Subcategory }>(`/api/categories/${categoryId}/subcategories`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },
  updateSubcategory(subId: number, title: string) {
    return request<{ subcategory: Subcategory }>(`/api/categories/subcategories/${subId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
  },
  deleteSubcategory(subId: number) {
    return request<{ deleted: boolean }>(`/api/categories/subcategories/${subId}`, {
      method: 'DELETE',
    });
  },

  // Sankalps
  getSankalpsOverview() {
    return request<SankalpOverviewResponse>('/api/sankalps/overview');
  },
  getSankalps() {
    return request<{ sankalps: SankalpRecord[] }>('/api/sankalps');
  },
  createSankalp(payload: { title: string }) {
    return request<{ sankalp: SankalpRecord }>('/api/sankalps', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateSankalp(
    id: number,
    payload: Partial<{
      title: string;
      status: 'ACTIVE' | 'RETIRED';
    }>
  ) {
    return request<{ sankalp: SankalpRecord }>(`/api/sankalps/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteSankalp(id: number) {
    return request<{ deleted: boolean }>(`/api/sankalps/${id}`, { method: 'DELETE' });
  },

  // Tasks
  getTasks() {
    return request<{ tasks: TaskRecord[] }>('/api/tasks');
  },
  createTask(payload: { title: string; sankalp_id: number }) {
    return request<{ task: TaskRecord }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateTask(
    id: number,
    payload: Partial<{
      title: string;
      sankalp_id: number;
      status: 'ACTIVE' | 'RETIRED';
    }>
  ) {
    return request<{ task: TaskRecord }>(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteTask(id: number) {
    return request<{ deleted: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' });
  },

  // Subtasks
  createSubtask(taskId: number, title: string) {
    return request('/api/subtasks', {
      method: 'POST',
      body: JSON.stringify({ task_id: taskId, title }),
    });
  },
  updateSubtask(id: number, title: string) {
    return request(`/api/subtasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
  },
  deleteSubtask(id: number) {
    return request(`/api/subtasks/${id}`, { method: 'DELETE' });
  },

  // Notes
  getNotes() {
    return request<{ notes: NoteRecord[] }>('/api/notes');
  },
  createNote(payload: {
    title: string;
    content: string;
    category_id?: number | null;
    subcategory_id?: number | null;
  }) {
    return request<{ note: NoteRecord }>('/api/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateNote(
    id: number,
    payload: Partial<{
      title: string;
      content: string;
      category_id: number | null;
      subcategory_id: number | null;
    }>
  ) {
    return request<{ note: NoteRecord }>(`/api/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteNote(id: number) {
    return request<{ deleted: boolean }>(`/api/notes/${id}`, { method: 'DELETE' });
  },
};
