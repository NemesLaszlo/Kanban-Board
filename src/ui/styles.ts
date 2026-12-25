/** Classes that several controls share. The colors and the rest of the design are in src/index.css. */

const BUTTON = 'inline-flex min-h-9 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium whitespace-nowrap'
/** The looks of a button, also for links that look like one. `primary` is for the main action. */
export const BUTTON_STYLES = {
  primary: `${BUTTON} bg-accent text-on-accent enabled:hover:opacity-90`,
  plain: `${BUTTON} border border-line bg-surface text-ink hover:border-field`,
  quiet: `${BUTTON} text-ink hover:bg-ink/8`,
  danger: `${BUTTON} border border-danger text-danger hover:bg-danger/8`,
}

/** The look of an input or a textarea. */
export const FIELD = 'w-full rounded-md border border-field bg-surface px-2.5 py-1.5 text-ink not-aria-invalid:hover:border-ink'

/** A button that looks like a field and opens a list or a calendar. */
export const CONTROL = 'flex min-h-9 items-center gap-2 rounded-md border px-2.5 text-left text-sm text-ink'
