import { useState } from 'react'
import type { Board, Id } from '../../domain/model.ts'
import { navigate, paths } from '../../lib/router.ts'
import { addBoards, deleteBoard, keepStorage, loadBoards } from '../../storage/database.ts'
import { copyBoard, FileError, planImport, readFile, type ImportEntry } from '../../storage/file.ts'

interface BoardActions {
  /** What went wrong with the last action, for the user. */
  error: string | null
  clearError: () => void
  /** Stores a new board and opens it. */
  create: (board: Board) => Promise<void>
  copy: (board: Board) => void
  remove: (id: Id) => void
  /** What a chosen file would do. Nothing is stored before the user has agreed to it. */
  importing: ImportEntry[] | null
  chooseFile: (file: File) => Promise<void>
  cancelImport: () => void
  confirmImport: (boards: Board[]) => void
}

/** What the page of all boards can do with them. Every failure ends in `error`, because a lost board must not be silent. */
export function useBoardActions(reload: () => void): BoardActions {
  const [error, setError] = useState<string | null>(null)
  const [importing, setImporting] = useState<ImportEntry[] | null>(null)

  const change = async (work: Promise<void>) => {
    try {
      await work
    } catch {
      setError('The browser could not store this change.')
    }
    reload()
  }

  return {
    error,
    clearError: () => setError(null),
    create: async (board) => {
      try {
        await addBoards([board])
        void keepStorage()
        navigate(paths.board(board.id))
      } catch {
        setError('The browser refused to store the board. In a private window, or when the disk is full, it may not allow it.')
      }
    },
    copy: (board) => void change(addBoards([copyBoard(board, 'copy', Date.now())])),
    remove: (id) => void change(deleteBoard(id)),
    importing,
    chooseFile: async (file) => {
      try {
        setImporting(planImport(await readFile(file), await loadBoards()))
      } catch (problem) {
        setError(problem instanceof FileError ? problem.message : 'The file could not be read.')
      }
    },
    cancelImport: () => setImporting(null),
    confirmImport: (boards) => {
      setImporting(null)
      void keepStorage()
      void change(addBoards(boards))
    },
  }
}
