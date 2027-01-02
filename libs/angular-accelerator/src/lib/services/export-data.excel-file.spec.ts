import { ColumnType } from '../model/column-type.model'
import { downloadedWorkbook, observeDownload, setupExportService } from './export-data.spec-setup'

const COLUMNS = [{ id: 'name', nameKey: 'COL_NAME', columnType: ColumnType.STRING }]
const ROWS = [{ name: 'Ann' }]
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function setup(translations: Record<string, unknown> = {}) {
  return { ...setupExportService('en', { COL_NAME: 'Name', ...translations }), download: observeDownload() }
}

async function exportAs(fileName: string) {
  const context = setup()
  const get = vi.spyOn(context.translateService, 'get')
  await context.service.exportToExcel(COLUMNS, ROWS, fileName)
  return { get, download: context.download }
}

describe('ExportDataService Excel file', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('given a file name with xlsx extension, when exported to excel, then an xlsx file of that name is downloaded', async () => {
    const { download } = await exportAs('report.xlsx')

    expect(download.links.map((link) => link.download)).toStrictEqual(['report.xlsx'])
    expect(download.blobs[0].type).toBe(XLSX_TYPE)
  })

  it.each([
    ['report', 'report.xlsx'],
    ['report.XLSX', 'report.xlsx'],
    ['report.xlsx.backup', 'report_xlsx_backup.xlsx'],
    ['data export (Q1/2024).xlsx', 'data_export__Q1_2024_.xlsx'],
    ['Übersicht ２０２４!.xlsx', 'Übersicht_２０２４_.xlsx'],
  ])('given the file name %s, when exported to excel, then the download is named %s', async (fileName, expected) => {
    const { download } = await exportAs(fileName)

    expect(download.links.map((link) => link.download)).toStrictEqual([expected])
  })

  it('given a file name with spaces and dashes, when exported to excel, then download, sheet and table use underscores', async () => {
    const { get, download } = await exportAs('my report-2024.xlsx')

    const workbook = await downloadedWorkbook(download.blobs)
    expect(download.links[0].download).toBe('my_report_2024.xlsx')
    expect(get).toHaveBeenCalledWith('OCX_DATA_EXPORT.EXCEL_SHEET_NAME', { fileName: 'my_report_2024' })
    expect(workbook.worksheets[0].name).toBe('my_report_2024_sheet')
    expect(workbook.worksheets[0].getTable('my_report_2024_table')).toBeDefined()
  })

  it('given a file name starting with digits, when exported to excel, then only the table name loses them', async () => {
    const { get, download } = await exportAs('2024report')

    const workbook = await downloadedWorkbook(download.blobs)
    expect(download.links[0].download).toBe('2024report.xlsx')
    expect(get).toHaveBeenCalledWith('OCX_DATA_EXPORT.EXCEL_TABLE_NAME', { fileName: 'report' })
    expect(workbook.worksheets[0].getTable('report_table')).toBeDefined()
  })

  it('given a file name with non-ASCII letters, when exported to excel, then the table name is requested in ASCII', async () => {
    const { get } = await exportAs('Übersicht.xlsx')

    expect(get).toHaveBeenCalledWith('OCX_DATA_EXPORT.EXCEL_TABLE_NAME', { fileName: '_bersicht' })
  })

  it('given no columns, when exported to excel, then nothing is downloaded', async () => {
    const { service, download } = setup()
    const createElement = vi.spyOn(document, 'createElement')

    await service.exportToExcel([], ROWS, 'report.xlsx')

    expect(createElement).not.toHaveBeenCalled()
    expect(download.blobs).toStrictEqual([])
  })

  it('given a translated sheet name, when exported to excel, then the workbook has exactly that worksheet', async () => {
    const { service, download } = setup({ OCX_DATA_EXPORT: { EXCEL_SHEET_NAME: 'Export', EXCEL_TABLE_NAME: 'Data' } })

    await service.exportToExcel(COLUMNS, ROWS, 'report.xlsx')

    const workbook = await downloadedWorkbook(download.blobs)
    expect(workbook.worksheets.map((worksheet) => worksheet.name)).toStrictEqual(['Export'])
  })
})
