import { useState, type RefObject } from 'react'
import {
  Archive, Calendar, CalendarClock, CalendarX, ChartNoAxesColumn, Check, ChevronLeft, Download, Filter as FilterIcon, Keyboard, MoreHorizontal, Redo2, Settings, Sheet, Tag,
  Undo2, Users, UserX, X,
} from 'lucide-react'
import { isActive, NO_FILTER, type DueFilter, type Filter } from '../../domain/filter.ts'
import { byName } from '../../domain/operations.ts'
import { paths } from '../../lib/router.ts'
import { exportBoards, exportTable } from '../../storage/file.ts'
import { Avatar, Button, IconButton, LabelDot } from '../../ui/controls.tsx'
import { SearchField } from '../../ui/fields.tsx'
import { MenuItem, Popover } from '../../ui/Popover.tsx'
import { Select, type SelectOption } from '../../ui/Select.tsx'
import type { BoardDialog } from './BoardDialogs.tsx'
import { useBoard } from './context.ts'
import { BUTTON_STYLES } from '../../ui/styles.ts'

/** `shown` and `total` are numbers of tasks. `searchRef` lets the page put the focus into the search field. */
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

const DUE_OPTIONS: SelectOption<DueFilter>[] = [
  { value: 'any', label: 'Any due date', mark: <Calendar size={16} className="text-muted" /> },
  { value: 'overdue', label: 'Overdue', mark: <CalendarX size={16} className="text-danger" /> },
  { value: 'week', label: 'Due in 7 days', mark: <CalendarClock size={16} className="text-warning" /> },
]

/** The top of the board page: name, people, menu, search and filters. On a phone the filters are behind a button. */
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
          href={paths.boards} aria-label="All boards" data-tip="All boards"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-ink/8 hover:text-ink"
        >
          <ChevronLeft size={20} aria-hidden />
        </a>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{board.info.name}</h1>
        <button
          type="button" onClick={() => onOpen('people')} data-tip="People"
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
        <a href={paths.flow(board.id)} className={`${BUTTON_STYLES.quiet} max-sm:px-2`} data-tip="How the work flows">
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
        <SearchField
          ref={searchRef} label="Search tasks" value={filter.text} onChange={(text) => onFilter({ ...filter, text })}
          className="min-w-0 flex-1 sm:max-w-60"
        />
        <Button className="sm:hidden" aria-expanded={filterOpen} onClick={() => setFilterOpen(!filterOpen)}>
          {active ? <Check size={16} aria-hidden /> : <FilterIcon size={16} aria-hidden />} Filter
        </Button>
        <div className={`flex flex-wrap items-center gap-2 max-sm:w-full ${filterOpen ? '' : 'max-sm:hidden'}`}>
          <Select
            label="Person" className="max-w-48" value={filter.personId ?? ''} highlighted={filter.personId !== null}
            onChange={(value) => onFilter({ ...filter, personId: value || null })}
            options={[
              { value: '', label: 'Everyone', mark: <Users size={16} className="text-muted" /> },
              { value: 'none', label: 'Nobody assigned', mark: <UserX size={16} className="text-muted" /> },
              ...people.map((person) => ({ value: person.id, label: person.name, mark: <Avatar person={person} /> })),
            ]}
          />
          <Select
            label="Label" className="max-w-48" value={filter.labelId ?? ''} highlighted={filter.labelId !== null}
            onChange={(value) => onFilter({ ...filter, labelId: value || null })}
            options={[
              { value: '', label: 'All labels', mark: <Tag size={16} className="text-muted" /> },
              ...labels.map((label) => ({ value: label.id, label: label.name, mark: <LabelDot color={label.color} /> })),
            ]}
          />
          <Select
            label="Due date" value={filter.due} highlighted={filter.due !== 'any'} onChange={(due) => onFilter({ ...filter, due })}
            options={DUE_OPTIONS}
          />
        </div>
        {active && (
          <Button look="quiet" onClick={() => onFilter(NO_FILTER)}><X size={16} aria-hidden /> Clear</Button>
        )}
        <p role="status" className="text-sm text-muted">{active && `${shown} of ${total} tasks`}</p>
      </div>
    </header>
  )
}
