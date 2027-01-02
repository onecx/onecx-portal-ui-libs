import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { provideRouter } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import {
  ButtonHarness,
  ensureIntersectionObserverMockExists,
  ensureOriginMockExists,
  provideTranslateTestingService,
} from '@onecx/angular-testing'
import { TooltipStyle } from '@openng/optimus-ui/tooltip'
import { DataListGridHarness } from '../../../../testing/data-list-grid.harness'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { FilterType } from '../../model/filter.model'
import { DataListGridComponent, DataListGridComponentState, ListGridData } from './data-list-grid.component'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

const reportTexts = (of: string) => ({
  SHOWING: `{{first}} - {{last}} ${of} {{totalRecords}}`,
  SHOWING_WITH_TOTAL_ON_SERVER: `{{first}} - {{last}} ${of} {{totalRecords}} ({{totalRecordsOnServer}})`,
})
const TRANSLATIONS = {
  en: { OCX_DATA_TABLE: reportTexts('of'), CUSTOM: { SHOWING: 'rows {{first}} to {{last}}', TOTAL: 'server rows' } },
  de: { OCX_DATA_TABLE: reportTexts('von') },
}

function createRows(count: number, idPrefix = 'row'): ListGridData[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${idPrefix}-${index}`,
    status: index % 2 === 0 ? 'A' : 'B',
  }))
}

const statusFilter = (value: string) => [{ columnId: 'status', value, filterType: FilterType.EQUALS }]

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ocx-data-view layout="grid" [data]="rows" [pageSize]="pageSize()" [pageSizes]="pageSizes()" />`,
})
class DataViewHostComponent {
  readonly rows = createRows(60)
  readonly pageSize = signal<number | undefined>(undefined)
  readonly pageSizes = signal<number[]>([])
}

function displayedRowCount<T>(fixture: ComponentFixture<T>): number {
  return fixture.nativeElement.querySelectorAll('[role="listitem"]').length
}

