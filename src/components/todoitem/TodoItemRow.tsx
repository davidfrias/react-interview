import { useState } from 'react'
import { TodoItemForm } from './TodoItemForm'
import type { TodoItem, TodoItemInput } from '../../types/todo'

interface TodoItemRowProps {
  item: TodoItem
  onToggle: (item: TodoItem) => void
  onUpdate: (id: number, input: TodoItemInput) => Promise<void>
  onDelete: (id: number) => Promise<void>
}

/** A single todo item: completion checkbox, description, and edit/delete actions. */
export function TodoItemRow({ item, onToggle, onUpdate, onDelete }: TodoItemRowProps) {
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (editing) {
    return (
      <li className="rounded-lg bg-slate-50 px-3 py-2.5">
        <TodoItemForm
          item={item}
          submitLabel="Save"
          onSubmit={async (input) => {
            await onUpdate(item.id, input)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
  }

  return (
    <li className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-50">
      <input
        type="checkbox"
        checked={item.isCompleted}
        onChange={() => onToggle(item)}
        className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        aria-label={`Mark "${item.name}" as ${item.isCompleted ? 'incomplete' : 'complete'}`}
      />
      <span
        className={`flex-1 text-sm transition-colors ${
          item.isCompleted ? 'text-slate-400 line-through' : 'text-slate-700'
        }`}
      >
        {item.name}
      </span>

      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Edit item"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
        >
          <PencilIcon />
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={async () => {
            setDeleting(true)
            try {
              await onDelete(item.id)
            } catch {
              setDeleting(false)
            }
          }}
          aria-label="Delete item"
          className="rounded-md p-1.5 text-slate-400 hover:bg-red-100 hover:text-red-600 disabled:opacity-50"
        >
          <TrashIcon />
        </button>
      </div>
    </li>
  )
}

function PencilIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793 3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M8.75 1A2.75 2.75 0 006 3.75H4a.75.75 0 000 1.5h.3l.7 9.55A2.75 2.75 0 007.74 18h4.52a2.75 2.75 0 002.74-2.55l.7-9.7h.3a.75.75 0 000-1.5h-2A2.75 2.75 0 0011.25 1h-2.5zM10 3.75A1.25 1.25 0 008.75 5h2.5A1.25 1.25 0 0010 3.75zM8.5 7.75a.75.75 0 011.5 0v5a.75.75 0 01-1.5 0v-5zm3.5 0a.75.75 0 00-1.5 0v5a.75.75 0 001.5 0v-5z"
        clipRule="evenodd"
      />
    </svg>
  )
}
