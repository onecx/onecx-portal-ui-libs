import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import * as ExcelJS from '@protobi/exceljs'
import { of } from 'rxjs'
import { ColumnType } from '../model/column-type.model'
import { DateUtils } from '../utils/dateutils'
import { ExportDataService } from './export-data.service'

describe('ExportDataService', () => {
  class ElementMock {
    attributes: Record<string, unknown> = {}
    setAttribute(name: string, value: unknown) {
      this.attributes[name] = value
    }
    click() {
      // do click
    }
  }

  function removeWhitespaces(str: string) {
    return str.replace(/\s+/g, '')
  }

  let blobs: Blob[] = []

  let translateService: TranslateService
  let exportDataService: ExportDataService
  let dateUtils: DateUtils

  const ENGLISH_LANGUAGE = 'en'
  const ENGLISH_TRANSLATIONS = {
    SOME_STATUS: 'some status',
    STATUS_EXAMPLE: 'some status example',
    STATUS_NAME_1: 'status name 1',
    STATUS_NAME_2: 'status name 2',
    STATUS_NAME_3: 'status name 3',
    OCX_DATA_EXPORT: {
      EXCEL_TABLE_NAME: '{{fileName}}_table',
      EXCEL_SHEET_NAME: '{{fileName}}_sheet',
    },
    COLUMN_HEADER_NAME: {
      NAME: 'Name',
      STATUS: 'Status',
      DESCRIPTION: 'Description',
      RESPONSIBLE: 'Responsible',
      START_DATE: 'Start date',
      END_DATE: 'End date',
      MODIFICATION_DATE: 'Modification date',
      CREATION_USER: 'Creation user',
      TEST_NUMBER: 'Test number',
    },
  }

  const GERMAN_LANGUAGE = 'de'
  const GERMAN_TRANSLATIONS = {
    SOME_STATUS: 'irgendein Status',
    STATUS_EXAMPLE: 'irgendein Beispielstatus',
    STATUS_NAME_1: 'Status Name 1',
    STATUS_NAME_2: 'Status Name 2',
    STATUS_NAME_3: 'Status Name 3',
    OCX_DATA_EXPORT: {
      EXCEL_TABLE_NAME: '{{fileName}}_table',
      EXCEL_SHEET_NAME: '{{fileName}}_sheet',
    },
    COLUMN_HEADER_NAME: {
      NAME: 'Name',
      STATUS: 'Status',
      DESCRIPTION: 'Beschreibung',
      RESPONSIBLE: 'Verantwortlich',
      START_DATE: 'Startdatum',
      END_DATE: 'Enddatum',
      MODIFICATION_DATE: 'Änderungsdatum',
      CREATION_USER: 'Erstellungsbenutzer',
      TEST_NUMBER: 'Testnummer',
    },
  }

  const TRANSLATIONS = {
    [ENGLISH_LANGUAGE]: ENGLISH_TRANSLATIONS,
    [GERMAN_LANGUAGE]: GERMAN_TRANSLATIONS,
  }

  const mockData = [
    {
      version: 0,
      creationDate: '2023-09-12T09:34:11.997048Z',
      creationUser: 'creation user',
      modificationDate: '2023-09-12T09:34:11.997048Z',
      modificationUser: '',
      id: '195ee34e-41c6-47b7-8fc4-3f245dee7651',
      name: 'some name',
      description: '',
      status: 'SOME_STATUS',
      responsible: 'someone responsible',
      endDate: '2023-09-14T09:34:09Z',
      startDate: '2023-09-13T09:34:05Z',
      imagePath: '/path/to/image',
      testNumber: '1',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:33:58.544494Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:33:58.544494Z',
      modificationUser: '',
      id: '5f8bb05b-d089-485e-a234-0bb6ff25234e',
      name: 'example',
      description: 'example description',
      status: 'STATUS_EXAMPLE',
      responsible: '',
      endDate: '2023-09-13T09:33:55Z',
      startDate: '2023-09-12T09:33:53Z',
      imagePath: '',
      testNumber: '3.141',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 1',
      description: '',
      status: 'STATUS_NAME_1',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: '123456789',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 2',
      description: '',
      status: 'STATUS_NAME_2',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: '12345.6789',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 3',
      description: '',
      status: 'STATUS_NAME_3',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: '7.1',
    },
  ]
  const mockDataWithUndefinedDateValues = [
    {
      version: 0,
      creationDate: '2023-09-12T09:34:11.997048Z',
      creationUser: 'creation user',
      modificationDate: '2023-09-12T09:34:11.997048Z',
      modificationUser: '',
      id: '195ee34e-41c6-47b7-8fc4-3f245dee7651',
      name: 'some name',
      description: '',
      status: 'SOME_STATUS',
      responsible: 'someone responsible',
      endDate: '2023-09-14T09:34:09Z',
      startDate: '2023-09-13T09:34:05Z',
      imagePath: '/path/to/image',
      testNumber: '1',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:33:58.544494Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:33:58.544494Z',
      modificationUser: '',
      id: '5f8bb05b-d089-485e-a234-0bb6ff25234e',
      name: 'example',
      description: 'example description',
      status: 'STATUS_EXAMPLE',
      responsible: '',
      endDate: '2023-09-13T09:33:55Z',
      startDate: '2023-09-12T09:33:53Z',
      imagePath: '',
      testNumber: '3.141',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 1',
      description: '',
      status: 'STATUS_NAME_1',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: '123456789',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 2',
      description: '',
      status: 'STATUS_NAME_2',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: undefined,
      imagePath: '',
      testNumber: '12345.6789',
    },
    {
      version: 0,
      creationDate: undefined,
      creationUser: '',
      modificationDate: undefined,
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 3',
      description: '',
      status: 'STATUS_NAME_3',
      responsible: '',
      endDate: undefined,
      startDate: undefined,
      imagePath: '',
      testNumber: '7.1',
    },
  ]
  const mockColumns = [
    {
      columnType: ColumnType.STRING,
      id: 'name',
      nameKey: 'COLUMN_HEADER_NAME.NAME',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.STRING,
      id: 'description',
      nameKey: 'COLUMN_HEADER_NAME.DESCRIPTION',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.DATE,
      id: 'startDate',
      nameKey: 'COLUMN_HEADER_NAME.START_DATE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.DATE,
      id: 'endDate',
      nameKey: 'COLUMN_HEADER_NAME.END_DATE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.TRANSLATION_KEY,
      id: 'status',
      nameKey: 'COLUMN_HEADER_NAME.STATUS',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.STRING,
      id: 'responsible',
      nameKey: 'COLUMN_HEADER_NAME.RESPONSIBLE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.RELATIVE_DATE,
      id: 'modificationDate',
      nameKey: 'COLUMN_HEADER_NAME.MODIFICATION_DATE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.STRING,
      id: 'creationUser',
      nameKey: 'COLUMN_HEADER_NAME.CREATION_USER',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.NUMBER,
      id: 'testNumber',
      nameKey: 'COLUMN_HEADER_NAME.TEST_NUMBER',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
  ]

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [ExportDataService, DateUtils, provideTranslateTestingService(TRANSLATIONS)],
    }).compileComponents()

    translateService = TestBed.inject(TranslateService)
    exportDataService = TestBed.inject(ExportDataService)
    dateUtils = TestBed.inject(DateUtils)

    blobs = []
  })

  it('should export data as csv in en', async () => {
    translateService.use('en')
    ;(<any>exportDataService).locale = 'en'
    ;(<any>dateUtils).locale = 'en'

    const expectedCsv =
      'Name,Description,Start date,End date,Status,Responsible,Modification date,Creation user,Test number' +
      '\r\nsome name,,' +
      '"' +
      dateUtils.localizedDate('2023-09-13T09:34:05Z') +
      '"' +
      ',' +
      '"' +
      dateUtils.localizedDate('2023-09-14T09:34:09Z') +
      '"' +
      ',some status,someone responsible,' +
      '"' +
      dateUtils.localizedDate('2023-09-12T09:34:11.997048Z') +
      '"' +
      ',creation user,1' +
      '\r\nexample,example description,' +
      '"' +
      dateUtils.localizedDate('2023-09-12T09:33:53Z') +
      '"' +
      ',' +
      '"' +
      dateUtils.localizedDate('2023-09-13T09:33:55Z') +
      '"' +
      ',some status example,,' +
      '"' +
      dateUtils.localizedDate('2023-09-12T09:33:58.544494Z') +
      '"' +
      ',,3.141' +
      '\r\nname 1,,' +
      '"' +
      dateUtils.localizedDate('2023-09-14T09:34:22Z') +
      '"' +
      ',' +
      '"' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      '"' +
      ',status name 1,,' +
      '"' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      '"' +
      ',,123456789' +
      '\r\nname 2,,' +
      '"' +
      dateUtils.localizedDate('2023-09-14T09:34:22Z') +
      '"' +
      ',' +
      '"' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      '"' +
      ',status name 2,,' +
      '"' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      '"' +
      ',,12345.6789' +
      '\r\nname 3,,' +
      '"' +
      dateUtils.localizedDate('2023-09-14T09:34:22Z') +
      '"' +
      ',' +
      '"' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      '"' +
      ',status name 3,,' +
      '"' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      '"' +
      ',,7.1'
    const expectedFilename = 'some-test.csv'
    const mock = new ElementMock()

    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, mockData, 'some-test.csv')

    expect(removeWhitespaces(expectedCsv)).toEqual(
      removeWhitespaces(await blobs[Number(mock.attributes['href'])].text())
    )
    expect(expectedFilename).toEqual(mock.attributes['download'])
  })

  it('should export data as csv in en which contains data of date fields that are undefined', async () => {
    translateService.use('en')
    ;(<any>exportDataService).locale = 'en'
    ;(<any>dateUtils).locale = 'en'

    const expectedCsv =
      'Name,Description,Start date,End date,Status,Responsible,Modification date,Creation user,Test number' +
      '\r\nsome name,,' +
      generateCsvContentForDate('2023-09-13T09:34:05Z', dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-14T09:34:09Z', dateUtils) +
      ',some status,someone responsible,' +
      generateCsvContentForDate('2023-09-12T09:34:11.997048Z', dateUtils) +
      ',creation user,1' +
      '\r\nexample,example description,' +
      generateCsvContentForDate('2023-09-12T09:33:53Z', dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-13T09:33:55Z', dateUtils) +
      ',some status example,,' +
      generateCsvContentForDate('2023-09-12T09:33:58.544494Z', dateUtils) +
      ',,3.141' +
      '\r\nname 1,,' +
      generateCsvContentForDate('2023-09-14T09:34:22Z', dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-15T09:34:24Z', dateUtils) +
      ',status name 1,,' +
      generateCsvContentForDate('2023-09-12T09:34:27.184086Z', dateUtils) +
      ',,123456789' +
      '\r\nname 2,,' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-15T09:34:24Z', dateUtils) +
      ',status name 2,,' +
      generateCsvContentForDate('2023-09-12T09:34:27.184086Z', dateUtils) +
      ',,12345.6789' +
      '\r\nname 3,,' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',status name 3,,' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',,7.1'
    const expectedFilename = 'some-test.csv'
    const mock = new ElementMock()

    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, mockDataWithUndefinedDateValues, 'some-test.csv')

    expect(removeWhitespaces(expectedCsv)).toEqual(
      removeWhitespaces(await blobs[Number(mock.attributes['href'])].text())
    )
    expect(expectedFilename).toEqual(mock.attributes['download'])
  })

  it('should export data as csv in en which contains data of date fields that are undefined', async () => {
    translateService.use('en')
    ;(<any>exportDataService).locale = 'en'
    ;(<any>dateUtils).locale = 'en'

    const expectedCsv =
      'Name,Description,Start date,End date,Status,Responsible,Modification date,Creation user,Test number' +
      '\r\nsome name,,' +
      generateCsvContentForDate('2023-09-13T09:34:05Z', dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-14T09:34:09Z', dateUtils) +
      ',some status,someone responsible,' +
      generateCsvContentForDate('2023-09-12T09:34:11.997048Z', dateUtils) +
      ',creation user,1' +
      '\r\nexample,example description,' +
      generateCsvContentForDate('2023-09-12T09:33:53Z', dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-13T09:33:55Z', dateUtils) +
      ',some status example,,' +
      generateCsvContentForDate('2023-09-12T09:33:58.544494Z', dateUtils) +
      ',,3.141' +
      '\r\nname 1,,' +
      generateCsvContentForDate('2023-09-14T09:34:22Z', dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-15T09:34:24Z', dateUtils) +
      ',status name 1,,' +
      generateCsvContentForDate('2023-09-12T09:34:27.184086Z', dateUtils) +
      ',,123456789' +
      '\r\nname 2,,' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',' +
      generateCsvContentForDate('2023-09-15T09:34:24Z', dateUtils) +
      ',status name 2,,' +
      generateCsvContentForDate('2023-09-12T09:34:27.184086Z', dateUtils) +
      ',,12345.6789' +
      '\r\nname 3,,' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',status name 3,,' +
      generateCsvContentForDate(undefined, dateUtils) +
      ',,7.1'
    const expectedFilename = 'some-test.csv'
    const mock = new ElementMock()

    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, mockDataWithUndefinedDateValues, 'some-test.csv')

    expect(removeWhitespaces(expectedCsv)).toEqual(
      removeWhitespaces(await blobs[Number(mock.attributes['href'])].text())
    )
    expect(expectedFilename).toEqual(mock.attributes['download'])
  })

  it('should export data as csv in de', async () => {
    translateService.use('de')
    ;(<any>exportDataService).locale = 'de'
    ;(<any>dateUtils).locale = 'de'

    const expectedFilename = 'some-test.csv'
    const expectedCsv =
      'Name;Beschreibung;Startdatum;Enddatum;Status;Verantwortlich;Änderungsdatum;Erstellungsbenutzer;Testnummer' +
      '\r\nsome name;;' +
      dateUtils.localizedDate('2023-09-13T09:34:05Z') +
      ';' +
      dateUtils.localizedDate('2023-09-14T09:34:09Z') +
      ';irgendein Status;someone responsible;' +
      dateUtils.localizedDate('2023-09-12T09:34:11.997048Z') +
      ';creation user;1' +
      '\r\nexample;example description;' +
      dateUtils.localizedDate('2023-09-12T09:33:53Z') +
      ';' +
      dateUtils.localizedDate('2023-09-13T09:33:55Z') +
      ';irgendein Beispielstatus;;' +
      dateUtils.localizedDate('2023-09-12T09:33:58.544494Z') +
      ';;3.141' +
      '\r\nname 1;;' +
      dateUtils.localizedDate('2023-09-14T09:34:22Z') +
      ';' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      ';Status Name 1;;' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      ';;123456789' +
      '\r\nname 2;;' +
      dateUtils.localizedDate('2023-09-14T09:34:22Z') +
      ';' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      ';Status Name 2;;' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      ';;12345.6789' +
      '\r\nname 3;;' +
      dateUtils.localizedDate('2023-09-14T09:34:22Z') +
      ';' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      ';Status Name 3;;' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      ';;7.1'
    const mock = new ElementMock()

    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, mockData, 'some-test.csv')

    expect(removeWhitespaces(expectedCsv)).toEqual(
      removeWhitespaces(await blobs[Number(mock.attributes['href'])].text())
    )
    expect(expectedFilename).toEqual(mock.attributes['download'])
  })
  it('should export data as csv in de which contains data of date fields that are undefined', async () => {
    translateService.use('de')
    ;(<any>exportDataService).locale = 'de'
    ;(<any>dateUtils).locale = 'de'

    const expectedFilename = 'some-test.csv'
    const expectedCsv =
      'Name;Beschreibung;Startdatum;Enddatum;Status;Verantwortlich;Änderungsdatum;Erstellungsbenutzer;Testnummer' +
      '\r\nsome name;;' +
      dateUtils.localizedDate('2023-09-13T09:34:05Z') +
      ';' +
      dateUtils.localizedDate('2023-09-14T09:34:09Z') +
      ';irgendein Status;someone responsible;' +
      dateUtils.localizedDate('2023-09-12T09:34:11.997048Z') +
      ';creation user;1' +
      '\r\nexample;example description;' +
      dateUtils.localizedDate('2023-09-12T09:33:53Z') +
      ';' +
      dateUtils.localizedDate('2023-09-13T09:33:55Z') +
      ';irgendein Beispielstatus;;' +
      dateUtils.localizedDate('2023-09-12T09:33:58.544494Z') +
      ';;3.141' +
      '\r\nname 1;;' +
      dateUtils.localizedDate('2023-09-14T09:34:22Z') +
      ';' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      ';Status Name 1;;' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      ';;123456789' +
      '\r\nname 2;;' +
      dateUtils.localizedDate(undefined) +
      ';' +
      dateUtils.localizedDate('2023-09-15T09:34:24Z') +
      ';Status Name 2;;' +
      dateUtils.localizedDate('2023-09-12T09:34:27.184086Z') +
      ';;12345.6789' +
      '\r\nname 3;;' +
      dateUtils.localizedDate(undefined) +
      ';' +
      dateUtils.localizedDate(undefined) +
      ';Status Name 3;;' +
      dateUtils.localizedDate(undefined) +
      ';;7.1'

    const mock = new ElementMock()

    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, mockDataWithUndefinedDateValues, 'some-test.csv')

    expect(removeWhitespaces(expectedCsv)).toEqual(
      removeWhitespaces(await blobs[Number(mock.attributes['href'])].text())
    )
    expect(expectedFilename).toEqual(mock.attributes['download'])
  })

  it('should replace one double quotes with two double quotes', async () => {
    const data = [{ name: 'Name A"Name B' }]
    const mock = new ElementMock()
    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, data, 'test.csv')
    const csv = await blobs[Number(mock.attributes['href'])].text()
    expect(csv).toContain('"Name A""Name B"')
  })

  it('should wrap in quotes if delimiter is present', async () => {
    const data = [{ name: 'Name A,Name B' }]
    const mock = new ElementMock()
    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, data, 'test.csv')
    const csv = await blobs[Number(mock.attributes['href'])].text()
    expect(csv).toContain('"Name A,Name B"')
  })

  it('should wrap in quotes if line break (`\n`) is present', async () => {
    const data = [{ name: 'Name A\nName B' }]
    const mock = new ElementMock()
    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, data, 'test.csv')
    const csv = await blobs[Number(mock.attributes['href'])].text()
    expect(csv).toContain('"Name A\nName B"')
  })

  it('should wrap in quotes if line break (`\r`) is present', async () => {
    const data = [{ name: 'Name A\rName B' }]
    const mock = new ElementMock()
    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, data, 'test.csv')
    const csv = await blobs[Number(mock.attributes['href'])].text()
    expect(csv).toContain('"Name A\rName B"')
  })

  it('should not wrap in quotes if not needed', async () => {
    const data = [{ name: 'Name A' }]
    const mock = new ElementMock()
    jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
    URL.createObjectURL = jest.fn().mockImplementation((b: Blob) => {
      blobs.push(b)
      return (blobs.length - 1).toString()
    })
    await exportDataService.exportCsv(mockColumns, data, 'test.csv')
    const csv = await blobs[Number(mock.attributes['href'])].text()
    expect(csv).toContain('Name A')
    expect(csv).not.toContain('"Name A"')
  })

  it('should not export csv if columns array is empty', async () => {
    translateService.use('en')
    URL.createObjectURL = jest.fn()

    await exportDataService.exportCsv([], mockData, 'test.csv')

    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  describe('exportToExcel', () => {
    const EXCEL_TEST_FILE_NAME = 'test-export.xlsx'

    let capturedExcelBlob: Blob | undefined

    async function setupExcelExport() {
      capturedExcelBlob = undefined

      const mock = new ElementMock()
      jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
      URL.createObjectURL = jest.fn().mockImplementation((blob: Blob) => {
        capturedExcelBlob = blob
        return 'blob:mock-url'
      })
      URL.revokeObjectURL = jest.fn()

      return mock
    }

    async function loadExcelWorkbook(): Promise<ExcelJS.Workbook> {
      if (!capturedExcelBlob) {
        throw new Error('No Excel blob captured. Did you call setupExcelExport?')
      }
      const buffer = await capturedExcelBlob.arrayBuffer()
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(Buffer.from(buffer) as any)
      return workbook
    }

    function getWorksheetTable(worksheet: ExcelJS.Worksheet, fileName: string): any {
      const tableName = getExpectedTableName(fileName, translateService)
      const table = worksheet.getTable(tableName)
      if (!table) {
        throw new Error('No table found in worksheet')
      }
      return table
    }

    function verifyTableStructure(table: any, fileName: string, expectedColumnCount: number) {
      expect(table.name).toContain(getNormalisedFileName(fileName))
      expect(table.table.columns).toHaveLength(expectedColumnCount)
    }

    it('should export data as excel in en', async () => {
      translateService.use('en')
      ;(<any>exportDataService).locale = 'en'
      ;(<any>dateUtils).locale = 'en'

      const mock = await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, mockData, EXCEL_TEST_FILE_NAME)

      expect(mock.attributes['download']).toBe(getExpectedDownloadFileName(EXCEL_TEST_FILE_NAME))

      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      verifyTableStructure(table, EXCEL_TEST_FILE_NAME, mockColumns.length)
      expect(worksheet.rowCount - 1).toBe(mockData.length)
      expect(table.getColumn(0).name).toBe('Name')
    })

    it('should export data as excel in de', async () => {
      translateService.use('de')
      ;(<any>exportDataService).locale = 'de'
      ;(<any>dateUtils).locale = 'de'

      const mock = await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, mockData, EXCEL_TEST_FILE_NAME)

      expect(mock.attributes['download']).toBe(getExpectedDownloadFileName(EXCEL_TEST_FILE_NAME))

      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      verifyTableStructure(table, EXCEL_TEST_FILE_NAME, mockColumns.length)
      expect(table.getColumn(0).name).toBe('Name')
    })

    it('should export data as excel with undefined date values', async () => {
      translateService.use('en')
      ;(<any>exportDataService).locale = 'en'
      ;(<any>dateUtils).locale = 'en'

      const mock = await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, mockDataWithUndefinedDateValues, EXCEL_TEST_FILE_NAME)

      expect(mock.attributes['download']).toBe(getExpectedDownloadFileName(EXCEL_TEST_FILE_NAME))

      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      verifyTableStructure(table, EXCEL_TEST_FILE_NAME, mockColumns.length)
      expect(worksheet.rowCount - 1).toBe(mockDataWithUndefinedDateValues.length)
    })

    it('should create download link with correct attributes', async () => {
      translateService.use('en')
      ;(<any>exportDataService).locale = 'en'

      const mock = await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, mockData, EXCEL_TEST_FILE_NAME)

      expect(mock.attributes['href']).toBeDefined()
      expect(mock.attributes['download']).toBe(getExpectedDownloadFileName(EXCEL_TEST_FILE_NAME))

      const workbook = await loadExcelWorkbook()
      expect(workbook.worksheets.length).toBe(1)
    })

    it('should handle empty data array', async () => {
      translateService.use('en')

      const mock = await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, [], EXCEL_TEST_FILE_NAME)

      expect(mock.attributes['download']).toBe(getExpectedDownloadFileName(EXCEL_TEST_FILE_NAME))

      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      verifyTableStructure(table, EXCEL_TEST_FILE_NAME, mockColumns.length)
      expect(worksheet.rowCount - 1).toBe(0)
    })

    it('should not export if columns array is empty', async () => {
      translateService.use('en')

      const mock = new ElementMock()
      jest.spyOn(document, 'createElement').mockReturnValue(<any>mock)
      URL.createObjectURL = jest.fn().mockReturnValue('blob:mock-url')

      await exportDataService.exportToExcel([], mockData, EXCEL_TEST_FILE_NAME)

      expect(URL.createObjectURL).not.toHaveBeenCalled()
    })

    it('should translate column names in excel export', async () => {
      translateService.use('en')
      ;(<any>exportDataService).locale = 'en'

      await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, mockData, EXCEL_TEST_FILE_NAME)

      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      expect(table.getColumn(0).name).toBe('Name')
      expect(table.getColumn(1).name).toBe('Description')
      expect(table.getColumn(4).name).toBe('Status')
    })

    it('should use column id as fallback name when translation returns empty string', async () => {
      translateService.use('en')
      ;(<any>exportDataService).locale = 'en'

      jest.spyOn(translateService, 'get').mockImplementation((key: string | string[], interpolateParams?: object) => {
        if (Array.isArray(key)) {
          const result: Record<string, string> = {}
          key.forEach((k) => (result[k] = ''))
          return of(result) as any
        }
        return of(translateService.instant(key as string, interpolateParams)) as any
      })

      const singleColumn = [{ columnType: ColumnType.STRING, id: 'name', nameKey: 'COLUMN_HEADER_NAME.NAME' }]
      const mock = await setupExcelExport()

      await exportDataService.exportToExcel(singleColumn, [{ name: 'alice' }], EXCEL_TEST_FILE_NAME)

      expect(mock.attributes['download']).toBeDefined()
      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      expect(table.getColumn(0).name).toBe('name')
    })

    it('should format dates in excel data', async () => {
      translateService.use('en')
      ;(<any>exportDataService).locale = 'en'
      ;(<any>dateUtils).locale = 'en'

      const testData = [
        {
          ...mockData[0],
          startDate: '2023-09-13T09:34:05Z',
          endDate: '2023-09-14T09:34:09Z',
        },
      ]

      await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, testData, EXCEL_TEST_FILE_NAME)

      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      expect(worksheet.rowCount - 1).toBe(1)
      verifyTableStructure(table, EXCEL_TEST_FILE_NAME, mockColumns.length)
    })

    it('should translate translation keys in excel data', async () => {
      translateService.use('en')
      ;(<any>exportDataService).locale = 'en'

      const testData = [
        {
          ...mockData[0],
          status: 'SOME_STATUS',
        },
      ]

      await setupExcelExport()

      await exportDataService.exportToExcel(mockColumns, testData, EXCEL_TEST_FILE_NAME)

      const workbook = await loadExcelWorkbook()
      const worksheet = workbook.worksheets[0]
      const table = getWorksheetTable(worksheet, EXCEL_TEST_FILE_NAME)

      expect(worksheet.rowCount - 1).toBe(1)
      expect(table.getColumn(4).name).toBe('Status')
    })

    describe('file name and table name normalisation', () => {
      const singleRowData = [mockData[0]]

      beforeEach(() => {
        translateService.use('en')
        ;(<any>exportDataService).locale = 'en'
      })

      const cases: { input: string; expectedDownload: string; expectedTableFragment: string }[] = [
        {
          input: 'My Report 2024.xlsx',
          expectedDownload: 'My_Report_2024.xlsx',
          expectedTableFragment: 'My_Report_2024',
        },
        {
          input: 'report-jan-2024.xlsx',
          expectedDownload: 'report_jan_2024.xlsx',
          expectedTableFragment: 'report_jan_2024',
        },
        {
          input: '123leading.xlsx',
          expectedDownload: '123leading.xlsx',
          expectedTableFragment: 'leading',
        },
        {
          input: '!!!special###chars.xlsx',
          expectedDownload: '___special___chars.xlsx',
          expectedTableFragment: '___special___chars',
        },
        {
          input: 'already_valid_name.xlsx',
          expectedDownload: 'already_valid_name.xlsx',
          expectedTableFragment: 'already_valid_name',
        },
        {
          input: 'file.with.dots.xlsx',
          expectedDownload: 'file_with_dots.xlsx',
          expectedTableFragment: 'file_with_dots',
        },
        {
          input: 'data export (Q1/2024).xlsx',
          expectedDownload: 'data_export__Q1_2024_.xlsx',
          expectedTableFragment: 'data_export__Q1_2024_',
        },
        {
          input: 'Ünïcödé_fïlé.xlsx',
          expectedDownload: 'Ünïcödé_fïlé.xlsx',
          expectedTableFragment: '_n_c_d__f_l_',
        },
        {
          input: 'noExtension',
          expectedDownload: 'noExtension.xlsx',
          expectedTableFragment: 'noExtension',
        },
      ]

      cases.forEach(({ input, expectedDownload, expectedTableFragment }) => {
        it(`should normalise file name "${input}" → download: "${expectedDownload}", table contains: "${expectedTableFragment}"`, async () => {
          const mock = await setupExcelExport()

          await exportDataService.exportToExcel(mockColumns, singleRowData, input)

          expect(mock.attributes['download']).toBe(expectedDownload)

          const workbook = await loadExcelWorkbook()
          const worksheet = workbook.worksheets[0]
          const table = getWorksheetTable(worksheet, input)

          expect(table.name).toContain(expectedTableFragment)
        })
      })
    })
  })
})

function getNormalisedFileName(fileName: string): string {
  return fileName.replace(/\.xlsx$/i, '').replace(/[^\p{L}\p{N}_]/gu, '_')
}

function getExpectedDownloadFileName(fileName: string): string {
  return `${getNormalisedFileName(fileName)}.xlsx`
}

function getExpectedTableName(fileName: string, translateService: TranslateService): string {
  const normalised = getNormalisedFileName(fileName)
  const asciiOnly = normalised.replace(/[^a-zA-Z0-9_]/g, '_')
  const withoutLeadingDigits = asciiOnly.replace(/^\d+/, '')
  return translateService.instant('OCX_DATA_EXPORT.EXCEL_TABLE_NAME', { fileName: withoutLeadingDigits })
}

function generateCsvContentForDate(value: string | undefined, dateUtils: DateUtils): string {
  if (value) {
    return '"' + dateUtils.localizedDate(value) + '"'
  }
  return dateUtils.localizedDate(value)
}
