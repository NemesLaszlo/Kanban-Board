import { useId, useState } from 'react'
import type { Comment, Id } from '../../domain/model.ts'
import { addComment, byName, changeComment, deleteComment, threadsOf } from '../../domain/operations.ts'
import { readDraft, useDraft } from '../../lib/drafts.ts'
import { formatAgo, formatDateTime } from '../../lib/format.ts'
import { setMe } from '../../storage/settings.ts'
import { Avatar, Button } from '../../ui/controls.tsx'
import { LinkedText } from '../../ui/LinkedText.tsx'
import { Select } from '../../ui/Select.tsx'
import { useBoard } from './context.ts'
import { FIELD } from '../../ui/styles.ts'

/**
 * The comments of a task and the answers to them. Texts that were typed but not sent are kept as drafts, and their form
 * is open again when the task is opened the next time.
 */
export function Comments({ taskId }: { taskId: Id }) {
  const { board, apply, me, notify } = useBoard()
  const threads = threadsOf(board, taskId)
  const [answering, setAnswering] = useState<Id | null>(
    () => threads.find(({ comment }) => readDraft(`${board.id}.answer.${comment.id}`) !== null)?.comment.id ?? null)
  const add = (text: string, parentId: Id | null) => {
    apply((current, now) => addComment(current, { taskId, text, authorId: me, parentId }, now))
    setAnswering(null)
  }
  const actions = {
    onChange: (id: Id, text: string) => apply((current, now) => changeComment(current, id, text, now)),
    onDelete: (id: Id) => {
      apply((current, now) => deleteComment(current, id, now))
      notify('Comment deleted.')
    },
  }

  return (
    <section>
      <h3 className="mb-2 text-sm font-medium">Comments</h3>
      <ul className="mb-3 space-y-3">
        {threads.map(({ comment, answers }) => (
          <li key={comment.id}>
            <CommentView comment={comment} onAnswer={() => setAnswering(comment.id)} {...actions} />
            {(answers.length > 0 || answering === comment.id) && (
              <ul className="mt-3 ml-3 space-y-3 border-l border-line pl-4">
                {answers.map((answer) => <li key={answer.id}><CommentView comment={answer} {...actions} /></li>)}
                {answering === comment.id && (
                  <li>
                    <CommentForm
                      label="Your answer" action="Answer" draftKey={`${board.id}.answer.${comment.id}`} autoFocus
                      onSave={(text) => add(text, comment.id)} onCancel={() => setAnswering(null)}
                    />
                  </li>
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <CommentForm label="New comment" action="Comment" draftKey={`${board.id}.comment.${taskId}`} onSave={(text) => add(text, null)} />
    </section>
  )
}

/** Without `onAnswer` there is no such button: an answer cannot be answered. */
interface CommentViewProps {
  comment: Comment
  onAnswer?: () => void
  onChange: (id: Id, text: string) => void
  onDelete: (id: Id) => void
}

const LINK = 'text-sm text-muted underline hover:text-ink'

/** One comment. Anyone can change it, because there are no accounts. */
function CommentView({ comment, onAnswer, onChange, onDelete }: CommentViewProps) {
  const { board, now } = useBoard()
  const [editing, setEditing] = useState(() => readDraft(`${board.id}.edit.${comment.id}`) !== null)
  const author = comment.authorId ? board.people[comment.authorId] : undefined
  return (
    <article>
      <div className="mb-0.5 flex flex-wrap items-center gap-2">
        {author && <Avatar person={author} />}
        <span className="font-medium">{author?.name ?? 'Someone'}</span>
        <time className="text-sm text-muted" dateTime={new Date(comment.createdAt).toISOString()} data-tip={formatDateTime(comment.createdAt)}>
          {formatAgo(comment.createdAt, now)}{comment.changed.text && ', edited'}
        </time>
      </div>
      {editing ? (
        <CommentForm
          label="Edit comment" action="Save" draftKey={`${board.id}.edit.${comment.id}`} initial={comment.text} autoFocus
          onSave={(text) => { onChange(comment.id, text); setEditing(false) }} onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <LinkedText text={comment.text} />
          <div className="mt-0.5 flex gap-3">
            {onAnswer && <button type="button" className={LINK} onClick={onAnswer}>Answer</button>}
            <button type="button" className={LINK} onClick={() => setEditing(true)}>Edit</button>
            <button type="button" className={LINK} onClick={() => onDelete(comment.id)}>Delete</button>
          </div>
        </>
      )}
    </article>
  )
}

/** `initial` is the text of a comment that is being changed. */
interface CommentFormProps {
  label: string
  action: string
  draftKey: string
  initial?: string
  autoFocus?: boolean
  onSave: (text: string) => void
  onCancel?: () => void
}

/** The form for a new comment, an answer, and a change. Ctrl+Enter sends it. */
function CommentForm({ label, action, draftKey, initial = '', autoFocus, onSave, onCancel }: CommentFormProps) {
  const { board, me } = useBoard()
  const [text, setText] = useDraft(draftKey, initial)
  const selectId = useId()
  const people = Object.values(board.people).sort(byName)
  const save = () => {
    if (!text.trim()) return
    onSave(text.trim())
    setText(initial)
  }
  const cancel = () => { setText(initial); onCancel?.() }
  return (
    <form onSubmit={(event) => { event.preventDefault(); save() }}>
      <textarea
        className={`${FIELD} block min-h-16 field-sizing-content`} aria-label={label} placeholder={label} value={text} autoFocus={autoFocus} maxLength={50_000}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) save()
          if (event.key === 'Escape' && (onCancel || text)) {
            // Only a form without a new text closes this way.
            event.preventDefault()
            if (text === initial) cancel()
          }
        }}
      />
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={!text.trim()}>{action}</Button>
        {onCancel && <Button look="quiet" onClick={cancel}>Cancel</Button>}
        {!initial && people.length > 0 && (
          <div className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
            <label htmlFor={`${selectId}-as`}>as</label>
            <Select
              id={`${selectId}-as`} label="Write as" className="max-w-52 min-w-0" value={me ?? ''} onChange={(person) => setMe(board.id, person)}
              options={[
                ...(me ? [] : [{ value: '', label: 'nobody' }]),
                ...people.map((person) => ({ value: person.id, label: person.name, mark: <Avatar person={person} /> })),
              ]}
            />
          </div>
        )}
      </div>
    </form>
  )
}
