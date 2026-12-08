import { lazy, Suspense, useState } from 'react'
import { AddForm } from './components/AddForm'
import { FilterBar } from './components/FilterBar'
import TaskList from './components/TaskList'
import { ThemeToggle } from './components/ThemeToggle'
import { Toast } from './components/Toast'
import { selectRemainingCount, selectVisibleTasks } from './model/selectors'
import { TasksProvider, useTaskActions, useTasksState } from './model/store'
import type { Filter } from './model/types'
import './App.css'

// Only referenced behind import.meta.env.DEV, so the production build drops it.
const SeedButton = import.meta.env.DEV ? lazy(() => import('./dev/SeedButton')) : null

function Shell() {
  const { tasks } = useTasksState()
  const { add } = useTaskActions()
  const [filter, setFilter] = useState<Filter>('all')

  return (
    <main className="app">
      <header className="app__header">
        <h1 className="app__title">Tasks</h1>
        <ThemeToggle />
      </header>
      <AddForm onAdd={add} />
      <FilterBar filter={filter} onChange={setFilter} remaining={selectRemainingCount(tasks)} />
      <TaskList tasks={selectVisibleTasks(tasks, filter)} filter={filter} />
      {SeedButton ? (
        <Suspense fallback={null}>
          <SeedButton />
        </Suspense>
      ) : null}
      <Toast />
    </main>
  )
}

export default function App() {
  return (
    <TasksProvider>
      <Shell />
    </TasksProvider>
  )
}
