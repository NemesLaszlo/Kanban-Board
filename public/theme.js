// Runs before the first paint, so that a dark page does not flash white. The setting is written by src/storage/settings.ts.
try {
  const theme = JSON.parse(localStorage.getItem('kanban-board.settings') ?? '{}').theme
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
} catch {
  // Follow the system.
}
