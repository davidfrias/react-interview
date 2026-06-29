import { useState, type FormEvent } from 'react'
import { Button } from '../ui/Button'
import type { TodoItem, TodoItemInput } from '../../types/todo'

interface TodoItemFormProps {
  /** When provided, the form edits an existing item; otherwise it creates one. */
  item?: TodoItem
  submitLabel?: string
  autoFocus?: boolean
  onSubmit: (input: TodoItemInput) => Promise<void>
  onCancel: () => void
}

/** Inline form for creating or editing a TodoItem. */
export function TodoItemForm({
  item,
  submitLabel = 'Add',
  autoFocus = true,
  onSubmit,
  onCancel,
}: TodoItemFormProps) {
  const [description, setDescription] = useState(item?.name ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = description.trim()
    if (!trimmed) {
      setError('Please enter a description.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({ name: trimmed, isCompleted: item?.isCompleted   ?? false })
    } catch {
      setError('Could not save. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          autoFocus={autoFocus}
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What needs to be done?"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
        />
        <div className="flex gap-2">
          <Button type="submit" size="sm" loading={submitting}>
            {submitLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </Button>
        </div>
      </div>
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </form>
  )
}
