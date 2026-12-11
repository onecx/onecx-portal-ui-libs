import { CommonModule } from '@angular/common'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { TranslateModule } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { CustomGroupColumnSelectorComponent } from './custom-group-column-selector.component'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DataViewStateService } from '../../services/data-view-state.service'

// Split out of custom-group-column-selector.component.spec.ts to keep that legacy file from growing
// (Clean Code Guardrail: no net growth of an already over-limit file).
describe('CustomGroupColumnSelectorComponent [a11y] open button popup semantics', () => {
  let component: CustomGroupColumnSelectorComponent
  let fixture: ComponentFixture<CustomGroupColumnSelectorComponent>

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

  const innerButton = () =>
    fixture.nativeElement.querySelector('#customGroupColumnSelectorButton button') as HTMLButtonElement

  it('announces haspopup/expanded on the inner button and sets aria-controls only while open', () => {
    fixture.detectChanges()
    const pButton = fixture.nativeElement.querySelector('#customGroupColumnSelectorButton') as HTMLElement
    expect(pButton.getAttributeNames().filter((n) => n.startsWith('aria-') && n !== 'aria-describedby')).toEqual([])
    expect(innerButton().getAttribute('aria-haspopup')).toBe('dialog')
    expect(innerButton().getAttribute('aria-expanded')).toBe('false')
    expect(innerButton().hasAttribute('aria-controls')).toBe(false)

    component.visible.set(true)
    fixture.detectChanges()
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')
    const controlledDialog = document.getElementById(innerButton().getAttribute('aria-controls')!)
    expect(controlledDialog?.tagName).toBe('P-DIALOG')

    component.visible.set(false)
    fixture.detectChanges()
    expect(innerButton().getAttribute('aria-expanded')).toBe('false')
    expect(innerButton().hasAttribute('aria-controls')).toBe(false)
  })
})
