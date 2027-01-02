import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  PPaginatorHarness,
  provideTranslateTestingService,
  waitForDeferredViewsToBeRendered,
} from '@onecx/angular-testing'
import { DataListGridHarness, DataTableHarness, DataViewHarness } from '../../../../testing'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { DataTableColumn } from '../../model/data-table-column.model'
import { ViewLayout } from '../../model/view-layout.model'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

const TRANSLATIONS = { en: { OCX_DATA_TABLE: { SHOWING: '{{first}} - {{last}} of {{totalRecords}}' } } }

const column = (id: string): DataTableColumn => ({ id, nameKey: id, columnType: ColumnType.STRING })

function people(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `id-${index + 1}`,
    name: `Person ${index + 1}`,
    age: 20 + index,
    imagePath: '/person.png',
  }))
}

const names = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `Person ${from + i}`)

@Component({ standalone: false, template: '' })
class HostComponent {
  readonly columns = [column('name'), column('age')]
  readonly rows = signal(people(3))
  readonly layout = signal<ViewLayout>('grid')
  readonly pageChanges: number[] = []
  readonly pageSizeChanges: number[] = []
}

interface Scenario {
  layout: ViewLayout
  rowCount: number
  bindings?: string
}

async function render(scenario: Scenario) {
  ensureIntersectionObserverMockExists()
  TestBed.configureTestingModule({
    declarations: [HostComponent],
    imports: [AngularAcceleratorModule],
    providers: [
      provideTranslateTestingService(TRANSLATIONS),
      provideUserServiceMock(),
      provideAppStateServiceMock(),
      provideRouter([]),
    ],
  })
  TestBed.overrideTemplate(
    HostComponent,
    `<ocx-data-view [data]="rows()" [columns]="columns" [layout]="layout()" titleLineId="name"
      (pageChanged)="pageChanges.push($event)" (pageSizeChanged)="pageSizeChanges.push($event)"
      ${scenario.bindings ?? ''}></ocx-data-view>`
  )
  const fixture = TestBed.createComponent(HostComponent)
  fixture.componentInstance.rows.set(people(scenario.rowCount))
  fixture.componentInstance.layout.set(scenario.layout)
  await fixture.whenStable()
  const view = await TestbedHarnessEnvironment.loader(fixture).getHarness(DataViewHarness)
  return { fixture, host: fixture.componentInstance, view }
}

async function switchLayout(fixture: ComponentFixture<HostComponent>, layout: ViewLayout) {
  fixture.componentInstance.layout.set(layout)
  fixture.detectChanges()
  await fixture.whenStable()
}

type Rendered = Awaited<ReturnType<typeof render>>
function texts(fixture: ComponentFixture<HostComponent>, selector: string): string[] {
  const element: HTMLElement = fixture.nativeElement
  return Array.from(element.querySelectorAll(selector), (node) => node.textContent.trim())
}

async function gridItemNames({ fixture, view }: Rendered): Promise<string[]> {
  await view.getHarness(DataListGridHarness)
  return texts(fixture, '.data-grid-item .item-name')
}

async function tableRowNames({ fixture, view }: Rendered): Promise<string[]> {
  const table = await view.getHarness(DataTableHarness)
  await waitForDeferredViewsToBeRendered(table)
  await table.getRows()
  return texts(fixture, 'tbody > tr > td:first-child')
}
const count = (fixture: ComponentFixture<HostComponent>, selector: string) => texts(fixture, selector).length

async function selectPageSize(view: DataViewHarness, label: string) {
  const paginator = await view.getHarness(PPaginatorHarness)
  const options = await (await paginator.getRowsPerPageOptions()).getSelectItems()
  const labels = await Promise.all(options.map((option) => option.getText()))
  await options[labels.indexOf(label)].selectItem()
}

async function clickNextPage(view: DataViewHarness) {
  const paginator = await view.getHarness(PPaginatorHarness)
  await (await paginator.getNextPageButton()).click()
}

