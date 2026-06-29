import { api } from './client'
import type { TodoList, TodoListInput } from '../types/todo'

/** Endpoints under /api/todolists. */
export const todoListsApi = {
  list: () => api.get<TodoList[]>('/api/todolists'),

  get: (id: number) => api.get<TodoList>(`/api/todolists/${id}`),

  create: (input: TodoListInput) =>
    api.post<TodoList>('/api/todolists', input),

  update: (id: number, input: TodoListInput) =>
    api.put<TodoList>(`/api/todolists/${id}`, input),

  remove: (id: number) => api.delete<void>(`/api/todolists/${id}`),
}
