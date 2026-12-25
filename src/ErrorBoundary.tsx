import { Component, type ReactNode } from 'react'
import { loadBoards } from './storage/database.ts'
import { exportBoards } from './storage/file.ts'
import { Button } from './ui/controls.tsx'

/** The last resort: whatever broke, the boards can still be saved as a file. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  #save = async () => {
    exportBoards(await loadBoards(), 'all boards')
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="mx-auto max-w-xl p-6">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="my-3">Your boards are still stored in this browser. Save them as a file to be safe, then reload the page.</p>
        <div className="flex gap-2">
          <Button onClick={() => void this.#save()}>Save all boards as a file</Button>
          <Button look="primary" onClick={() => { window.location.hash = '#/'; window.location.reload() }}>Reload</Button>
        </div>
        <pre className="mt-6 overflow-x-auto rounded border border-line bg-surface p-3 text-sm">{this.state.error.message}</pre>
      </main>
    )
  }
}
