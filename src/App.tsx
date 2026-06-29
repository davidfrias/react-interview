import { useState } from 'react'
import { useTodoLists } from './hooks/useTodoLists'
import { TodoListCard } from './components/todolist/TodoListCard'
import { TodoListForm } from './components/todolist/TodoListForm'
import { Spinner } from './components/ui/Spinner'
import { ErrorBanner } from './components/ui/ErrorBanner'
import { Button } from './components/ui/Button'

function App() {
  const { todoLists, loading, error, reload, createList, updateList, deleteList } =
    useTodoLists()
  const [creating, setCreating] = useState(false)
  // Only one list is expanded at a time for a focused, accordion-style view.
  const [expandedId, setExpandedId] = useState<number | null>(null)

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <CheckIcon />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Todo Lists
              </h1>
              <p className="text-xs text-slate-400">Organize everything you need to do</p>
            </div>
          </div>
          {!creating && (
            <Button onClick={() => setCreating(true)}>
              <PlusIcon />
              <span className="hidden sm:inline">New list</span>
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {creating && (
          <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">
              Create a new list
            </h2>
            <TodoListForm
              submitLabel="Create"
              onSubmit={async (input) => {
                await createList(input)
                setCreating(false)
              }}
              onCancel={() => setCreating(false)}
            />
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-slate-500">
            <Spinner className="h-8 w-8" />
            <p className="text-sm">Loading your lists…</p>
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={() => void reload()} />
        ) : todoLists.length === 0 ? (
          <EmptyState onCreate={() => setCreating(true)} hidden={creating} />
        ) : (
          <div className="flex flex-col gap-4">
            {todoLists.map((list) => (
              <TodoListCard
                key={list.id}
                list={list}
                expanded={expandedId === list.id}
                onToggleExpand={() =>
                  setExpandedId((id) => (id === list.id ? null : list.id))
                }
                onUpdate={updateList}
                onDelete={async (id) => {
                  await deleteList(id)
                  setExpandedId((current) => (current === id ? null : current))
                }}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function EmptyState({ onCreate, hidden }: { onCreate: () => void; hidden: boolean }) {
  if (hidden) return null
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
        <ClipboardIcon />
      </div>
      <div>
        <h2 className="font-semibold text-slate-800">No lists yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          Create your first todo list to get started.
        </p>
      </div>
      <Button onClick={onCreate}>
        <PlusIcon />
        New list
      </Button>
    </div>
  )
}

function CheckIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0l-3.5-3.5a1 1 0 111.4-1.4l2.8 2.79 6.8-6.79a1 1 0 011.4 0z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" />
    </svg>
  )
}

function ClipboardIcon() {
  return (
    <svg className="h-7 w-7" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M8 2a2 2 0 00-2 2H5a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2h-1a2 2 0 00-2-2H8zm0 2h4v1H8V4z" />
    </svg>
  )
}

export default App
