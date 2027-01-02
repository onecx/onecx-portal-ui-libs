import { ColumnType } from '../model/column-type.model'
import { downloadedText, observeDownload, setupExportService } from './export-data.spec-setup'

const BOM = '﻿'
const TRANSLATIONS = { COL_NAME: 'Name', COL_AGE: 'Age', COL_CITY: 'City' }
const NAME = { id: 'name', nameKey: 'COL_NAME', columnType: ColumnType.STRING }
const AGE = { id: 'age', nameKey: 'COL_AGE', columnType: ColumnType.NUMBER }
const CITY = { id: 'address.city', nameKey: 'COL_CITY', columnType: ColumnType.STRING }

function setup(locale: string) {
  return { ...setupExportService(locale, TRANSLATIONS), download: observeDownload() }
}

describe('ExportDataService CSV structure', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('given the locale en, when people are exported as csv, then a comma separated file with BOM, header and CRLF is downloaded', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([NAME, AGE], [{ name: 'Ann', age: 30 }], 'people.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name,Age\r\nAnn,30`)
    expect(download.links.map((link) => link.download)).toStrictEqual(['people.csv'])
  })

  it('given an export, when the file is downloaded, then the link points to a utf-8 csv file', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([NAME], [{ name: 'Ann' }], 'people.csv')

    expect(download.blobs[0].type).toBe('text/csv;charset=utf-8;')
    expect(download.links[0].getAttribute('href')).toBe('blob:export')
  })

  it('given an export, when the download has started, then the object URL is released', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([NAME], [{ name: 'Ann' }], 'people.csv')

    await vi.waitFor(() => expect(download.revokeObjectURL).toHaveBeenCalledWith('blob:export'))
  })

  it('given several rows, when exported as csv, then each row is a line of its own', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([NAME], [{ name: 'Ann' }, { name: 'Bob' }], 'people.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name\r\nAnn\r\nBob`)
  })

  it('given the locale de, when people are exported as csv, then the fields are separated by semicolons', async () => {
    const { service, download } = setup('de')

    await service.exportCsv([NAME, AGE], [{ name: 'Ann', age: 30 }], 'people.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name;Age\r\nAnn;30`)
  })

  it('given a regional German locale, when people are exported as csv, then the fields are separated by semicolons', async () => {
    const { service, download } = setup('de-AT')

    await service.exportCsv([NAME, AGE], [{ name: 'Ann', age: 30 }], 'people.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name;Age\r\nAnn;30`)
  })

  it('given the locale en and a value with a comma, when exported as csv, then the field is quoted', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([NAME], [{ name: 'a,b' }], 'people.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name\r\n"a,b"`)
  })

  it('given the locale de, when values with a comma and a semicolon are exported, then only the semicolon value is quoted', async () => {
    const { service, download } = setup('de')

    await service.exportCsv([NAME], [{ name: 'a,b' }, { name: 'x;y' }], 'people.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name\r\na,b\r\n"x;y"`)
  })

  it('given values with line breaks, when exported as csv, then they are quoted and stay single records', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([NAME], [{ name: 'line1\nline2' }, { name: 'a\rb' }], 'people.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name\r\n"line1\nline2"\r\n"a\rb"`)
  })

  it('given a plain value and a null value, when exported as csv, then the text is unquoted and the null field is empty', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([NAME, AGE, CITY], [{ name: 'hello world', age: null, address: { city: 'Bonn' } }], 'a.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}Name,Age,City\r\nhello world,,Bonn`)
  })

  it('given a column with a nested field path, when exported as csv, then the cell holds the nested value', async () => {
    const { service, download } = setup('en')

    await service.exportCsv([CITY], [{ address: { city: 'Berlin' } }], 'cities.csv')

    expect(await downloadedText(download.blobs)).toBe(`${BOM}City\r\nBerlin`)
  })

  it('given no columns, when exported as csv, then the export resolves without a download', async () => {
    const { service, download } = setup('en')
    const createElement = vi.spyOn(document, 'createElement')

    await expect(service.exportCsv([], [{ name: 'Ann' }], 'people.csv')).resolves.toBeUndefined()

    expect(createElement).not.toHaveBeenCalled()
    expect(download.blobs).toStrictEqual([])
  })
})
