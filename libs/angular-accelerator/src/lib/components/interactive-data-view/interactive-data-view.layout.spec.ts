import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { provideRouter } from '@angular/router'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { BehaviorSubject } from 'rxjs'
import { SlotService } from '@onecx/angular-remote-components'
import { ensureIntersectionObserverMockExists, provideTranslateTestingService } from '@onecx/angular-testing'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import type { DataTableColumn } from '../../model/data-table-column.model'
import type { Filter } from '../../model/filter.model'
import type { FilterViewDisplayMode } from '../filter-view/filter-view.component'
import type { ViewLayout } from '../../model/view-layout.model'
import { FilterViewHarness } from '../../../../testing/filter-view.harness'
import { InteractiveDataViewHarness } from '../../../../testing/interactive-data-view.harness'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

const columns: DataTableColumn[] = [
  { id: 'name', nameKey: 'NAME', columnType: ColumnType.STRING, sortable: true, filterable: true },
  { id: 'city', nameKey: 'CITY', columnType: ColumnType.STRING, sortable: true, filterable: true },
]
const rows = [
  { id: '1', imagePath: '', name: 'Alice', city: 'Berlin' },
  { id: '2', imagePath: '', name: 'Bob', city: 'Paris' },
]
const filters = (columnId: string, ...values: string[]): Filter[] => values.map((value) => ({ columnId, value }))
const fourFilters = [...filters('name', 'first', 'second'), ...filters('city', 'third', 'fourth')]
@Component({
  imports: [AngularAcceleratorModule],
  template: `
    <ocx-interactive-data-view
      [data]="rows"
      [columns]="columns"
      [displayedColumnKeys]="['name', 'city']"
      [layout]="layout"
      [supportedViewLayouts]="supportedViewLayouts"
      [filters]="filters"
      [disableFilterView]="disableFilterView"
      [filterViewDisplayMode]="filterViewDisplayMode"
      [headerStyleClass]="headerStyleClass"
      [contentStyleClass]="contentStyleClass"
      (dataViewLayoutChange)="layoutChanges.push($event)"
    ></ocx-interactive-data-view>
  `,
})
class HostComponent {
  readonly rows = rows
  readonly columns = columns
  layout: ViewLayout = 'grid'
  supportedViewLayouts: ViewLayout[] = ['grid', 'list', 'table']
  filters: Filter[] = []
  disableFilterView = true
  filterViewDisplayMode: FilterViewDisplayMode = 'button'
  headerStyleClass: string | undefined = undefined
  contentStyleClass: string | undefined = undefined
  readonly layoutChanges: ViewLayout[] = []
}

@Component({
  imports: [AngularAcceleratorModule],
  template: `
    <ocx-interactive-data-view
      [columns]="columns"
      [filters]="filters"
      [disableFilterView]="false"
      filterViewDisplayMode="chips"
      [selectDisplayedChips]="firstFilterOnly"
    ></ocx-interactive-data-view>
  `,
})
class CustomChipSelectionHostComponent {
  readonly columns = columns
  readonly filters = fourFilters
  readonly firstFilterOnly = (filters: Filter[]) => filters.slice(0, 1)
}

const unboundView = (bindings: string) =>
  `<ocx-interactive-data-view [columns]="columns" [filters]="filters" ${bindings}></ocx-interactive-data-view>`
@Component({ imports: [AngularAcceleratorModule], template: unboundView('') })
class UnboundFilterViewHostComponent {
  readonly columns = columns
  readonly filters = fourFilters
}

