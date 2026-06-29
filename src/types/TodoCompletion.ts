/**
 * Contracts for the real-time bulk completion feature.
 *
 * These mirror the payloads streamed by the .NET 8 SignalR hub at
 * `/hubs/todo-completion`. The hub processes a bulk-complete job and emits
 * lifecycle events (started → progress* → completed | failed | cancelled).
 */

/** A single item the backend reports as completed during a job. */
export interface CompletedItem {
  id: number
  name: string
  isComplete: boolean
}

/** Emitted once when a bulk-complete job begins. */
export interface JobStarted {
  jobId: string
  totalItems: number
  timestamp: string
}

/** Streamed repeatedly as items are completed. */
export interface ProgressUpdate {
  jobId: string
  completedCount: number
  totalCount: number
  /** 0–100. */
  percentage: number
  itemsPerSecond: number
  estimatedSecondsRemaining: number
  /** The items completed since the job started (cumulative or batched). */
  completedItems: CompletedItem[]
}

/** Emitted once when every item has been completed. */
export interface JobCompleted {
  jobId: string
  totalItems: number
  completedAt: string
  durationSeconds: number
}

/** Emitted if the job aborts before finishing. */
export interface JobFailed {
  jobId: string
  error: string
  timestamp: string
}

/** Emitted if the job is cancelled. */
export interface JobCancelled {
  jobId: string
  cancelledAt: string
}

/** Names of the hub-to-client events, kept in one place to avoid typos. */
export const TodoCompletionEvents = {
  JobStarted: 'JobStarted',
  ProgressUpdate: 'ProgressUpdate',
  JobCompleted: 'JobCompleted',
  JobFailed: 'JobFailed',
  JobCancelled: 'JobCancelled',
} as const
