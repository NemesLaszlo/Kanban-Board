import { useEffect, useState } from 'react'
import type { Board } from '../../domain/model.ts'
import { loadBoards, onOtherTabChange } from '../../storage/database.ts'

/** All boards of this browser. Null while they load. */
export function useBoards(): { boards: Board[] | null; failed: boolean; reload: () => void } {
  const [boards, setBoards] = useState<Board[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let current = true
    loadBoards().then((loaded) => {
      if (!current) return
      setBoards(loaded)
      setFailed(false)
    }, () => current && setFailed(true))
    return () => {
      current = false
    }
  }, [version])

  useEffect(() => onOtherTabChange(() => setVersion((value) => value + 1)), [])

  return { boards, failed, reload: () => setVersion((value) => value + 1) }
}
