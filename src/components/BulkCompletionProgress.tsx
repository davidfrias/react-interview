import { useCallback, useEffect, useRef, useState } from 'react'
import { intervalToDuration } from 'date-fns'
import { useSignalR } from '../hooks/useSignalR'
import { todoItemsApi } from '../api/todoItems'
import { ApiError } from '../api/client'
import { Button } from './ui/Button'
import { Spinner } from './ui/Spinner'
import {
  TodoCompletionEvents,
  type CompletedItem,
  type JobCompleted,
  type JobFailed,
  type JobStarted,
  type ProgressUpdate,
} from '../types/TodoCompletion'
import type { SignalRState } from '../hooks/useSignalR'

const HUB_URL = '/hubs/todo-completion'

/** How long the success state lingers before the UI resets to idle. */
const SUCCESS_RESET_MS = 5000

type Phase = 'idle' | 'starting' | 'processing' | 'success' | 'error'

interface BulkCompletionProgressProps {
  /** The todo list whose items should be bulk-completed. */
  todoListId: string
  /** Called for every progress batch with the items the server just completed. */
  onItemsCompleted?: (items: CompletedItem[]) => void
  /** Called once the whole job finishes successfully. */
  onJobCompleted?: (jobId: string, totalCompleted: number) => void
}

/**
 * Formats a number of seconds as a short, human-readable duration:
 * `"4 seconds"` under a minute, otherwise `"2m 15s"` (or `"1h 2m 15s"`).
 */
