import { useState, type FormEvent } from 'react'
import { Button } from '../ui/Button'
import type { TodoListInput } from '../../types/todo'

interface TodoListFormProps {
  initialName?: string
  submitLabel?: string
  autoFocus?: boolean
  onSubmit: (input: TodoListInput) => Promise<void>
  onCancel: () => void
}

/** Inline form for creating or editing a TodoList's name. */
export function TodoListForm({
  initialName = '',
  submitLabel = 'Save',
  autoFocus = true,
  onSubmit,
  onCancel,
}: TodoListFormProps) {
  const [name, setName] = useState(initialName)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Please enter a name.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({ name: trimmed })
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
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="List name"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
        />
        <div className="flex gap-2">
          <Button type="submit" loading={submitting}>
            {submitLabel}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        </div>
      </div>
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </form>
  )
}