describe('DataViewComponent layout and paging', () => {
  describe('layout', () => {
    it('given layout grid and 3 rows, when it renders, then a list grid with 3 grid items is shown', async () => {
      const rendered = await render({ layout: 'grid', rowCount: 3 })
      expect(await gridItemNames(rendered)).toEqual(names(1, 3))
    })

    it('given layout grid, when it renders, then no data table exists next to the list grid', async () => {
      const { fixture } = await render({ layout: 'grid', rowCount: 3 })
      expect([count(fixture, 'ocx-data-list-grid'), count(fixture, 'ocx-data-table')]).toEqual([1, 0])
    })

    it('given layout table and 3 rows, when it renders, then a table with 3 body rows is shown', async () => {
      const rendered = await render({ layout: 'table', rowCount: 3 })
      expect(await tableRowNames(rendered)).toEqual(names(1, 3))
    })

    it('given layout table with columns name and age, when it renders, then both column headers are shown', async () => {
      const { fixture } = await render({ layout: 'table', rowCount: 3 })
      expect(texts(fixture, 'ocx-data-table thead th')).toEqual(['name', 'age'])
    })

    it('given layout table, when it renders, then no list grid exists next to the data table', async () => {
      const { fixture } = await render({ layout: 'table', rowCount: 3 })
      expect([count(fixture, 'ocx-data-table'), count(fixture, 'ocx-data-list-grid')]).toEqual([1, 0])
    })

    it('given layout list and 3 rows, when it renders, then each row is a list item of a list', async () => {
      const { fixture, view } = await render({ layout: 'list', rowCount: 3 })
      await (await view.getHarness(DataListGridHarness)).getDefaultListItems()

      expect(count(fixture, '[role="list"] > [role="listitem"] .data-list-items')).toBe(3)
    })
  })

  describe('shared paging state', () => {
    const secondPage: Scenario = { layout: 'table', rowCount: 25, bindings: '[page]="1" [pageSize]="10"' }

    it('given the user paged the list to page 2 of 25 rows, when the layout switches to table, then rows 11 to 20 are shown', async () => {
      const rendered = await render({ layout: 'list', rowCount: 25 })
      await clickNextPage(rendered.view)

      await switchLayout(rendered.fixture, 'table')

      expect(await tableRowNames(rendered)).toEqual(names(11, 20))
    })

    it('given the table shows page 2 of 25 rows, when the layout switches to grid, then items 11 to 20 are shown', async () => {
      const rendered = await render(secondPage)

      await switchLayout(rendered.fixture, 'grid')

      expect(await gridItemNames(rendered)).toEqual(names(11, 20))
    })

    it('given the table shows page 2 of 25 rows, when the layout switches to grid, then the paginator reports page 2', async () => {
      const { fixture, view } = await render(secondPage)

      await switchLayout(fixture, 'grid')

      expect(await (await view.getHarness(PPaginatorHarness)).getCurrentPageReportText()).toBe('11 - 20 of 25')
    })
  })

  describe('paginator visibility', () => {
    const tableOnly = '[listGridPaginator]="false" [tablePaginator]="true"'
    const listGridOnly = '[listGridPaginator]="true" [tablePaginator]="false"'

    it('given paginator false, when the grid renders, then its items are shown without a paginator', async () => {
      const rendered = await render({ layout: 'grid', rowCount: 3, bindings: '[paginator]="false"' })
      const shownNames = await gridItemNames(rendered)
      expect([shownNames.length, count(rendered.fixture, 'p-paginator')]).toEqual([3, 0])
    })

    it('given paginator false, when the table renders, then its rows are shown without a paginator', async () => {
      const rendered = await render({ layout: 'table', rowCount: 3, bindings: '[paginator]="false"' })
      const shownNames = await tableRowNames(rendered)
      expect([shownNames.length, count(rendered.fixture, 'p-paginator')]).toEqual([3, 0])
    })

    it('given listGridPaginator false and tablePaginator true, when the grid renders, then it has no paginator', async () => {
      const rendered = await render({ layout: 'grid', rowCount: 3, bindings: tableOnly })
      const shownNames = await gridItemNames(rendered)
      expect([shownNames.length, count(rendered.fixture, 'p-paginator')]).toEqual([3, 0])
    })

    it('given listGridPaginator false and tablePaginator true, when the layout switches to table, then the table shows a paginator', async () => {
      const { fixture } = await render({ layout: 'grid', rowCount: 3, bindings: tableOnly })

      await switchLayout(fixture, 'table')

      expect(count(fixture, 'ocx-data-table p-paginator')).toBe(1)
    })

    it('given listGridPaginator true and tablePaginator false, when the table renders, then it has no paginator', async () => {
      const rendered = await render({ layout: 'table', rowCount: 3, bindings: listGridOnly })
      const shownNames = await tableRowNames(rendered)
      expect([shownNames.length, count(rendered.fixture, 'p-paginator')]).toEqual([3, 0])
    })
  })

  describe('paging by the user', () => {
    const pageSizeFive: Scenario = { layout: 'table', rowCount: 12, bindings: '[pageSize]="5" [pageSizes]="[5, 10]"' }

    it('given pageSize 5 and pageSizes 5 and 10, when the user selects 10 rows per page, then 10 rows are shown', async () => {
      const rendered = await render(pageSizeFive)

      await selectPageSize(rendered.view, '10')

      expect(await tableRowNames(rendered)).toEqual(names(1, 10))
    })

    it('given pageSize 5 and pageSizes 5 and 10, when the user selects 10 rows per page, then pageSizeChanged emits 10', async () => {
      const { host, view } = await render(pageSizeFive)

      await selectPageSize(view, '10')

      expect(host.pageSizeChanges.at(-1)).toBe(10)
    })

    it('given 12 rows and pageSize 5, when the user clicks the next page button, then rows 6 to 10 are shown', async () => {
      const rendered = await render(pageSizeFive)

      await clickNextPage(rendered.view)

      expect(await tableRowNames(rendered)).toEqual(names(6, 10))
    })

    it('given 12 rows and pageSize 5, when the user clicks the next page button, then pageChanged emits 1', async () => {
      const { host, view } = await render(pageSizeFive)

      await clickNextPage(view)

      expect(host.pageChanges.at(-1)).toBe(1)
    })
  })
})
