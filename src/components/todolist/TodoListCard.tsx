import { useState } from 'react'
import { TodoListForm } from './TodoListForm'
import { TodoItemList } from '../todoitem/TodoItemList'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import type { TodoList, TodoListInput } from '../../types/todo'

interface TodoListCardProps {
  list: TodoList
  expanded: boolean
  onToggleExpand: () => void
  onUpdate: (id: number, input: TodoListInput) => Promise<void>
  onDelete: (id: number) => Promise<void>
}

/** A card representing one TodoList with quick actions and an expandable body. */
export function TodoListCard({
  list,
  expanded,
  onToggleExpand,
  onUpdate,
  onDelete,
}: TodoListCardProps) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await onDelete(list.id)
    } catch {
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3 p-5">
        {editing ? (
          <div className="flex-1">
            <TodoListForm
              initialName={list.name}
              submitLabel="Save"
              onSubmit={async (input) => {
                await onUpdate(list.id, input)
                setEditing(false)
              }}
              onCancel={() => setEditing(false)}
            />
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={onToggleExpand}
              className="flex flex-1 items-center gap-3 text-left"
              aria-expanded={expanded}
            >
              <ChevronIcon expanded={expanded} />
              <span className="flex-1">
                <span className="block font-semibold text-slate-900">{list.name}</span>
                <span className="text-xs text-slate-400">
                  {expanded ? 'Click to collapse' : 'Click to view items'}
                </span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label="Edit list"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <PencilIcon />
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label="Delete list"
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <TrashIcon />
              </button>
            </div>
          </>
        )}
      </div>

      {expanded && !editing && (
        <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4">
          <TodoItemList todoListId={list.id} />
        </div>
      )}

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete list?"
        message={`"${list.name}" and all of its items will be permanently removed.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  )
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
        expanded ? 'rotate-90' : ''
      }`}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793 3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M8.75 1A2.75 2.75 0 006 3.75H4a.75.75 0 000 1.5h.3l.7 9.55A2.75 2.75 0 007.74 18h4.52a2.75 2.75 0 002.74-2.55l.7-9.7h.3a.75.75 0 000-1.5h-2A2.75 2.75 0 0011.25 1h-2.5zM10 3.75A1.25 1.25 0 008.75 5h2.5A1.25 1.25 0 0010 3.75zM8.5 7.75a.75.75 0 011.5 0v5a.75.75 0 01-1.5 0v-5zm3.5 0a.75.75 0 00-1.5 0v5a.75.75 0 001.5 0v-5z"
        clipRule="evenodd"
      />
    </svg>
  )
}
