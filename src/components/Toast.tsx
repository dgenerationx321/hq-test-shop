import { useEffect, useState } from 'react'
import { useTaskActions, useTasksState } from '../model/store'
import './Toast.css'

export const TOAST_DURATION_MS = 5000

/**
 * Undo toast for the most recent delete. The live region is always in the DOM
 * so screen readers announce the message when it appears; the Undo button is a
 * normal tab stop and focus is never moved or trapped.
 */
export function Toast({ duration = TOAST_DURATION_MS }: { duration?: number }) {
  const { lastDeleted } = useTasksState()
  const { restore, clearDeleted } = useTaskActions()
  // Hovering or focusing the toast pauses the countdown (WCAG 2.2.1).
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (lastDeleted === null || paused) return
    const timer = setTimeout(clearDeleted, duration)
    return () => clearTimeout(timer)
  }, [lastDeleted, paused, duration, clearDeleted])

  return (
    <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
      {lastDeleted === null ? null : (
        <div
          className="toast"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <span className="toast__message">Task deleted</span>
          <button type="button" className="toast__undo" onClick={restore}>
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
