import { useState } from 'react'
import { AddForm } from './components/AddForm'
import { FilterBar } from './components/FilterBar'
import { ThemeToggle } from './components/ThemeToggle'
import { selectRemainingCount } from './model/selectors'
import { TasksProvider, useTaskActions, useTasksState } from './model/store'
import type { Filter } from './model/types'
import './App.css'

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
