import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import * as ExcelJS from '@protobi/exceljs'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { ColumnType } from '../model/column-type.model'
import { DateUtils } from '../utils/dateutils'
import { ExportDataService } from './export-data.service'
import { captureDownloadBlob } from './export-data.spec-setup'

const EPOCH_MILLIS = 1700000000000
const DATE_OBJECT = new Date(EPOCH_MILLIS)
const DATE_BEFORE_YEAR_ZERO = new Date(Date.UTC(-43, 2, 15, 12))

const TRANSLATIONS = {
  en: {
    COLUMN_HEADER_NAME: { DATE: 'Date' },
    OCX_DATA_EXPORT: { EXCEL_SHEET_NAME: 'Sheet', EXCEL_TABLE_NAME: 'Table' },
  },
}

function columnsOf(columnType: ColumnType) {
  return [{ id: 'date', nameKey: 'COLUMN_HEADER_NAME.DATE', columnType }]
}

function setup() {
  TestBed.configureTestingModule({
    providers: [
      ExportDataService,
      DateUtils,
      { provide: LOCALE_ID, useValue: 'en' },
      provideTranslateTestingService(TRANSLATIONS),
    ],
  })
  TestBed.inject(TranslateService).use('en')
  return {
    service: TestBed.inject(ExportDataService),
    dateUtils: TestBed.inject(DateUtils),
    capture: captureDownloadBlob(),
  }
}

async function readFirstExcelCell(blob: Blob): Promise<ExcelJS.CellValue> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await blob.arrayBuffer())
  return workbook.worksheets[0].getCell('A2').value
}

describe('ExportDataService date values', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    ['epoch milliseconds', ColumnType.DATE, EPOCH_MILLIS],
    ['a Date object', ColumnType.RELATIVE_DATE, DATE_OBJECT],
    ['a Date object before year zero', ColumnType.DATE, DATE_BEFORE_YEAR_ZERO],
  ])('given %s, when exported as csv, then the cell shows the localized date', async (_kind, columnType, value) => {
    const { service, dateUtils, capture } = setup()

    await service.exportCsv(columnsOf(columnType), [{ date: value }], 'test.csv')

    expect(await capture.blob().text()).toContain(`Date\r\n"${dateUtils.localizedDate(value)}"`)
  })

  it.each([
    ['epoch milliseconds', ColumnType.DATE, EPOCH_MILLIS],
    ['a Date object', ColumnType.RELATIVE_DATE, DATE_OBJECT],
    ['a Date object before year zero', ColumnType.RELATIVE_DATE, DATE_BEFORE_YEAR_ZERO],
  ])('given %s, when exported to excel, then the cell shows the localized date', async (_kind, columnType, value) => {
    const { service, dateUtils, capture } = setup()

    await service.exportToExcel(columnsOf(columnType), [{ date: value }], 'test.xlsx')

    expect(await readFirstExcelCell(capture.blob())).toBe(dateUtils.localizedDate(value))
  })

  it('given a value that is not a date, when exported as csv, then the export is rejected instead of writing a made-up date', async () => {
    const { service } = setup()

    await expect(service.exportCsv(columnsOf(ColumnType.DATE), [{ date: true }], 'test.csv')).rejects.toThrow(
      RangeError
    )
  })
})
