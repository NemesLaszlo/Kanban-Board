/** The settings of the browser, also when they are damaged or cannot be stored. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseSettings } from '../../src/storage/settings.ts'

const DEFAULTS = { theme: 'system', me: {}, lastBackup: null }

describe('stored settings', () => {
  it('come back as they were', () => {
    const settings = { theme: 'dark', me: { board: 'anna' }, lastBackup: 5 }
    expect(parseSettings(JSON.stringify(settings))).toEqual(settings)
  })

  it.each([[null], [''], ['{'], ['null'], ['5'], ['[]'], ['{}']])('are the defaults for %j', (text) => {
    expect(parseSettings(text)).toEqual(DEFAULTS)
  })

  it('lose only the part that is damaged', () => {
    expect(parseSettings('{"theme":"pink","me":null,"lastBackup":5}')).toEqual({ ...DEFAULTS, lastBackup: 5 })
    expect(parseSettings('{"theme":"light","me":"anna","lastBackup":"today"}')).toEqual({ ...DEFAULTS, theme: 'light' })
  })
})

describe('changing settings', () => {
  const setItem = vi.fn<(key: string, value: string) => void>()
  const last = () => JSON.parse(setItem.mock.lastCall![1]) as unknown

  /** The settings are read when the file is loaded, so each test loads it again. */
  const load = () => import('../../src/storage/settings.ts')

  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem })
    vi.resetModules()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    setItem.mockReset()
  })

  it('stores all of them, and remembers who someone is on each board', async () => {
    const { changeSettings, setMe } = await load()
    changeSettings({ theme: 'dark' })
    setMe('one', 'anna')
    setMe('two', 'bence')
    setMe('one', 'clara')
    expect(setItem.mock.lastCall![0]).toBe('kanban-board.settings')
    expect(last()).toEqual({ theme: 'dark', me: { one: 'clara', two: 'bence' }, lastBackup: null })
  })

  it('keeps a change until the page closes when the browser refuses to store it', async () => {
    const { changeSettings } = await load()
    setItem.mockImplementationOnce(() => { throw new Error('full') })
    changeSettings({ lastBackup: 7 })
    changeSettings({ theme: 'light' })
    expect(last()).toMatchObject({ theme: 'light', lastBackup: 7 })
  })
})
