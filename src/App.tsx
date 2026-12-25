import { lazy, Suspense, useEffect } from 'react'
import { useRoute } from './lib/router.ts'
import { BoardsPage } from './pages/boards/BoardsPage.tsx'
import { BoardPage } from './pages/board/BoardPage.tsx'
import { useSettings } from './storage/settings.ts'
import { Tooltips } from './ui/Tooltips.tsx'
import { UpdateNotice } from './ui/UpdateNotice.tsx'

const loadFlowPage = () => import('./pages/flow/FlowPage.tsx')
const FlowPage = lazy(loadFlowPage)

/** Shows the page that the address names. There are three, and the flow page with its charts is loaded separately. */
export function App() {
  const route = useRoute()
  const { theme } = useSettings()

  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
  }, [theme])

  // Loaded early: once another tab has moved on to a new version, the file of this one is gone.
  useEffect(() => { loadFlowPage().catch(() => {}) }, [])

  return (
    <>
      {route.page === 'boards' && <BoardsPage />}
      {route.page === 'board' && <BoardPage key={route.boardId} boardId={route.boardId} taskId={route.taskId} />}
      {route.page === 'flow' && (
        <Suspense fallback={null}>
          <FlowPage key={route.boardId} boardId={route.boardId} />
        </Suspense>
      )}
      <UpdateNotice />
      <Tooltips />
    </>
  )
}