describe('DataListGridComponent paging', () => {
  let fixture: ComponentFixture<DataListGridComponent>
  let pages: number[]
  let pageSizes: number[]
  let states: DataListGridComponentState[]

  const getPaginator = async () =>
    (await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)).getPaginator()

  const pageReport = async () => (await getPaginator()).getCurrentPageReportText()

  async function render(inputs: Record<string, unknown>) {
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value))
    fixture.detectChanges()
    await fixture.whenStable()
  }

  async function clickSecondPage() {
    const loader = TestbedHarnessEnvironment.loader(fixture)
    const pageButtons = await loader.getAllHarnesses(ButtonHarness.with({ class: 'p-paginator-page' }))
    await pageButtons[1].click()
  }

  const rowsPerPageOptions = async () => (await (await getPaginator()).getRowsPerPageOptions()).getSelectItems()

  async function rowsPerPageOptionTexts() {
    return Promise.all((await rowsPerPageOptions()).map((option) => option.getText()))
  }

  beforeEach(() => {
    ensureOriginMockExists()
    ensureIntersectionObserverMockExists()
    TestBed.configureTestingModule({
      declarations: [DataViewHostComponent],
      imports: [AngularAcceleratorModule, AngularAcceleratorOptimusModule, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        provideTranslateTestingService(TRANSLATIONS),
        provideAppStateServiceMock(),
        provideUserServiceMock(),
        TooltipStyle,
      ],
    })
    TestBed.inject(TranslateService).use('en')
    fixture = TestBed.createComponent(DataListGridComponent)
    pages = []
    pageSizes = []
    states = []
    fixture.componentInstance.pageChanged.subscribe((page) => pages.push(page))
    fixture.componentInstance.pageSizeChanged.subscribe((pageSize) => pageSizes.push(pageSize))
    fixture.componentInstance.componentStateChanged.subscribe((state) => states.push(state))
  })

  describe('page size', () => {
    it('given 30 rows and no page size, when the grid is rendered, then 10 rows are displayed', async () => {
      await render({ data: createRows(30), pageSizes: [10, 25, 50] })

      expect(displayedRowCount(fixture)).toBe(10)
    })

    it('given the page sizes 10, 25 and 50, when the rows-per-page dropdown is opened, then it offers these sizes', async () => {
      await render({ data: createRows(30), pageSizes: [10, 25, 50] })

      await expect(rowsPerPageOptionTexts()).resolves.toEqual(['10', '25', '50'])
    })

    it('given 30 rows and the page size 25, when the grid is rendered, then 25 rows are displayed', async () => {
      await render({ data: createRows(30), pageSize: 25 })

      expect(displayedRowCount(fixture)).toBe(25)
    })

    it('given the page size 25, when the grid is rendered, then the paginator shows 25 as rows-per-page value', async () => {
      await render({ data: createRows(30), pageSize: 25 })

      const rowsPerPage = await (await getPaginator()).getRowsPerPageOptions()

      await expect(rowsPerPage.getSelectedText()).resolves.toBe('25')
    })

    it.each([
      { sizes: [25, 50], displayed: 25 },
      { sizes: [], displayed: 50 },
    ])(
      'given a data view without page size and the page sizes $sizes, when its grid is rendered, then $displayed of 60 rows are displayed',
      async ({ sizes, displayed }) => {
        const hostFixture = TestBed.createComponent(DataViewHostComponent)
        hostFixture.componentInstance.pageSizes.set(sizes)

        hostFixture.detectChanges()
        await hostFixture.whenStable()

        expect(displayedRowCount(hostFixture)).toBe(displayed)
      }
    )
  })

  describe('paginator interaction', () => {
    it('given the first page of 30 rows, when the user clicks the second page, then pageChanged emits 1', async () => {
      await render({ data: createRows(30) })

      await clickSecondPage()

      expect(pages).toEqual([0, 1])
    })

    it('given the first page of 30 rows, when the user clicks the second page, then the state reports page 1 with page size 10', async () => {
      await render({ data: createRows(30) })

      await clickSecondPage()

      expect(states.at(-1)).toEqual({ pageSize: 10, activePage: 1 })
    })

    it('given the first page of 30 rows, when the user clicks the second page, then rows 11 to 20 are reported', async () => {
      await render({ data: createRows(30) })

      await clickSecondPage()

      await expect(pageReport()).resolves.toBe('11 - 20 of 30')
    })

    it('given 30 rows with page size 10, when the user selects 25 rows per page, then pageSizeChanged emits 25', async () => {
      await render({ data: createRows(30) })

      await (await rowsPerPageOptions())[1].selectItem()

      expect(pageSizes).toEqual([10, 25])
    })

    it('given 30 rows with page size 10, when the user selects 25 rows per page, then 25 rows are displayed', async () => {
      await render({ data: createRows(30) })

      await (await rowsPerPageOptions())[1].selectItem()
      await fixture.whenStable()

      expect(displayedRowCount(fixture)).toBe(25)
    })
  })

  describe('page reset', () => {
    const resets = [
      { change: 'the data is replaced by different rows', update: { data: createRows(40, 'other') }, total: 20 },
      { change: 'the filter changes', update: { filters: statusFilter('B') }, total: 30 },
    ]

    it.each(resets)('given the second page, when $change, then pageChanged emits 0', async ({ update }) => {
      await render({ data: createRows(60), filters: statusFilter('A'), page: 1 })

      await render(update)

      expect(pages).toEqual([1, 0])
    })

    it.each(resets)('given the second page, when $change, then the first page is shown', async ({ update, total }) => {
      await render({ data: createRows(60), filters: statusFilter('A'), page: 1 })
      await expect(pageReport()).resolves.toBe('11 - 20 of 30')

      await render(update)

      await expect(pageReport()).resolves.toBe(`1 - 10 of ${total}`)
    })
  })

  describe('page report', () => {
    it('given the language de and no server total, when the page report is read, then it shows the German report', async () => {
      TestBed.inject(TranslateService).use('de')

      await render({ data: createRows(30) })

      await expect(pageReport()).resolves.toBe('1 - 10 von 30')
    })

    it('given the language de and 120 records on the server, when the page report is read, then it adds the server total', async () => {
      TestBed.inject(TranslateService).use('de')

      await render({ data: createRows(30), totalRecordsOnServer: 120 })

      await expect(pageReport()).resolves.toBe('1 - 10 von 30 (120)')
    })

    it.each([
      { input: 'currentPageShowingKey', key: 'CUSTOM.SHOWING', total: undefined, report: 'rows 1 to 10' },
      { input: 'currentPageShowingWithTotalOnServerKey', key: 'CUSTOM.TOTAL', total: 120, report: 'server rows' },
    ])(
      'given $input $key and the server total $total, when the page report is read, then it shows the text of that key',
      async ({ input, key, total, report }) => {
        await render({ data: createRows(30), totalRecordsOnServer: total, [input]: key })

        await expect(pageReport()).resolves.toBe(report)
      }
    )
  })
})
