import { useCallback, useEffect, useState } from 'react'
import { todoListsApi } from '../api/todoLists'
import { ApiError } from '../api/client'
import type { TodoList, TodoListInput } from '../types/todo'

interface UseTodoListsResult {
  todoLists: TodoList[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  createList: (input: TodoListInput) => Promise<void>
  updateList: (id: number, input: TodoListInput) => Promise<void>
  deleteList: (id: number) => Promise<void>
}

function toMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message
  return 'Something went wrong. Please try again.'
}

/**
 * Owns the collection of TodoLists and the CRUD operations against them.
 * Mutations update local state optimistically-after-success to keep the UI
 * snappy without a full refetch.
 */
export function useTodoLists(): UseTodoListsResult {
  const [todoLists, setTodoLists] = useState<TodoList[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setTodoLists(await todoListsApi.list())
    } catch (err) {
      setError(toMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const createList = useCallback(async (input: TodoListInput) => {
    const created = await todoListsApi.create(input)
    setTodoLists((prev) => [...prev, created])
  }, [])

  const updateList = useCallback(async (id: number, input: TodoListInput) => {
    const updated = await todoListsApi.update(id, input)
    setTodoLists((prev) =>
      prev.map((list) =>
        list.id === id ? { ...list, ...updated, name: input.name } : list,
      ),
    )
  }, [])

  const deleteList = useCallback(async (id: number) => {
    await todoListsApi.remove(id)
    setTodoLists((prev) => prev.filter((list) => list.id !== id))
  }, [])

  return { todoLists, loading, error, reload, createList, updateList, deleteList }
}
