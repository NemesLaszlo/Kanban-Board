import { Component, type ReactNode } from 'react'
import { loadBoards } from './storage/database.ts'
import { exportBoards } from './storage/file.ts'
import { Button } from './ui/controls.tsx'

/** The last resort: whatever broke, the boards can still be saved as a file. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null; saveFailed: boolean }> {
  state = { error: null as Error | null, saveFailed: false }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  #save = async () => {
    try {
      exportBoards(await loadBoards(), 'all boards')
      this.setState({ saveFailed: false })
    } catch {
      this.setState({ saveFailed: true })
    }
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
        {this.state.saveFailed && <p role="alert" className="mt-3">The boards could not be read. Reload the page and try again.</p>}
        <pre className="mt-6 overflow-x-auto rounded border border-line bg-surface p-3 text-sm">{this.state.error.message}</pre>
      </main>
    )
  }
}
