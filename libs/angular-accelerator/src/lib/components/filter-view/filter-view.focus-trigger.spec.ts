import { ComponentFixture, TestBed } from '@angular/core/testing'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { TranslateModule } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { of } from 'rxjs'
import { ButtonModule } from '@openng/optimus-ui/button'
import { PopoverModule } from '@openng/optimus-ui/popover'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { FilterViewComponent } from './filter-view.component'
import { DataViewStateService } from '../../services/data-view-state.service'
import { PortalDialogService } from '../../services/portal-dialog.service'

async function createFixture(): Promise<ComponentFixture<FilterViewComponent>> {
  await TestBed.configureTestingModule({
    declarations: [FilterViewComponent],
    imports: [
      CommonModule,
      FormsModule,
      TranslateModule.forRoot(),
      ButtonModule,
      PopoverModule,
      TooltipModule,
      OcxTooltipDirective,
    ],
    providers: [
      provideTranslateTestingService({}),
      DataViewStateService,
      { provide: PortalDialogService, useValue: { openDialog: jest.fn().mockReturnValue(of(null)) } },
    ],
  }).compileComponents()

  const fixture = TestBed.createComponent(FilterViewComponent)
  fixture.detectChanges()
  // Minimal stub to avoid accessing the real Optimus popover component
  ;(fixture.componentInstance as any).panel = () => ({ toggle: jest.fn() })
  return fixture
}

describe('FilterViewComponent focusTrigger', () => {
  let fixture: ComponentFixture<FilterViewComponent>
  let component: FilterViewComponent

  /** Spy on the manage button's inner focus without touching the private view query. */
  const stubManageButton = (): jest.Mock => {
    const manageFocus = jest.fn()
    ;(component as any).manageButton = () => ({ el: { nativeElement: { firstChild: { focus: manageFocus } } } })
    return manageFocus
  }

  const focusWithTrigger = (id: string): jest.Mock => {
    const focusSpy = jest.fn()
    component.trigger.set({ id, focus: focusSpy } as any)
    component.focusTrigger()
    return focusSpy
  }

  beforeEach(async () => {
    fixture = await createFixture()
    component = fixture.componentInstance
  })

  it('should focus trigger when trigger id is the base show-more id (first instance)', () => {
    const manageFocus = stubManageButton()

    const focusSpy = focusWithTrigger('ocxFilterViewShowMore')

    expect(focusSpy).toHaveBeenCalled()
    expect(manageFocus).not.toHaveBeenCalled()
  })

  it('should focus the show-more trigger when its id carries the instance suffix', () => {
    // A second live filter-view instance gets a suffixed show-more id ('ocxFilterViewShowMore-1'),
    // which the template renders on the button, so focusTrigger must compare against the
    // suffixed id instead of the unsuffixed literal. Read the suffixed id from the rendered button.
    const suffixedFixture = TestBed.createComponent(FilterViewComponent)
    const suffixed = suffixedFixture.componentInstance
    suffixedFixture.detectChanges()
    // this fixture must be a later instance (first live instance gets an empty suffix)
    expect(suffixed.idSuffix).not.toBe('')

    const showMoreButton = suffixedFixture.nativeElement.querySelector('button[id^="ocxFilterViewShowMore"]')
    if (showMoreButton) {
      // when the chips branch rendered, its id is the authoritative suffixed id
      expect(showMoreButton.id).toBe(`ocxFilterViewShowMore${suffixed.idSuffix}`)
    }

    component = suffixed
    const manageFocus = stubManageButton()

    const focusSpy = focusWithTrigger(`ocxFilterViewShowMore${suffixed.idSuffix}`)

    expect(focusSpy).toHaveBeenCalled()
    expect(manageFocus).not.toHaveBeenCalled()

    suffixedFixture.destroy()
  })

  it('should focus the manage button when the trigger id is foreign (not this show-more button)', () => {
    const manageFocus = stubManageButton()

    // e.g. the un-suffixed id in an instance that actually rendered the suffixed one, or any other element
    const focusSpy = focusWithTrigger('someOtherButton')

    expect(focusSpy).not.toHaveBeenCalled()
    expect(manageFocus).toHaveBeenCalled()
  })
})