function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`

  const d = intervalToDuration({ start: 0, end: seconds * 1000 })
  const parts: string[] = []
  if (d.hours) parts.push(`${d.hours}h`)
  parts.push(`${d.minutes ?? 0}m`)
  parts.push(`${d.seconds ?? 0}s`)
  return parts.join(' ')
}

/**
 * Drives a server-side bulk completion job and renders live progress.
 *
 * Connects to the SignalR hub, joins the list's group, and streams progress
 * updates into a progress panel while forwarding completed items to the parent
 * so the todo list can update in real time.
 */
export function BulkCompletionProgress({
  todoListId,
  onItemsCompleted,
  onJobCompleted,
}: BulkCompletionProgressProps) {
  const { connectionState, isConnected, connect, joinGroup, on, off } =
    useSignalR(HUB_URL)

  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState<ProgressUpdate | null>(null)
  const [result, setResult] = useState<JobCompleted | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Correlates streamed events with the job we started. Adopted from incoming
  // events too, so a page refresh mid-job can pick the stream back up.
  const jobIdRef = useRef<string | null>(null)

  // Latest callbacks held in refs so the event subscription effect doesn't need
  // to re-run (and re-subscribe) every render.
  const onItemsCompletedRef = useRef(onItemsCompleted)
  const onJobCompletedRef = useRef(onJobCompleted)
  useEffect(() => {
    onItemsCompletedRef.current = onItemsCompleted
    onJobCompletedRef.current = onJobCompleted
  })

  // Debounce rapid progress frames to one paint per animation frame.
  const pendingProgressRef = useRef<ProgressUpdate | null>(null)
  const rafRef = useRef<number | null>(null)
  const flushProgress = useCallback(() => {
    rafRef.current = null
    if (pendingProgressRef.current) setProgress(pendingProgressRef.current)
  }, [])
  const scheduleProgress = useCallback(
    (update: ProgressUpdate) => {
      pendingProgressRef.current = update
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flushProgress)
      }
    },
    [flushProgress],
  )

  // Connect and join this list's group on mount / when the list changes.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        await connect()
        if (!cancelled) await joinGroup(`${todoListId}`)
      } catch {
        // Surfaced via the connection indicator; the job can still be retried.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [todoListId, connect, joinGroup])

  // Subscribe to hub events once per connection.
  useEffect(() => {
    const belongsToJob = (jobId: string) =>
      jobIdRef.current === null || jobIdRef.current === jobId

    const handleStarted = (e: JobStarted) => {
      if (!belongsToJob(e.jobId)) return
      jobIdRef.current = e.jobId
      setErrorMsg(null)
      setResult(null)
      setPhase('processing')
    }

    const handleProgress = (e: ProgressUpdate) => {
      if (!belongsToJob(e.jobId)) return
      jobIdRef.current = e.jobId
      // Real-time item updates: forward immediately, don't wait on the paint.
      if (e.completedItems?.length) onItemsCompletedRef.current?.(e.completedItems)
      setPhase((p) => (p === 'success' ? p : 'processing'))
      scheduleProgress(e)
    }

    const handleCompleted = (e: JobCompleted) => {
      if (!belongsToJob(e.jobId)) return
      setResult(e)
      setPhase('success')
      onJobCompletedRef.current?.(e.jobId, e.totalItems)
      jobIdRef.current = null
    }

    const handleFailed = (e: JobFailed) => {
      if (!belongsToJob(e.jobId)) return
      setErrorMsg(e.error || 'The bulk completion job failed.')
      setPhase('error')
      jobIdRef.current = null
    }

    const handleCancelled = () => {
      setPhase('idle')
      setProgress(null)
      jobIdRef.current = null
    }

    on(TodoCompletionEvents.JobStarted, handleStarted)
    on(TodoCompletionEvents.ProgressUpdate, handleProgress)
    on(TodoCompletionEvents.JobCompleted, handleCompleted)
    on(TodoCompletionEvents.JobFailed, handleFailed)
    on(TodoCompletionEvents.JobCancelled, handleCancelled)

    return () => {
      off(TodoCompletionEvents.JobStarted, handleStarted)
      off(TodoCompletionEvents.ProgressUpdate, handleProgress)
      off(TodoCompletionEvents.JobCompleted, handleCompleted)
      off(TodoCompletionEvents.JobFailed, handleFailed)
      off(TodoCompletionEvents.JobCancelled, handleCancelled)
    }
  }, [on, off, scheduleProgress])

  // Auto-reset back to idle a few seconds after a successful run.
  useEffect(() => {
    if (phase !== 'success') return
    const t = setTimeout(() => {
      setPhase('idle')
      setProgress(null)
      setResult(null)
    }, SUCCESS_RESET_MS)
    return () => clearTimeout(t)
  }, [phase])

  // Cancel any pending animation frame on unmount.
  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const isBusy = phase === 'starting' || phase === 'processing'

  const handleStart = useCallback(async () => {
    if (isBusy) return // No duplicate submissions while a job is running.

    setPhase('starting')
    setErrorMsg(null)
    setProgress(null)
    setResult(null)
    try {
      // Make sure we're connected and listening before kicking off the job.
      await connect()
      await joinGroup(`${todoListId}`)
      const { jobId } = await todoItemsApi.bulkComplete(Number(todoListId))
      jobIdRef.current = jobId
      setPhase('processing')
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not start bulk completion. Please try again.'
      setErrorMsg(message)
      setPhase('error')
    }
  }, [isBusy, connect, joinGroup, todoListId])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="primary"
          size="sm"
          loading={isBusy}
          disabled={isBusy}
          onClick={() => void handleStart()}
        >
          {buttonLabel(phase)}
        </Button>
        <ConnectionIndicator state={connectionState} />
      </div>

      {(isBusy || phase === 'success' || phase === 'error') && (
        <ProgressPanel
          phase={phase}
          progress={progress}
          result={result}
          errorMsg={errorMsg}
          isConnected={isConnected}
          onRetry={() => void handleStart()}
        />
      )}
    </div>
  )
}

function buttonLabel(phase: Phase): string {
  switch (phase) {
    case 'starting':
    case 'processing':
      return 'Processing…'
    case 'success':
      return '✓ Completed!'
    default:
      return 'Complete All Items'
  }
}

interface ProgressPanelProps {
  phase: Phase
  progress: ProgressUpdate | null
  result: JobCompleted | null
  errorMsg: string | null
  isConnected: boolean
  onRetry: () => void
}

/** The expandable panel with the progress bar, stats, and result/error states. */
function ProgressPanel({
  phase,
  progress,
  result,
  errorMsg,
  isConnected,
  onRetry,
}: ProgressPanelProps) {
  const isError = phase === 'error'
  const isSuccess = phase === 'success'
  const pct = isSuccess ? 100 : Math.round(progress?.percentage ?? 0)

  const barColor = isError
    ? 'bg-red-500'
    : isSuccess
      ? 'bg-green-500'
      : 'bg-brand-600'

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2">
        <StatusIcon phase={phase} />
        <span className="text-sm font-medium text-slate-700">
          {isError
            ? 'Bulk completion failed'
            : isSuccess
              ? 'All done!'
              : 'Completing items…'}
        </span>
      </div>

      {isError ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-red-700">{errorMsg}</p>
          <Button variant="danger" size="sm" onClick={onRetry} className="self-start">
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* Progress bar with the percentage rendered inside. */}
          <div
            className="relative h-6 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ease-out ${barColor}`}
              style={{ width: `${pct}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-slate-700 mix-blend-luminosity">
              {pct}%
            </span>
          </div>

          {isSuccess && result ? (
            <p className="mt-3 text-sm font-medium text-green-700">
              ✓ All {result.totalItems} items completed in{' '}
              {formatDuration(result.durationSeconds)}!
            </p>
          ) : (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
              <Stat
                label="Completed"
                value={`${progress?.completedCount ?? 0} / ${progress?.totalCount ?? 0}`}
              />
              <Stat
                label="Speed"
                value={`${(progress?.itemsPerSecond ?? 0).toFixed(1)} items/sec`}
              />
              <Stat
                label="ETA"
                value={
                  progress
                    ? formatDuration(progress.estimatedSecondsRemaining)
                    : '—'
                }
              />
              <Stat
                label="Connection"
                value={isConnected ? 'Live' : 'Reconnecting…'}
              />
            </dl>
          )}
        </>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="font-medium text-slate-700">{value}</dd>
    </div>
  )
}

function StatusIcon({ phase }: { phase: Phase }) {
  if (phase === 'success') {
    return (
      <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.3 3.29 6.8-6.79a1 1 0 011.4 0z" clipRule="evenodd" />
      </svg>
    )
  }
  if (phase === 'error') {
    return (
      <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.7 7.3a1 1 0 00-1.4 1.4L8.58 10l-1.3 1.3a1 1 0 101.42 1.4L10 11.42l1.3 1.3a1 1 0 001.4-1.42L11.42 10l1.3-1.3a1 1 0 00-1.42-1.4L10 8.58l-1.3-1.3z" clipRule="evenodd" />
      </svg>
    )
  }
  return <Spinner className="h-5 w-5" />
}

/** Small badge reflecting the live SignalR connection state. */
function ConnectionIndicator({ state }: { state: SignalRState }) {
  const config: Record<SignalRState, { color: string; label: string }> = {
    Connected: { color: 'bg-green-500', label: 'Connected' },
    Connecting: { color: 'bg-amber-400', label: 'Connecting…' },
    Reconnecting: { color: 'bg-amber-400', label: 'Reconnecting…' },
    Disconnected: { color: 'bg-slate-300', label: 'Offline' },
  }
  const { color, label } = config[state]
  const pulse = state === 'Connecting' || state === 'Reconnecting'

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
      <span className={`h-2 w-2 rounded-full ${color} ${pulse ? 'animate-pulse' : ''}`} />
      {label}
    </span>
  )
}
