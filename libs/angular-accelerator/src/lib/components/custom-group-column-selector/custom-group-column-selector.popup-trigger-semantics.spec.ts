import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { CommonModule } from '@angular/common'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { TranslateModule } from '@ngx-translate/core'
import { expectNoAxeViolations, provideTranslateTestingService } from '@onecx/angular-testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { CustomGroupColumnSelectorComponent } from './custom-group-column-selector.component'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DataViewStateService } from '../../services/data-view-state.service'
import { expectInstanceScopedIds, INSTANCE_ID_AXE_RULES } from '../../../../testing/instance-scoped-id'
import { CustomGroupColumnSelectorHarness } from '../../../../testing/custom-group-column-selector.harness'

// Split out of custom-group-column-selector.component.spec.ts to keep that legacy file from growing.
let fixture: ComponentFixture<CustomGroupColumnSelectorComponent>
let component: CustomGroupColumnSelectorComponent

/** The button of the p-button host of the instance. */
const getTrigger = (root: HTMLElement): HTMLButtonElement => root.querySelector('p-button button') as HTMLButtonElement
/** The id the trigger of the root controls, absent while its dialog is closed. */
const getControls = (root: HTMLElement): string | null => getTrigger(root).getAttribute('aria-controls')

/** Opens the popup of both instances, which both have to be in the document to be compared. */
async function openBothPopups(): Promise<[HTMLElement, HTMLElement]> {
  const second = TestBed.createComponent(CustomGroupColumnSelectorComponent)
  const firstHarness = await TestbedHarnessEnvironment.harnessForFixture(fixture, CustomGroupColumnSelectorHarness)
  const secondHarness = await TestbedHarnessEnvironment.harnessForFixture(second, CustomGroupColumnSelectorHarness)
  await firstHarness.openCustomGroupColumnSelectorDialog()
  await secondHarness.openCustomGroupColumnSelectorDialog()
  return [fixture.nativeElement, second.nativeElement]
}

describe('CustomGroupColumnSelectorComponent [a11y] open button popup semantics', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CustomGroupColumnSelectorComponent],
      imports: [
        CommonModule,
        AngularAcceleratorOptimusModule,
        FormsModule,
        TranslateModule.forRoot(),
        OcxTooltipDirective,
      ],
      providers: [
        provideTranslateTestingService({
          en: require('../../../../assets/i18n/en.json'),
          de: require('../../../../assets/i18n/de.json'),
        }),
        DataViewStateService,
      ],
    }).compileComponents()

    fixture = TestBed.createComponent(CustomGroupColumnSelectorComponent)
    component = fixture.componentInstance
  })

  it('announces haspopup/expanded on the inner button and sets aria-controls only while open', () => {
    fixture.detectChanges()
    const innerButton = getTrigger(fixture.nativeElement)
    const pButton = fixture.nativeElement.querySelector('#customGroupColumnSelectorButton') as HTMLElement
    expect(pButton.getAttributeNames().filter((n) => n.startsWith('aria-') && n !== 'aria-describedby')).toEqual([])
    expect(innerButton.getAttribute('aria-haspopup')).toBe('dialog')
    expect(innerButton.getAttribute('aria-expanded')).toBe('false')
    expect(innerButton.hasAttribute('aria-controls')).toBe(false)

    component.visible.set(true)
    fixture.detectChanges()
    expect(innerButton.getAttribute('aria-expanded')).toBe('true')
    const controlledDialog = document.getElementById(innerButton.getAttribute('aria-controls')!)
    expect(controlledDialog?.tagName).toBe('P-DIALOG')

    component.visible.set(false)
    fixture.detectChanges()
    expect(innerButton.getAttribute('aria-expanded')).toBe('false')
    expect(innerButton.hasAttribute('aria-controls')).toBe(false)
  })

  it('given two selectors, when both dialogs open, then each trigger controls its own dialog', async () => {
    const [firstRoot, secondRoot] = await openBothPopups()

    // an absent trigger, dialog or reference would compare equal to each other and prove nothing
    expect([getControls(firstRoot), getControls(secondRoot)]).toEqual([expect.any(String), expect.any(String)])
    expect(getControls(firstRoot)).not.toBe(getControls(secondRoot))
    expect([firstRoot.querySelector('p-dialog')?.id, secondRoot.querySelector('p-dialog')?.id]).toEqual([
      getControls(firstRoot),
      getControls(secondRoot),
    ])
    expectInstanceScopedIds([firstRoot, secondRoot])
    await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })
  })
})
