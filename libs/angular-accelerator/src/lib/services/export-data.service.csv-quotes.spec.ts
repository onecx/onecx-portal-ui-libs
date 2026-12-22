import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { ColumnType } from '../model/column-type.model'
import { DateUtils } from '../utils/dateutils'
import { ExportDataService } from './export-data.service'

class ElementMock {
  attributes: Record<string, string> = {}
  setAttribute(name: string, value: string) {
    this.attributes[name] = value
  }
  click() {
    // do click
  }
}

let blobs: Blob[] = []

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
  translations = TRANSLATIONS
): Promise<string> {
  initTestBed(locale, translations)
  translateService.use(locale)
  blobs = []
  const mock = new ElementMock()
  jest.spyOn(document, 'createElement').mockReturnValue(mock as unknown as HTMLAnchorElement)
  jest.spyOn(URL, 'createObjectURL').mockImplementation((obj: MediaSource | Blob) => {
    blobs.push(obj as Blob)
    return (blobs.length - 1).toString()
  })
  await exportDataService.exportCsv(COLUMNS, data, 'test.csv')
  return blobs[Number(mock.attributes['href'])].text()
}

describe('ExportDataService', () => {
  describe('exportCsv quote escaping (RFC 4180)', () => {
    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('given a value with a double quote and no delimiter or line break, when exported as csv, then the field is enclosed in quotes with doubled inner quotes', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 'He said "hi"', description: '' }])
      expect(csv).toContain('"He said ""hi"""')
    })

    it('given a value with a double quote, when exported as csv, then the value is exported as an enclosed field with doubled inner quotes', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 'Name A"Name B', description: '' }])
      expect(csv).toContain('"Name A""Name B"')
    })

    it('given a value with delimiter and double quote, when exported as csv with locale en, then the field is enclosed in quotes with doubled inner quotes', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 'a,b"c', description: '' }])
      expect(csv).toContain('"a,b""c"')
    })

    it('given a value with a double quote, when exported as csv with locale de, then the semicolon delimiter and the quoted field are used', async () => {
      const csv = await exportCsvAndRead('de', [{ name: 'Name A"Name B', description: 'text' }])
      expect(csv).toContain('"Name A""Name B";text')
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

    it('given a number value, when exported as csv, then the field contains the number string', async () => {
      const csv = await exportCsvAndRead('en', [{ name: 42, description: '' }])
      expect(csv).toContain('Name,Description\r\n42,')
    })

    it('given a boolean value, when exported as csv, then the field contains the boolean string', async () => {
      const csv = await exportCsvAndRead('en', [{ name: true, description: '' }])
      expect(csv).toContain('Name,Description\r\ntrue,')
    })

    it('given an object value, when exported as csv, then the field contains its string form', async () => {
      const csv = await exportCsvAndRead('en', [{ name: { a: 1 }, description: '' }])
      expect(csv).toContain('Name,Description\r\n[object Object],')
    })
  })
})
