import { useCallback, useEffect, useState } from 'react'
import { todoItemsApi } from '../api/todoItems'
import { ApiError } from '../api/client'
import type { TodoItem, TodoItemInput } from '../types/todo'
import type { CompletedItem } from '../types/TodoCompletion'

interface UseTodoItemsResult {
  items: TodoItem[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  createItem: (input: TodoItemInput) => Promise<void>
  updateItem: (id: number, input: TodoItemInput) => Promise<void>
  toggleItem: (item: TodoItem) => Promise<void>
  deleteItem: (id: number) => Promise<void>
  /** Apply server-streamed completions to the local list (no network call). */
  markCompleted: (completed: CompletedItem[]) => void
}

function toMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message
  return 'Something went wrong. Please try again.'
}

/**
 * Owns the items belonging to a single TodoList. Fetches on mount / when the
 * list id changes, and exposes CRUD + an optimistic toggle for completion.
 */
export function useTodoItems(todoListId: number): UseTodoItemsResult {
  const [items, setItems] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await todoItemsApi.list(todoListId))
    } catch (err) {
      setError(toMessage(err))
    } finally {
      setLoading(false)
    }
  }, [todoListId])

  useEffect(() => {
    void reload()
  }, [reload])

  const createItem = useCallback(
    async (input: TodoItemInput) => {
      const created = await todoItemsApi.create(todoListId, input)
      setItems((prev) => [...prev, created])
    },
    [todoListId],
  )

  const updateItem = useCallback(
    async (id: number, input: TodoItemInput) => {
      const updated = await todoItemsApi.update(todoListId, id, input)
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item)),
      )
    },
    [todoListId],
  )

  /** Optimistically flips `completed`, rolling back if the request fails. */
  const toggleItem = useCallback(
    async (item: TodoItem) => {
      const next = { ...item, isComplete: !item.isComplete }
      setItems((prev) => prev.map((i) => (i.id === item.id ? next : i)))
      try {
        await todoItemsApi.update(todoListId, item.id, {
          name: item.name,
          isComplete: next.isComplete,
        })
      } catch (err) {
        setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)))
        setError(toMessage(err))
      }
    },
    [todoListId],
  )

  const deleteItem = useCallback(
    async (id: number) => {
      await todoItemsApi.remove(todoListId, id)
      setItems((prev) => prev.filter((item) => item.id !== id))
    },
    [todoListId],
  )

  /**
   * Merges completions streamed from the bulk-complete job into local state.
   * The hub reports ids as numbers; coerce defensively and match on item id.
   */
  const markCompleted = useCallback((completed: CompletedItem[]) => {
    if (completed.length === 0) return
    const completedIds = new Set(completed.map((c) => Number(c.id)))
    setItems((prev) =>
      prev.map((item) =>
        completedIds.has(item.id) && !item.isComplete
          ? { ...item, isComplete: true }
          : item,
      ),
    )
  }, [])

  return {
    items,
    loading,
    error,
    reload,
    createItem,
    updateItem,
    toggleItem,
    deleteItem,
    markCompleted,
  }
}
