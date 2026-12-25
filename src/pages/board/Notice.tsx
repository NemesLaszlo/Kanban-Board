import { Button } from '../../ui/controls.tsx'

/**
 * A short message about the last change, with an offer to undo it. It is above the buttons at the end of the columns, so
 * that it covers none of them.
 */
export function Notice({ text, onUndo }: { text: string | null; onUndo: (() => void) | null }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-10 flex justify-center">
      {text && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-line bg-surface py-2 pr-2 pl-4 shadow-lg">
          <p className="text-sm [overflow-wrap:anywhere]">{text}</p>
          {onUndo && <Button look="quiet" onClick={onUndo}>Undo</Button>}
        </div>
      )}
    </div>
  )
}
