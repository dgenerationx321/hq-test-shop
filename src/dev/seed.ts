import type { Task } from '../model/types'

export const SEED_COUNT = 10_000

const SHORT = ['Buy milk', 'Call the bank', 'Water plants', 'Book dentist', 'Reply to Sam', 'Pay rent']
const LONG =
  'Draft the quarterly planning document, gather feedback from every team lead, reconcile the ' +
  'conflicting priorities, and circulate a summary before the review meeting on Thursday morning'

/** Deterministic sample tasks: mostly short titles, every 7th long enough to wrap, some done. */
export function makeSeedTasks(count = SEED_COUNT, now = Date.now()): Task[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `seed-${i}`,
    title:
      i % 7 === 3
        ? `${i + 1}. ${LONG}`
        : `${i + 1}. ${SHORT[i % SHORT.length]}`,
    done: i % 5 === 0,
    createdAt: now - i * 1000,
  }))
}
