import { ColumnType } from '../model/column-type.model'
import { DataAction } from '../model/data-action'
import { DataTableColumn } from '../model/data-table-column.model'
import {
  getRowLabel,
  getRowLabelFromFields,
  isLabelField,
  MAX_ROW_LABEL_LENGTH,
  resetWarnedActionIds,
  truncateLabel,
  warnOnActionsWithoutLabelKey,
} from './row-action-label.utils'

const makeColumn = (id: string, columnType?: ColumnType): DataTableColumn =>
  ({ id, nameKey: 'KEY', columnType }) as DataTableColumn

describe('row-action-label utils', () => {
  describe('getRowLabel', () => {
    it('should prefer the first candidate field with a value', () => {
      expect(getRowLabel({ id: '1', name: 'A', title: 'B' }, ['title', 'name'])).toBe('B')
    })

    it('should skip undefined, empty and non-primitive candidates', () => {
      expect(
        getRowLabel({ id: '1', name: '  ', obj: {}, title: 'T' }, [undefined, 'missing', 'name', 'obj', 'title'])
      ).toBe('T')
    })

    it('should support nested paths and numbers', () => {
      expect(getRowLabel({ id: 1, a: { b: 42 } }, ['a.b'])).toBe('42')
    })

    it('should fall back to the id', () => {
      expect(getRowLabel({ id: 'row-7' }, ['name'])).toBe('row-7')
    })

    it('should return an empty string if nothing can be determined', () => {
      expect(getRowLabel({}, ['name'])).toBe('')
      expect(getRowLabel(undefined, ['name'])).toBe('')
    })

    it('should skip a boolean candidate in favour of the next candidate', () => {
      expect(getRowLabel({ id: 'r1', flag: true, name: 'N' }, ['flag', 'name'])).toBe('N')
    })

    it('should fall back to the id when the only candidate is boolean', () => {
      expect(getRowLabel({ id: 'r1', flag: true }, ['flag'])).toBe('r1')
    })
  })

  describe('getRowLabelFromFields', () => {
    it('should use the first candidate field with a primitive value', () => {
      expect(getRowLabelFromFields({ id: '1', obj: { a: 1 }, name: 'N' }, ['obj', 'name'])).toBe('N')
    })

    it('should not fall back to the id', () => {
      expect(getRowLabelFromFields({ id: 'row-7' }, ['name'])).toBe('')
      expect(getRowLabelFromFields(undefined, ['name'])).toBe('')
    })
  })

  describe('truncateLabel', () => {
    it('should keep short labels and collapse whitespace', () => {
      expect(truncateLabel('  a \n  b  ')).toBe('a b')
    })

    it('should shorten long labels to the maximum length with an ellipsis', () => {
      const label = truncateLabel('x'.repeat(MAX_ROW_LABEL_LENGTH + 20))
      expect(label.length).toBe(MAX_ROW_LABEL_LENGTH)
      expect(label.endsWith('\u2026')).toBe(true)
      expect(truncateLabel('abcdef', 4)).toBe('abc\u2026')
    })
  })

  describe('isLabelField', () => {
    const columns = [makeColumn('name', ColumnType.STRING), makeColumn('amount', ColumnType.NUMBER)]

    it('should keep an id that is not declared as a column', () => {
      expect(isLabelField('mystery', columns)).toBe(true)
    })

    it('should keep string, number and untyped declared columns', () => {
      expect(isLabelField('name', columns)).toBe(true)
      expect(isLabelField('amount', columns)).toBe(true)
      expect(isLabelField('legacy', [makeColumn('legacy')])).toBe(true)
    })

    it('should drop date, relative date and translation key columns', () => {
      const typed = [
        makeColumn('created', ColumnType.DATE),
        makeColumn('createdAgo', ColumnType.RELATIVE_DATE),
        makeColumn('statusKey', ColumnType.TRANSLATION_KEY),
      ]
      expect(isLabelField('created', typed)).toBe(false)
      expect(isLabelField('createdAgo', typed)).toBe(false)
      expect(isLabelField('statusKey', typed)).toBe(false)
    })
  })

  describe('warnOnActionsWithoutLabelKey', () => {
    // This suite is about actions that have no `labelKey`, which v9 makes a compile error in application code, so
    // the fixtures cannot be typed as `DataAction` any more. The fallback is still reachable from v7/v8 consumers
    // and from an application that passes an untyped array, which is what the util has to keep handling.
    type PartialAction = Omit<DataAction, 'labelKey'> & { labelKey?: string }
    const actionsWithoutLabelKey = (...items: PartialAction[]): DataAction[] => items as unknown as DataAction[]

    let warnSpy: jest.SpyInstance

    beforeEach(() => {
      resetWarnedActionIds()
      warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    })

    afterEach(() => {
      warnSpy.mockRestore()
      resetWarnedActionIds()
    })

    it('should warn for each action without labelKey', () => {
      const actions = actionsWithoutLabelKey(
        { id: 'a', permission: 'P' },
        { id: 'b', labelKey: 'KEY', permission: 'P' },
        {
          labelKey: '',
          permission: 'P',
        }
      )
      warnOnActionsWithoutLabelKey(actions)
      expect(warnSpy).toHaveBeenCalledTimes(2)
      expect(warnSpy.mock.calls[0][0]).toContain('has no labelKey')
      expect(warnSpy.mock.calls[0][0]).toContain('"a"')
    })

    it('should warn without an action name if the action has no id', () => {
      warnOnActionsWithoutLabelKey(actionsWithoutLabelKey({ permission: 'P' }))
      expect(warnSpy).toHaveBeenCalledTimes(1)
      expect(warnSpy.mock.calls[0][0]).toContain('Row action has no labelKey')
    })

    it('should not warn outside of dev mode', () => {
      const globalWithDevMode = globalThis as { ngDevMode?: unknown }
      const original = globalWithDevMode.ngDevMode
      globalWithDevMode.ngDevMode = false
      try {
        warnOnActionsWithoutLabelKey(actionsWithoutLabelKey({ id: 'a', permission: 'P' }))
      } finally {
        globalWithDevMode.ngDevMode = original
      }
      expect(warnSpy).not.toHaveBeenCalled()
    })

    it('should not warn if all actions have a labelKey', () => {
      warnOnActionsWithoutLabelKey(actionsWithoutLabelKey({ labelKey: 'KEY', permission: 'P' }))
      expect(warnSpy).not.toHaveBeenCalled()
    })

    it('should warn only once per action id across repeated sets', () => {
      const actions = actionsWithoutLabelKey({ id: 'a', permission: 'P' })
      warnOnActionsWithoutLabelKey(actions)
      warnOnActionsWithoutLabelKey(actions)
      expect(warnSpy).toHaveBeenCalledTimes(1)
      // The third call mixes an already-warned id with a new one. Without this, a per-call set would pass the
      // assertion above while still repeating the warning across calls.
      warnOnActionsWithoutLabelKey(actionsWithoutLabelKey({ id: 'a', permission: 'P' }, { id: 'b', permission: 'P' }))
      expect(warnSpy).toHaveBeenCalledTimes(2)
      expect(warnSpy.mock.calls[0][0]).toContain('"a"')
      expect(warnSpy.mock.calls[1][0]).toContain('"b"')
    })

    it('should always warn for an action without id', () => {
      warnOnActionsWithoutLabelKey(actionsWithoutLabelKey({ permission: 'P' }))
      warnOnActionsWithoutLabelKey(actionsWithoutLabelKey({ permission: 'P' }))
      expect(warnSpy).toHaveBeenCalledTimes(2)
    })

    it('should ignore a missing or non-array input', () => {
      expect(() => warnOnActionsWithoutLabelKey(undefined as any)).not.toThrow()
      expect(() => warnOnActionsWithoutLabelKey(null as any)).not.toThrow()
      warnOnActionsWithoutLabelKey(actionsWithoutLabelKey({ id: 'a', permission: 'P' }))
      expect(warnSpy).toHaveBeenCalledTimes(1)
    })
  })
})
