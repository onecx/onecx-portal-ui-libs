import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { ColumnType } from '../model/column-type.model'
import { DateUtils } from '../utils/dateutils'
import { ExportDataService } from './export-data.service'
import { captureDownloadBlob } from './export-data.spec-setup'

let translateService: TranslateService
let exportDataService: ExportDataService

const TRANSLATIONS = {
  en: { COLUMN_HEADER_NAME: { NAME: 'Name', DESCRIPTION: 'Description' } },
  de: { COLUMN_HEADER_NAME: { NAME: 'Name', DESCRIPTION: 'Beschreibung' } },
}
const QUOTED_HEADER_TRANSLATIONS = {
  en: { COLUMN_HEADER_NAME: { NAME: 'The "Name"', DESCRIPTION: 'Description' } },
}

const COLUMNS = [
  { id: 'name', nameKey: 'COLUMN_HEADER_NAME.NAME', columnType: ColumnType.STRING },
  { id: 'description', nameKey: 'COLUMN_HEADER_NAME.DESCRIPTION', columnType: ColumnType.STRING },
]

function initTestBed(locale: string, translations: typeof TRANSLATIONS | typeof QUOTED_HEADER_TRANSLATIONS) {
  TestBed.configureTestingModule({
    providers: [
      ExportDataService,
      DateUtils,
      { provide: LOCALE_ID, useValue: locale },
      provideTranslateTestingService(translations),
    ],
  })
  translateService = TestBed.inject(TranslateService)
  exportDataService = TestBed.inject(ExportDataService)
}

async function exportCsvAndRead(
  locale: string,
  data: Record<string, unknown>[],
  translations: typeof TRANSLATIONS | typeof QUOTED_HEADER_TRANSLATIONS = TRANSLATIONS
): Promise<string> {
  initTestBed(locale, translations)
  translateService.use(locale)
  const capture = captureDownloadBlob()
  await exportDataService.exportCsv(COLUMNS, data, 'test.csv')
  return capture.blob().text()
}

describe('ExportDataService', () => {
  describe('exportCsv quote escaping (RFC 4180)', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it.each([
      [
        'given a value with a double quote and no delimiter or line break, when exported as csv, then the field is enclosed in quotes with doubled inner quotes',
        'en',
        'He said "hi"',
        '',
        '"He said ""hi"""',
      ],
      [
        'given a value with delimiter and double quote, when exported as csv with locale en, then the field is enclosed in quotes with doubled inner quotes',
        'en',
        'a,b"c',
        '',
        '"a,b""c"',
      ],
      [
        'given a value with a double quote, when exported as csv with locale de, then the semicolon delimiter and the quoted field are used',
        'de',
        'Name A"Name B',
        'text',
        '"Name A""Name B";text',
      ],
    ])('%s', async (_title, locale, name, description, expected) => {
      const csv = await exportCsvAndRead(locale, [{ name, description }])
      expect(csv).toContain(expected)
    })

    it('given a header containing a double quote, when exported as csv, then the header cell is enclosed in quotes with doubled inner quotes', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 'plain text', description: '' }], QUOTED_HEADER_TRANSLATIONS)
      expect(csv).toContain('"The ""Name""",Description')
    })

    it('given a plain value, when exported as csv, then the field is not enclosed in quotes', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 'plain text', description: '' }])
      expect(csv).toContain('plain text')
      expect(csv).not.toContain('"plain text"')
    })

    it('given null and undefined values, when exported as csv, then the fields stay empty and unquoted', async () => {
      const csv = await exportCsvAndRead('en', [{ name: null, description: undefined }])
      expect(csv).toContain('Name,Description\r\n,')
    })

    it('given only a null value, when exported as csv, then that single field stays empty', async () => {
      const csv = await exportCsvAndRead('en', [{ name: null, description: 'text' }])
      expect(csv).toContain('Name,Description\r\n,text')
    })

    it('given only an undefined value, when exported as csv, then that single field stays empty', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 'text', description: undefined }])
      expect(csv).toContain('Name,Description\r\ntext,')
    })

    it('given number and boolean values, when exported as csv, then they are serialized as plain text without quotes', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 42, description: true }])
      expect(csv).toContain('Name,Description\r\n42,true')
      expect(csv).not.toContain('"42"')
    })

    it('given an object value, when exported as csv, then it is serialized as plain text without quotes', async () => {
      const csv = await exportCsvAndRead('en', [{ name: { a: 1 }, description: 'text' }])
      expect(csv).toContain('Name,Description\r\n[object Object],text')
    })
  })
})
