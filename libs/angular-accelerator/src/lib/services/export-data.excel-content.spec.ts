import { ColumnType } from '../model/column-type.model'
import { downloadedWorkbook, observeDownload, setupExportService } from './export-data.spec-setup'

const ISO_DATE = '2024-03-05T10:00:00Z'
const TRANSLATIONS = { COL_NAME: 'Name', COL_AGE: 'Age', KEY_A: 'Alpha', KEY_B: 'Beta' }
const NAME = { id: 'name', nameKey: 'COL_NAME', columnType: ColumnType.STRING }
const AGE = { id: 'age', nameKey: 'COL_AGE', columnType: ColumnType.NUMBER }
const DATE = { id: 'date', nameKey: 'COL_NAME', columnType: ColumnType.DATE }
const PEOPLE = [
  { name: 'Ann', age: 30 },
  { name: 'Bob', age: 41 },
]

function setup(translations: Record<string, unknown> = {}) {
  return { ...setupExportService('en', { ...TRANSLATIONS, ...translations }), download: observeDownload() }
}

async function downloadedSheet(download: ReturnType<typeof observeDownload>) {
  const workbook = await downloadedWorkbook(download.blobs)
  return workbook.worksheets[0]
}

function cellValues(sheet: Awaited<ReturnType<typeof downloadedSheet>>, addresses: string[]) {
  return addresses.map((address) => sheet.getCell(address).value)
}

describe('ExportDataService Excel content', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('given translated column keys, when exported to excel, then the first row holds the translations', async () => {
    const { service, download } = setup()

    await service.exportToExcel([NAME, AGE], PEOPLE, 'people')

    const sheet = await downloadedSheet(download)
    expect(cellValues(sheet, ['A1', 'B1'])).toStrictEqual(['Name', 'Age'])
  })

  it('given an empty column translation, when exported to excel, then the header is the column id', async () => {
    const { service, download } = setup({ COL_AGE: '' })

    await service.exportToExcel([NAME, AGE], PEOPLE, 'people')

    const sheet = await downloadedSheet(download)
    expect(cellValues(sheet, ['A1', 'B1'])).toStrictEqual(['Name', 'age'])
  })

  it.each([ColumnType.DATE, ColumnType.RELATIVE_DATE])(
    'given a %s column, when exported to excel, then the cell holds the localized date text',
    async (columnType) => {
      const { service, dateUtils, download } = setup()

      await service.exportToExcel([{ ...DATE, columnType }], [{ date: ISO_DATE }], 'dates')

      const sheet = await downloadedSheet(download)
      expect(sheet.getCell('A2').value).toBe(dateUtils.localizedDate(ISO_DATE))
      expect(sheet.getCell('A2').text).toContain('Mar ')
    }
  )

  it('given a date column without a value, when exported to excel, then the cell is empty', async () => {
    const { service, download } = setup()

    await service.exportToExcel([DATE, AGE], [{ date: undefined, age: 30 }], 'dates')

    const sheet = await downloadedSheet(download)
    expect(sheet.getCell('A2').text).toBe('')
    expect(sheet.getCell('B2').value).toBe(30)
  })

  it('given a translation key column, when exported to excel, then the rows hold the translations', async () => {
    const { service, download } = setup()
    const column = { id: 'key', nameKey: 'COL_NAME', columnType: ColumnType.TRANSLATION_KEY }

    await service.exportToExcel([column], [{ key: 'KEY_A' }, { key: 'KEY_B' }], 'keys')

    const sheet = await downloadedSheet(download)
    expect(cellValues(sheet, ['A2', 'A3'])).toStrictEqual(['Alpha', 'Beta'])
  })

  it('given columns and no rows, when exported to excel, then a file with only the header row is downloaded', async () => {
    const { service, download } = setup()

    await service.exportToExcel([NAME, AGE], [], 'people')

    const sheet = await downloadedSheet(download)
    expect(download.links.map((link) => link.download)).toStrictEqual(['people.xlsx'])
    expect(cellValues(sheet, ['A1', 'B1'])).toStrictEqual(['Name', 'Age'])
    expect(sheet.rowCount).toBe(1)
  })

  it('given two rows and two columns, when exported to excel, then the values are in column order', async () => {
    const { service, download } = setup()

    await service.exportToExcel([NAME, AGE], PEOPLE, 'people')

    const sheet = await downloadedSheet(download)
    expect(cellValues(sheet, ['A2', 'B2', 'A3', 'B3'])).toStrictEqual(['Ann', 30, 'Bob', 41])
  })

  it('given an export, when the table is built, then it has striped rows and filterable columns', async () => {
    const { service, download } = setup()

    await service.exportToExcel([NAME], PEOPLE, 'people')

    const sheet = await downloadedSheet(download)
    expect(sheet.getTable('people_table')).toMatchObject({
      table: { style: { showRowStripes: true }, columns: [{ name: 'Name', filterButton: true }] },
    })
  })
})
