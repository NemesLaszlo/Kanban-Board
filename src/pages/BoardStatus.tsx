import { paths } from '../lib/router.ts'
import { BUTTON_STYLES } from '../ui/styles.ts'

/** What a page shows while there is no board to show. */
export function BoardStatus({ status }: { status: 'loading' | 'missing' | 'failed' }) {
  if (status === 'loading') return <p role="status" className="p-6 text-muted">Loading…</p>
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-xl font-semibold">{status === 'missing' ? 'This board is not here' : 'The board could not be opened'}</h1>
      <p className="my-3">
        {status === 'missing'
          ? 'It was deleted, or it is stored in another browser. A link does not carry the board: ask for an exported file and import it.'
          : 'This browser does not let the app read its storage. A private window can be the reason.'}
      </p>
      <a className={BUTTON_STYLES.primary} href={paths.boards}>All boards</a>
    </main>
  )
}
