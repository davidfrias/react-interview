import { api } from './client'
import type { TodoItem, TodoItemInput } from '../types/todo'

/** Endpoints under /api/todolists/{todoId}/items. */
export const todoItemsApi = {
  list: (todoListId: number) =>
    api.get<TodoItem[]>(`/api/todolists/${todoListId}/items`),

  get: (todoListId: number, id: number) =>
    api.get<TodoItem>(`/api/todolists/${todoListId}/items/${id}`),

  create: (todoListId: number, input: TodoItemInput) =>
    api.post<TodoItem>(`/api/todolists/${todoListId}/items`, input),

  update: (todoListId: number, id: number, input: TodoItemInput) =>
    api.put<TodoItem>(`/api/todolists/${todoListId}/items/${id}`, input),

  remove: (todoListId: number, id: number) =>
    api.delete<void>(`/api/todolists/${todoListId}/items/${id}`),
}
