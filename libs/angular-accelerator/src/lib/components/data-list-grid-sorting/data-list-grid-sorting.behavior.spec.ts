import { TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { PButtonHarness, PSelectHarness, provideTranslateTestingService } from '@onecx/angular-testing'
import userEvent from '@testing-library/user-event'
import { firstValueFrom } from 'rxjs'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { ColumnType } from '../../model/column-type.model'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { DataListGridSortingComponent, DataListGridSortingComponentState } from './data-list-grid-sorting.component'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

const ASCENDING = DataSortDirection.ASCENDING
const DESCENDING = DataSortDirection.DESCENDING
const NONE = DataSortDirection.NONE
const ALL_STATES = [NONE, ASCENDING, DESCENDING]

const columns: DataTableColumn[] = [
  { id: 'name', nameKey: 'COLUMN.NAME', columnType: ColumnType.STRING, sortable: true },
  { id: 'status', nameKey: 'COLUMN.STATUS', columnType: ColumnType.STRING, sortable: true },
  { id: 'updatedAt', nameKey: 'COLUMN.UPDATED', columnType: ColumnType.DATE, sortable: false },
  { id: 'owner', nameKey: 'COLUMN.OWNER', columnType: ColumnType.STRING },
]
const columnNames = { NAME: 'Name', STATUS: 'Status', UPDATED: 'Last updated', OWNER: 'Owner' }

interface SortingInputs {
  sortField?: string
  sortDirection?: DataSortDirection
  sortStates?: DataSortDirection[]
}

describe('DataListGridSortingComponent behavior', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DataListGridSortingComponent],
      imports: [AngularAcceleratorOptimusModule, FormsModule, TranslateModule.forRoot(), OcxTooltipDirective],
      providers: [
        provideTranslateTestingService({ en: { ...require('../../../../assets/i18n/en.json'), COLUMN: columnNames } }),
        DataViewStateService,
      ],
    }).compileComponents()
    await firstValueFrom(TestBed.inject(TranslateService).use('en'))
  })

  const render = async (inputs: SortingInputs = {}) => {
    const fixture = TestBed.createComponent(DataListGridSortingComponent)
    const sortChanges: string[] = []
    const directionChanges: DataSortDirection[] = []
    const states: DataListGridSortingComponentState[] = []
    fixture.componentInstance.sortChange.subscribe((column) => sortChanges.push(column))
    fixture.componentInstance.sortDirectionChange.subscribe((direction) => directionChanges.push(direction))
    fixture.componentInstance.componentStateChanged.subscribe((state) => states.push(state))
    fixture.componentRef.setInput('columns', columns)
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value))
    fixture.detectChanges()
    await fixture.whenStable()
    const loader = TestbedHarnessEnvironment.loader(fixture)
    const select = await loader.getHarness(PSelectHarness)
    const button = await loader.getHarness(PButtonHarness)
    const element: HTMLElement = fixture.nativeElement
    return { select, button, element, sortChanges, directionChanges, states }
  }

  const optionTexts = async (select: PSelectHarness) =>
    Promise.all((await select.getSelectItems()).map((item) => item.getText()))

  const selectOption = async (select: PSelectHarness, position: number) => {
    const items = await select.getSelectItems()
    await items[position].selectItem()
  }

  const toggleButton = (element: HTMLElement) => element.querySelector<HTMLElement>('#dataListGridSortingButton button')

  describe('sort column dropdown', () => {
    it('given sortable and not sortable columns, when the dropdown is opened, then only the sortable columns are offered', async () => {
      const { select } = await render()

      expect(await optionTexts(select)).toEqual(['Name', 'Status'])
    })

    it('given the sort field status, when the component is rendered, then the dropdown shows Status as selected', async () => {
      const { select } = await render({ sortField: 'status' })

      expect(await select.getSelectedText()).toBe('Status')
    })

    it('given a sort field that is not sortable, when the component is rendered, then the dropdown shows no selection', async () => {
      const { select } = await render({ sortField: 'updatedAt' })

      expect((await select.getSelectedText())?.trim()).toBe('')
    })

    it('given the dropdown, when the user selects Name, then sortChange emits name', async () => {
      const { select, sortChanges } = await render({ sortField: 'status' })

      await selectOption(select, 0)

      expect(sortChanges).toEqual(['name'])
    })

    it('given the dropdown, when the user selects Name, then the dropdown shows Name as selected', async () => {
      const { select } = await render({ sortField: 'status' })

      await selectOption(select, 0)

      expect(await select.getSelectedText()).toBe('Name')
    })

    it('given the dropdown, when it is rendered, then its accessible name is the translated label', async () => {
      const { element } = await render()

      expect(element.querySelector('[role="combobox"]')?.getAttribute('aria-label')).toBe('Sort by')
    })

    it('given the dropdown, when it is rendered, then it is visible and does not take the focus', async () => {
      const { element } = await render()
      const combobox = element.querySelector('#dataListGridSortingDropdownInput')

      expect({
        rendered: combobox?.getAttribute('role'),
        autofocus: combobox?.hasAttribute('autofocus'),
        focused: document.activeElement === combobox,
      }).toEqual({ rendered: 'combobox', autofocus: false, focused: false })
    })
  })

  describe('reported state', () => {
    it('given a sort field and a sort direction, when the component is rendered, then componentStateChanged reports both', async () => {
      const { states } = await render({ sortField: 'status', sortDirection: DESCENDING })

      expect(states.at(-1)).toEqual({ sorting: { sortColumn: 'status', sortDirection: DESCENDING } })
    })

    it('given the dropdown, when the user selects Name, then componentStateChanged reports the new sort column', async () => {
      const { select, states } = await render({ sortField: 'status', sortDirection: ASCENDING })

      await selectOption(select, 0)

      expect(states.at(-1)).toEqual({ sorting: { sortColumn: 'name', sortDirection: ASCENDING } })
    })

    it('given the direction button, when it is clicked, then componentStateChanged reports the new direction', async () => {
      const { button, states } = await render({ sortField: 'status', sortDirection: ASCENDING })

      await button.click()

      expect(states.at(-1)).toEqual({ sorting: { sortColumn: 'status', sortDirection: DESCENDING } })
    })
  })

  describe('sort direction button', () => {
    it('given the default sort states and the direction ascending, when the button is clicked twice, then sortDirectionChange emits descending and ascending', async () => {
      const { button, directionChanges } = await render({ sortDirection: ASCENDING })

      await button.click()
      await button.click()

      expect(directionChanges).toEqual([DESCENDING, ASCENDING])
    })

    it('given the sort states none, ascending, descending, when the button is clicked three times, then sortDirectionChange emits each state in that order', async () => {
      const { button, directionChanges } = await render({ sortStates: ALL_STATES, sortDirection: NONE })

      await button.click()
      await button.click()
      await button.click()

      expect(directionChanges).toEqual([ASCENDING, DESCENDING, NONE])
    })

    it('given a direction that is not among the sort states, when the button is clicked, then sortDirectionChange emits the first sort state', async () => {
      const { button, directionChanges } = await render({ sortDirection: NONE })

      await button.click()

      expect(directionChanges).toEqual([ASCENDING])
    })

    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('given the focused button, when the user presses %s, then the direction toggles once', async (_name, keys) => {
      const { element, directionChanges } = await render({ sortStates: ALL_STATES, sortDirection: ASCENDING })
      toggleButton(element)?.focus()

      await userEvent.setup().keyboard(keys)

      expect(directionChanges).toEqual([DESCENDING])
    })

    it.each([
      [ASCENDING, 'pi pi-sort-amount-up'],
      [DESCENDING, 'pi pi-sort-amount-down'],
      [NONE, 'pi pi-sort-alt'],
    ])('given the direction %s, when the button is rendered, then its icon is %s', async (sortDirection, icon) => {
      const { button } = await render({ sortStates: ALL_STATES, sortDirection })

      expect(await button.getIcon()).toBe(icon)
    })

    it('given the direction ascending, when the button is clicked, then its icon shows descending', async () => {
      const { button } = await render({ sortDirection: ASCENDING })

      await button.click()

      expect(await button.getIcon()).toBe('pi pi-sort-amount-down')
    })

    it.each([
      [NONE, 'Sort Ascending'],
      [ASCENDING, 'Sort Descending'],
      [DESCENDING, 'Default Sort'],
    ])(
      'given the direction %s, when the button is hovered, then the tooltip names the next direction',
      async (sortDirection, tooltip) => {
        const { element } = await render({ sortStates: ALL_STATES, sortDirection })

        element.querySelector('#dataListGridSortingButton')?.dispatchEvent(new MouseEvent('mouseenter'))

        await vi.waitFor(() => expect(document.querySelector('.p-tooltip-text')?.textContent).toBe(tooltip))
      }
    )

    it.each([
      [NONE, 'Current sorting direction: None. Toggle sorting direction to Ascending'],
      [ASCENDING, 'Current sorting direction: Ascending. Toggle sorting direction to Descending'],
      [DESCENDING, 'Current sorting direction: Descending. Toggle sorting direction to None'],
    ])(
      'given the direction %s, when the button is rendered, then its accessible name states the current and the next direction',
      async (sortDirection, label) => {
        const { element } = await render({ sortStates: ALL_STATES, sortDirection })

        expect(toggleButton(element)?.getAttribute('aria-label')).toBe(label)
      }
    )
  })
})
