import { useState, type RefObject } from 'react'
import {
  Archive, ChartNoAxesColumn, Check, ChevronLeft, Download, Filter as FilterIcon, Keyboard, MoreHorizontal, Redo2, Settings, Sheet, Tag, Undo2,
  Users, X,
} from 'lucide-react'
import { isActive, NO_FILTER, type DueFilter, type Filter } from '../../domain/filter.ts'
import { byName } from '../../domain/operations.ts'
import { paths } from '../../lib/router.ts'
import { exportBoards, exportTable } from '../../storage/file.ts'
import { Avatar, Button, IconButton } from '../../ui/controls.tsx'
import { MenuItem, Popover } from '../../ui/Popover.tsx'
import { useBoard } from './context.ts'
import { BUTTON_STYLES } from '../../ui/styles.ts'

export type BoardDialog = 'people' | 'labels' | 'settings' | 'archive' | 'shortcuts'

interface Props {
  filter: Filter
  onFilter: (filter: Filter) => void
  shown: number
  total: number
  searchRef: RefObject<HTMLInputElement | null>
  onOpen: (dialog: BoardDialog) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

const SELECT = 'min-h-9 min-w-0 rounded-md border border-field bg-surface px-2 text-sm max-w-44'

export function BoardHeader({ filter, onFilter, shown, total, searchRef, onOpen, canUndo, canRedo, onUndo, onRedo }: Props) {
  const { board } = useBoard()
  const [filterOpen, setFilterOpen] = useState(false)
  const people = Object.values(board.people).sort(byName)
  const labels = Object.values(board.labels).sort(byName)
  const active = isActive(filter)

  return (
    // The page scrolls sideways when there are many columns. The header stays where it is.
    <header className="sticky left-0 z-[1] w-screen px-3 pt-3 pb-2 sm:px-4">
      <div className="flex items-center gap-1 sm:gap-2">
        <a
          href={paths.boards} aria-label="All boards" title="All boards"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-ink/8 hover:text-ink"
        >
          <ChevronLeft size={20} aria-hidden />
        </a>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{board.info.name}</h1>
        <button
          type="button" onClick={() => onOpen('people')} title="People"
          className="flex min-h-9 items-center rounded-md px-1.5 hover:bg-ink/8"
        >
          <span className="sr-only">People</span>
          {people.length === 0 && <Users size={17} aria-hidden className="text-muted" />}
          {people.slice(0, 4).map((person) => (
            <span key={person.id} className="-ml-1.5 rounded-full border-2 border-canvas first:ml-0 max-sm:hidden"><Avatar person={person} /></span>
          ))}
          {people.length > 0 && <span className="text-sm text-muted sm:hidden"><Users size={17} aria-hidden /></span>}
          {people.length > 4 && <span className="ml-1 text-sm text-muted max-sm:hidden">+{people.length - 4}</span>}
        </button>
        <a href={paths.flow(board.id)} className={`${BUTTON_STYLES.quiet} max-sm:px-2`} title="How the work flows">
          <ChartNoAxesColumn size={17} aria-hidden /> <span className="max-sm:sr-only">Flow</span>
        </a>
        <IconButton icon={Undo2} label="Undo" disabled={!canUndo} onClick={onUndo} />
        <IconButton icon={Redo2} label="Redo" disabled={!canRedo} onClick={onRedo} className="max-sm:hidden" />
        <Popover label="Board menu" icon={MoreHorizontal}>
          <MenuItem icon={Settings} onClick={() => onOpen('settings')}>Name and description</MenuItem>
          <MenuItem icon={Users} onClick={() => onOpen('people')}>People</MenuItem>
          <MenuItem icon={Tag} onClick={() => onOpen('labels')}>Labels</MenuItem>
          <MenuItem icon={Archive} onClick={() => onOpen('archive')}>Archived tasks</MenuItem>
          <hr className="my-1 border-line" />
          <MenuItem icon={Download} onClick={() => exportBoards([board], board.info.name)}>Export to share or back up</MenuItem>
          <MenuItem icon={Sheet} onClick={() => exportTable(board)}>Export as a table (CSV)</MenuItem>
          <hr className="my-1 border-line" />
          <MenuItem icon={Keyboard} onClick={() => onOpen('shortcuts')}>Keyboard shortcuts</MenuItem>
        </Popover>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2" role="search">
        <input
          ref={searchRef} type="search" value={filter.text} placeholder="Search tasks" aria-label="Search tasks"
          onChange={(event) => onFilter({ ...filter, text: event.target.value })}
          onKeyDown={(event) => event.key === 'Escape' && event.currentTarget.blur()}
          className="min-h-9 min-w-0 flex-1 rounded-md border border-field bg-surface px-2.5 text-sm sm:max-w-60"
        />
        <Button className="sm:hidden" aria-expanded={filterOpen} onClick={() => setFilterOpen(!filterOpen)}>
          {active ? <Check size={16} aria-hidden /> : <FilterIcon size={16} aria-hidden />} Filter
        </Button>
        <div className={`flex flex-wrap items-center gap-2 max-sm:w-full ${filterOpen ? '' : 'max-sm:hidden'}`}>
          <select
            aria-label="Person" className={SELECT} value={filter.personId ?? ''}
            onChange={(event) => onFilter({ ...filter, personId: event.target.value || null })}
          >
            <option value="">Everyone</option>
            <option value="none">Nobody assigned</option>
            {people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>
          <select
            aria-label="Label" className={SELECT} value={filter.labelId ?? ''}
            onChange={(event) => onFilter({ ...filter, labelId: event.target.value || null })}
          >
            <option value="">All labels</option>
            {labels.map((label) => <option key={label.id} value={label.id}>{label.name}</option>)}
          </select>
          <select
            aria-label="Due date" className={SELECT} value={filter.due}
            onChange={(event) => onFilter({ ...filter, due: event.target.value as DueFilter })}
          >
            <option value="any">Any due date</option>
            <option value="overdue">Overdue</option>
            <option value="week">Due in 7 days</option>
          </select>
        </div>
        {active && (
          <Button look="quiet" onClick={() => onFilter(NO_FILTER)}><X size={16} aria-hidden /> Clear</Button>
        )}
        <p role="status" className="text-sm text-muted">{active && `${shown} of ${total} tasks`}</p>
      </div>
    </header>
  )
}
