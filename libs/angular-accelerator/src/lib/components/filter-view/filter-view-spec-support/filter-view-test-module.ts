import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { ButtonModule } from '@openng/optimus-ui/button'
import { ChipModule } from '@openng/optimus-ui/chip'
import { PopoverModule } from '@openng/optimus-ui/popover'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { TranslateModule, TranslationObject } from '@ngx-translate/core'
import { of } from 'rxjs'
import { IfBreakpointDirective } from '../../../directives/if-breakpoint.directive'
import { OcxTooltipDirective } from '../../../directives/tooltip.directive'
import { DataViewStateService } from '../../../services/data-view-state.service'
import { PortalDialogService } from '../../../services/portal-dialog.service'
import { FilterViewComponent } from '../filter-view.component'

/**
 * What the filter view test module has to declare, import and provide. The filter view is not
 * standalone and reaches into a popover, a chip and a tooltip module, so every spec that renders it
 * needs the same set-up.
 */
export function configureFilterViewTestModule(translate?: Record<string, TranslationObject>): {
  declarations: unknown[]
  imports: unknown[]
  providers: unknown[]
} {
  return {
    declarations: [FilterViewComponent, IfBreakpointDirective],
    imports: [
      CommonModule,
      FormsModule,
      OcxTooltipDirective,
      TranslateModule.forRoot(),
      ButtonModule,
      ChipModule,
      PopoverModule,
      TooltipModule,
    ],
    providers: [
      provideTranslateTestingService(translate ?? {}),
      DataViewStateService,
      // the filter view opens the add filter dialog through the portal, which no test module can render
      { provide: PortalDialogService, useValue: { openDialog: jest.fn().mockReturnValue(of(null)) } },
    ],
  }
}