describe('InteractiveDataViewComponent layout and header', () => {
  let fixture: ComponentFixture<HostComponent>

  async function render(inputs: Partial<HostComponent> = {}): Promise<InteractiveDataViewHarness> {
    fixture = TestBed.createComponent(HostComponent)
    Object.assign(fixture.componentInstance, inputs)
    return await TestbedHarnessEnvironment.loader(fixture).getHarness(InteractiveDataViewHarness)
  }

  const element = (): HTMLElement => fixture.nativeElement
  const offeredLayouts = () =>
    Array.from(element().querySelectorAll('ocx-data-layout-selection p-togglebutton .sr-only')).map((option) =>
      option.textContent?.trim()
    )
  const chipTexts = async (rendered: ComponentFixture<unknown>) => {
    const filterView = await TestbedHarnessEnvironment.loader(rendered).getHarness(FilterViewHarness)
    const chips = await filterView.getChips()
    return await Promise.all(chips.map((chip) => chip.getContent()))
  }

  beforeEach(async () => {
    ensureIntersectionObserverMockExists()
    const slotService: Pick<SlotService, 'isSomeComponentDefinedForSlot'> = {
      isSomeComponentDefinedForSlot: () => new BehaviorSubject<boolean>(false).asObservable(),
    }
    await TestBed.configureTestingModule({
      imports: [HostComponent, CustomChipSelectionHostComponent, UnboundFilterViewHostComponent],
      providers: [
        provideTranslateTestingService({ en: {} }),
        provideUserServiceMock(),
        provideAppStateServiceMock(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SlotService, useValue: slotService },
      ],
    }).compileComponents()
  }, 30000)

  describe('layout selection', () => {
    it('given supported layouts grid and table, when the header renders, then the selector offers exactly grid and table', async () => {
      await render({ supportedViewLayouts: ['grid', 'table'], layout: 'grid' })

      expect(offeredLayouts()).toEqual([
        'OCX_DATA_LAYOUT_SELECTION.LAYOUT.GRID',
        'OCX_DATA_LAYOUT_SELECTION.LAYOUT.TABLE',
      ])
    })

    it('given layout grid, when the view renders, then the grid items are shown and no table exists', async () => {
      const view = await render({ layout: 'grid' })
      const dataView = await view.getDataView()

      const gridItems = await (await dataView.getDataListGrid())?.getDefaultGridItems()

      expect(gridItems).toHaveLength(2)
      expect(await dataView.getDataTable()).toBeNull()
    })

    it('given layout grid, when the user selects table in the layout selector, then dataViewLayoutChange emits table', async () => {
      const view = await render({ layout: 'grid' })

      await (await view.getDataLayoutSelection()).selectTableLayout()

      expect(fixture.componentInstance.layoutChanges).toEqual(['grid', 'table'])
    })

    it('given layout grid, when the user selects table in the layout selector, then a data table replaces the grid', async () => {
      const view = await render({ layout: 'grid' })

      await (await view.getDataLayoutSelection()).selectTableLayout()

      const dataView = await view.getDataView()
      const tableRows = await (await dataView.getDataTable())?.getRows()
      expect(tableRows).toHaveLength(2)
      expect(await dataView.getDataListGrid()).toBeNull()
    })

    it('given the host sets layout list, when the view renders, then dataViewLayoutChange has emitted list once', async () => {
      await render({ layout: 'list' })

      expect(fixture.componentInstance.layoutChanges).toEqual(['list'])
    })

    it('given the host sets layout list, when the view renders, then the list items are shown', async () => {
      const view = await render({ layout: 'list' })

      const listGrid = await (await view.getDataView()).getDataListGrid()

      expect(await listGrid?.getDefaultListItems()).toHaveLength(2)
    })
  })

  describe('header controls per layout', () => {
    it.each<ViewLayout>(['grid', 'list'])(
      'given layout %s, when the header renders, then the sort dropdown is shown and the column selector is absent',
      async (layout) => {
        const view = await render({ layout })

        const sortDropdown = await view.getDataListGridSortingSelect()

        expect(sortDropdown).not.toBeNull()
        expect(await view.getCustomGroupColumnSelector()).toBeNull()
      }
    )

    it('given layout table, when the header renders, then the column selector button is shown and the sort dropdown is absent', async () => {
      const view = await render({ layout: 'table' })

      const columnSelector = await view.getCustomGroupColumnSelector()

      expect(await columnSelector?.getCustomGroupColumnSelectorButton()).toBeDefined()
      expect(await view.getDataListGridSortingSelect()).toBeNull()
    })
  })

  describe('filter view', () => {
    it('given the host does not bind disableFilterView, when the header renders, then no filter view is shown next to the layout selector', async () => {
      const unbound = TestBed.createComponent(UnboundFilterViewHostComponent)
      await TestbedHarnessEnvironment.loader(unbound).getHarness(InteractiveDataViewHarness)
      const view: HTMLElement = unbound.nativeElement

      expect(view.querySelectorAll('ocx-data-layout-selection p-togglebutton')).toHaveLength(3)
      expect(view.querySelector('ocx-filter-view')).toBeNull()
    })

    it('given the filter view is enabled and the host does not bind filterViewDisplayMode, when the header renders, then the manage filters button is shown', async () => {
      TestBed.overrideTemplate(UnboundFilterViewHostComponent, unboundView('[disableFilterView]="false"'))
      const unbound = TestBed.createComponent(UnboundFilterViewHostComponent)

      const filterView = await TestbedHarnessEnvironment.loader(unbound).getHarness(FilterViewHarness)

      expect(await filterView.getFiltersButton()).not.toBeNull()
    })

    it('given chips mode and 4 active filters, when the header renders, then the last 3 filters are shown as chips, newest first', async () => {
      await render({ disableFilterView: false, filterViewDisplayMode: 'chips', filters: fourFilters })

      expect(await chipTexts(fixture)).toEqual(['CITY: fourth', 'CITY: third', 'NAME: second'])
    })

    it('given a custom selectDisplayedChips that keeps the first filter, when the header renders, then only that filter is shown as chip', async () => {
      const customFixture = TestBed.createComponent(CustomChipSelectionHostComponent)

      expect(await chipTexts(customFixture)).toEqual(['NAME: first'])
    })
  })

  describe('style classes', () => {
    it('given headerStyleClass my-head, when the view renders, then the header has the class my-head', async () => {
      const view = await render({ headerStyleClass: 'my-head' })

      expect(await view.getHeaderStyleClasses()).toContain('my-head')
    })

    it('given contentStyleClass my-body, when the view renders, then the content has the class my-body', async () => {
      const view = await render({ contentStyleClass: 'my-body' })

      expect(await view.getContentStyleClasses()).toContain('my-body')
    })
  })
})
