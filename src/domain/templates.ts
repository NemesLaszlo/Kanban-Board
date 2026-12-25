import type { Stage } from './model.ts'

export interface Template {
  id: string
  name: string
  columns: { name: string; stage: Stage; limit?: number }[]
}

export const TEMPLATES: [Template, ...Template[]] = [
  {
    id: 'basic',
    name: 'Basic',
    columns: [
      { name: 'To do', stage: 'waiting' },
      { name: 'In progress', stage: 'active', limit: 3 },
      { name: 'Done', stage: 'done' },
    ],
  },
  {
    id: 'software',
    name: 'Software team',
    columns: [
      { name: 'Backlog', stage: 'waiting' },
      { name: 'Ready', stage: 'waiting', limit: 6 },
      { name: 'In progress', stage: 'active', limit: 4 },
      { name: 'Review', stage: 'active', limit: 3 },
      { name: 'Done', stage: 'done' },
    ],
  },
  {
    id: 'requests',
    name: 'Requests',
    columns: [
      { name: 'New', stage: 'waiting' },
      { name: 'Working on it', stage: 'active', limit: 4 },
      { name: 'Waiting for reply', stage: 'active' },
      { name: 'Closed', stage: 'done' },
    ],
  },
]
