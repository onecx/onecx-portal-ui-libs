import { ColumnType } from '../model/column-type.model'
import { downloadedText, observeDownload, setupExportService } from './export-data.spec-setup'

const ISO_DATE = '2024-03-05T10:00:00Z'
const TRANSLATIONS = { COL_VALUE: 'Value', COL_OTHER: 'Other', KEY_A: 'Alpha', KEY_B: 'Beta' }

function column(id: string, columnType: ColumnType, nameKey = 'COL_VALUE') {
  return { id, nameKey, columnType }
}

function setup(locale = 'en') {
  return { ...setupExportService(locale, TRANSLATIONS), download: observeDownload() }
}

async function exportedText(download: ReturnType<typeof observeDownload>) {
  const text = await downloadedText(download.blobs)
  return text.replace('﻿', '')
}

describe('ExportDataService CSV values', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('given a translation key column, when exported as csv, then the cells hold the translations', async () => {
    const { service, translateService, download } = setup()
    const get = vi.spyOn(translateService, 'get')
    const columns = [column('key', ColumnType.TRANSLATION_KEY), column('other', ColumnType.STRING, 'COL_OTHER')]
    const rows = [
      { key: 'KEY_A', other: 'first' },
      { key: 'KEY_B', other: 'second' },
    ]

    await service.exportCsv(columns, rows, 'a.csv')

    expect(await exportedText(download)).toBe('Value,Other\r\nAlpha,first\r\nBeta,second')
    expect(get).toHaveBeenCalledWith(['KEY_A', 'KEY_B'])
  })

  it('given a row without a translation key, when exported as csv, then its cell is empty and no key is made up', async () => {
    const { service, translateService, download } = setup()
    const get = vi.spyOn(translateService, 'get')
    const columns = [column('key', ColumnType.TRANSLATION_KEY), column('other', ColumnType.STRING, 'COL_OTHER')]

    await service.exportCsv(columns, [{ other: 'first' }, { key: 'KEY_B', other: 'second' }], 'a.csv')

    expect(await exportedText(download)).toBe('Value,Other\r\n,first\r\nBeta,second')
    expect(get).toHaveBeenCalledWith(['', 'KEY_B'])
  })

  it.each([ColumnType.DATE, ColumnType.RELATIVE_DATE])(
    'given a %s column in the locale en, when exported as csv, then the cell shows the localized absolute date',
    async (columnType) => {
      const { service, dateUtils, download } = setup()

      await service.exportCsv([column('date', columnType)], [{ date: ISO_DATE }], 'a.csv')

      const text = await exportedText(download)
      expect(text).toBe(`Value\r\n"${dateUtils.localizedDate(ISO_DATE)}"`)
      expect(text).toContain('"Mar ')
    }
  )

  it('given a date column in the locale de, when exported as csv, then the date is German with the day first', async () => {
    const { service, dateUtils, download } = setup('de')

    await service.exportCsv([column('date', ColumnType.DATE)], [{ date: ISO_DATE }], 'a.csv')

    const text = await exportedText(download)
    expect(text).toBe(`Value\r\n${dateUtils.localizedDate(ISO_DATE)}`)
    expect(text).toContain('. März 2024')
  })

  it('given a date column without a value, when exported as csv, then the cell is empty', async () => {
    const { service, download } = setup()
    const columns = [column('date', ColumnType.DATE), column('other', ColumnType.STRING, 'COL_OTHER')]

    await service.exportCsv(columns, [{ date: undefined, other: 'x' }], 'a.csv')

    expect(await exportedText(download)).toBe('Value,Other\r\n,x')
  })

  it('given string and number columns, when exported as csv, then the values are unchanged', async () => {
    const { service, download } = setup()
    const columns = [column('text', ColumnType.STRING), column('count', ColumnType.NUMBER, 'COL_OTHER')]

    await service.exportCsv(columns, [{ text: 'Hello', count: 7 }], 'a.csv')

    expect(await exportedText(download)).toBe('Value,Other\r\nHello,7')
  })

  it('given a translation key column and no rows, when exported as csv, then the file has only the header line', async () => {
    const { service, download } = setup()

    await service.exportCsv([column('key', ColumnType.TRANSLATION_KEY)], [], 'a.csv')

    expect(await exportedText(download)).toBe('Value\r\n')
  })
})
