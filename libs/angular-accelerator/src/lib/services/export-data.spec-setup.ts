import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import * as ExcelJS from '@protobi/exceljs'
import { DateUtils } from '../utils/dateutils'
import { ExportDataService } from './export-data.service'

export class ElementMock {
  attributes: Record<string, string> = {}
  setAttribute(name: string, value: string) {
    this.attributes[name] = value
  }
  click() {
    // do click
  }
}

export type DownloadCapture = {
  /** The blob passed to the mocked `URL.createObjectURL` during the export. */
  blob: () => Blob
  /** The mocked download link the export service created and configured. */
  downloadLink: ElementMock
}

/**
 * Mocks `document.createElement` and `URL.createObjectURL` so the download performed by an
 * export service can be inspected: the created blob is returned by `blob()`, the link the
 * service configured by `downloadLink.attributes`.
 */
export function captureDownloadBlob(): DownloadCapture {
  let capturedBlob: Blob | undefined
  const downloadLink = new ElementMock()
  vi.spyOn(document, 'createElement').mockReturnValue(downloadLink as unknown as HTMLAnchorElement)
  vi.spyOn(URL, 'createObjectURL').mockImplementation((obj: MediaSource | Blob) => {
    capturedBlob = obj as Blob
    return 'blob:mock-url'
  })
  return {
    blob: () => {
      if (!capturedBlob) {
        throw new Error('No blob captured')
      }
      return capturedBlob
    },
    downloadLink,
  }
}

export const TRANSLATE_EXCEL_NAMES = {
  EXCEL_SHEET_NAME: '{{fileName}}_sheet',
  EXCEL_TABLE_NAME: '{{fileName}}_table',
}

export function setupExportService(locale: string, translations: Record<string, unknown>) {
  TestBed.configureTestingModule({
    providers: [
      ExportDataService,
      { provide: LOCALE_ID, useValue: locale },
      provideTranslateTestingService({ [locale]: { OCX_DATA_EXPORT: TRANSLATE_EXCEL_NAMES, ...translations } }),
    ],
  })
  const translateService = TestBed.inject(TranslateService)
  translateService.use(locale)
  return {
    service: TestBed.inject(ExportDataService),
    dateUtils: TestBed.inject(DateUtils),
    translateService,
  }
}

/**
 * Lets the real download anchor be created and records what a browser would receive: the clicked anchor and
 * the blob behind its object URL. Undo with `vi.restoreAllMocks()`.
 */
export function observeDownload() {
  const blobs: Blob[] = []
  const links: HTMLAnchorElement[] = []
  vi.spyOn(URL, 'createObjectURL').mockImplementation((source) => {
    if (source instanceof Blob) blobs.push(source)
    return 'blob:export'
  })
  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    links.push(this)
  })
  return { blobs, links, revokeObjectURL }
}

/** The text of the downloaded file, including a byte order mark. */
export async function downloadedText(blobs: Blob[]): Promise<string> {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(await blobs[0].arrayBuffer())
}

export async function downloadedWorkbook(blobs: Blob[]): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await blobs[0].arrayBuffer())
  return workbook
}
