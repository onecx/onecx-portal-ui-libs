import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { TranslateModule } from '@ngx-translate/core'
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { DataLayoutSelectionHarness } from '@onecx/angular-accelerator/testing'
import { DataViewStateService } from '../../services/data-view-state.service'
import { instanceScopedId } from '../../../../testing/instance-scoped-id'
import { DataLayoutSelectionComponent } from './data-layout-selection.component'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'

describe('DataLayoutSelectionComponent (two instances on one page)', () => {
  let fixture: ComponentFixture<DataLayoutSelectionComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DataLayoutSelectionComponent],
      imports: [TranslateModule.forRoot(), FormsModule, SelectButtonModule, OcxTooltipDirective],
      providers: [DataViewStateService],
      schemas: [],
    }).compileComponents()

    fixture = TestBed.createComponent(DataLayoutSelectionComponent)
  })

  /**
   * The id registry is module level state: a fixture created later gets the suffix of the still live earlier
   * instance. So the first fixture holds the legacy ids and the second one the `-1` ids.
   */
  const createInstances = async (): Promise<
    [ComponentFixture<DataLayoutSelectionComponent>, ComponentFixture<DataLayoutSelectionComponent>]
  > => {
    const second = TestBed.createComponent(DataLayoutSelectionComponent)
    for (const f of [fixture, second]) {
      f.componentRef.setInput('supportedViewLayouts', ['list', 'grid', 'table'])
      f.detectChanges()
    }
    return [fixture, second]
  }

  it('should find the toggle buttons of every instance', async () => {
    const [first, second] = await createInstances()

    expect(first.nativeElement.querySelector('#ocx-data-layout-selection-list')).not.toBeNull()
    expect(second.nativeElement.querySelector('#ocx-data-layout-selection-list-1')).not.toBeNull()

    const firstHarness = await TestbedHarnessEnvironment.harnessForFixture(first, DataLayoutSelectionHarness)
    const secondHarness = await TestbedHarnessEnvironment.harnessForFixture(second, DataLayoutSelectionHarness)

    expect(await firstHarness.getCurrentLayout()).toBe('grid')
    expect(await secondHarness.getCurrentLayout()).toBe('grid')

    // the state service is shared by both instances, so the selection is visible in each of them
    await secondHarness.selectListLayout()
    second.detectChanges()
    expect(await secondHarness.getCurrentLayout()).toBe('list')
    expect(await firstHarness.getCurrentLayout()).toBe('list')

    await firstHarness.selectTableLayout()
    first.detectChanges()
    expect(await firstHarness.getCurrentLayout()).toBe('table')
    expect(await secondHarness.getCurrentLayout()).toBe('table')

    second.destroy()
  })

  it('should match the instance scoped id of the second instance', () => {
    expect(instanceScopedId('ocx-data-layout-selection-list').test('ocx-data-layout-selection-list')).toBe(true)
    expect(instanceScopedId('ocx-data-layout-selection-list').test('ocx-data-layout-selection-list-1')).toBe(true)
    expect(instanceScopedId('ocx-data-layout-selection-list').test('ocx-data-layout-selection-listing')).toBe(false)
    expect(instanceScopedId('ocx-data-layout-selection-list').test('xocx-data-layout-selection-list-1')).toBe(false)
  })
})
