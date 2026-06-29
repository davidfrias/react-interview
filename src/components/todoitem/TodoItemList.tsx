import { useState } from 'react'
import { useTodoItems } from '../../hooks/useTodoItems'
import { TodoItemRow } from './TodoItemRow'
import { TodoItemForm } from './TodoItemForm'
import { Spinner } from '../ui/Spinner'
import { ErrorBanner } from '../ui/ErrorBanner'
import { Button } from '../ui/Button'
import { BulkCompletionProgress } from '../BulkCompletionProgress'

interface TodoItemListProps {
  todoListId: number
}

/** The expanded body of a TodoList: its items plus an inline "add item" form. */
export function TodoItemList({ todoListId }: TodoItemListProps) {
  const {
    items,
    loading,
    error,
    reload,
    createItem,
    updateItem,
    toggleItem,
    deleteItem,
    markCompleted,
  } = useTodoItems(todoListId)
  const [adding, setAdding] = useState(false)

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
        <Spinner />
        Loading items…
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-4">
        <ErrorBanner message={error} onRetry={() => void reload()} />
      </div>
    )
  }

  const completed = items.filter((i) => i.isComplete).length
  const remaining = items.length - completed

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">
          No items yet. Add your first one below.
        </p>
      ) : (
        <>
          {remaining > 0 && (
            <BulkCompletionProgress
              todoListId={String(todoListId)}
              onItemsCompleted={markCompleted}
            />
          )}
          <ul className="-mx-1 flex flex-col divide-y divide-slate-100">
            {items.map((item) => (
              <TodoItemRow
                key={item.id}
                item={item}
                onToggle={toggleItem}
                onUpdate={updateItem}
                onDelete={deleteItem}
              />
            ))}
          </ul>
          <p className="px-1 text-xs text-slate-400">
            {remaining === 0
              ? `All done! 🎉 ${completed} of ${items.length} completed`
              : `${completed} of ${items.length} completed`}
          </p>
        </>
      )}

      <div className="border-t border-slate-100 pt-3">
        {adding ? (
          <TodoItemForm
            onSubmit={async (input) => {
              await createItem(input)
              setAdding(false)
            }}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAdding(true)}
            className="w-full"
          >
            <PlusIcon />
            Add item
          </Button>
        )}
      </div>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" />
    </svg>
  )
}
