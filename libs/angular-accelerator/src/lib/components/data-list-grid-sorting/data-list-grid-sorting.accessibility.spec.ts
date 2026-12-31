import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { firstValueFrom } from 'rxjs'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { expectNoAxeViolations, PSelectHarness, provideTranslateTestingService } from '@onecx/angular-testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataListGridSortingComponent } from './data-list-grid-sorting.component'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DataViewStateService } from '../../services/data-view-state.service'

/**
 * Accessibility scenarios of `DataListGridSortingComponent`, split out of `data-list-grid-sorting.component.spec.ts`
 * so that file stays under the 250-line limit.
 */
describe('DataListGridSortingComponent accessibility', () => {
  let component: DataListGridSortingComponent
  let fixture: ComponentFixture<DataListGridSortingComponent>
  let stateService: DataViewStateService

  const makeColumn = (overrides: Partial<DataTableColumn> = {}): DataTableColumn =>
    ({
      id: overrides.id ?? 'id',
      nameKey: overrides.nameKey ?? 'nameKey',
      sortable: overrides.sortable ?? false,
    }) as DataTableColumn

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DataListGridSortingComponent],
      imports: [AngularAcceleratorOptimusModule, FormsModule, TranslateModule.forRoot(), OcxTooltipDirective],
      providers: [
        provideTranslateTestingService({
          en: require('../../../../assets/i18n/en.json'),
          de: require('../../../../assets/i18n/de.json'),
        }),
        DataViewStateService,
      ],
    }).compileComponents()

    fixture = TestBed.createComponent(DataListGridSortingComponent)
    component = fixture.componentInstance
    stateService = TestBed.inject(DataViewStateService)
  })

  describe('selected sorting option', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('columns', [makeColumn({ id: 'a', nameKey: 'Column A', sortable: true })])
      stateService.sortColumn.set('a')
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
    })

    it('should have no axe violations', async () => {
      await expect(expectNoAxeViolations(fixture.nativeElement)).resolves.toBeUndefined()
    })

    it('should render the selected sorting option as text without aria-label on the role-less span', () => {
      const combobox = fixture.nativeElement.querySelector('#dataListGridSortingDropdown span[role="combobox"]')

      expect(combobox.textContent).toContain('Column A')
      expect(fixture.nativeElement.querySelectorAll('span[aria-label]:not([role])')).toHaveLength(0)
    })

    it('should expose each opened dropdown option by its text as the accessible name', async () => {
      const select = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(PSelectHarness)
      await fixture.whenStable()
      fixture.detectChanges()

      const options = await select.getSelectItems()
      expect(options.length).toBeGreaterThan(0)
      for (const option of options) {
        expect(await option.host().then((host) => host.getAttribute('aria-label'))).toBe(await option.getText())
      }
      expect(await options[0].getText()).toContain('Column A')
    })
  })

  describe('sorting button accessible name', () => {
    const renderIn = async (lang: string, direction: DataSortDirection) => {
      await firstValueFrom(TestBed.inject(TranslateService).use(lang))
      component.sortDirection = direction
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      return (
        fixture.nativeElement.querySelector('#dataListGridSortingButton button') as HTMLButtonElement
      ).getAttribute('aria-label')
    }

    it.each([
      [
        'en',
        DataSortDirection.ASCENDING,
        'Current sorting direction: Ascending. Toggle sorting direction to Descending',
      ],
      [
        'en',
        DataSortDirection.DESCENDING,
        'Current sorting direction: Descending. Toggle sorting direction to Ascending',
      ],
      [
        'de',
        DataSortDirection.ASCENDING,
        'Aktuelle Sortierrichtung: Aufsteigend. Sortierrichtung auf Absteigend ändern',
      ],
      [
        'de',
        DataSortDirection.DESCENDING,
        'Aktuelle Sortierrichtung: Absteigend. Sortierrichtung auf Aufsteigend ändern',
      ],
    ])('should translate the sort direction sentence (%s, %s)', async (lang, direction, expected) => {
      expect(await renderIn(lang, direction)).toBe(expected)
    })

    it.each(['en', 'de'])('should not expose raw enum values or translation keys in aria-labels (%s)', async (lang) => {
      await renderIn(lang, DataSortDirection.ASCENDING)

      const labels = Array.from(fixture.nativeElement.querySelectorAll('[aria-label]')).map((el) =>
        (el as HTMLElement).getAttribute('aria-label')
      )

      expect(labels.length).toBeGreaterThan(0)
      labels.forEach((label) => {
        expect(label).not.toMatch(/\b(ASCENDING|DESCENDING|NONE)\b/)
        expect(label).not.toMatch(/[A-Z_]+\.[A-Z_.]+/)
      })
    })
  })
})
