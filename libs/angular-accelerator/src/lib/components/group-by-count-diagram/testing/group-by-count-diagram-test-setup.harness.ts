import { HarnessLoader } from '@angular/cdk/testing'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { EnvironmentProviders, Provider } from '@angular/core'
import { AngularAcceleratorModule } from '../../../angular-accelerator.module'
import { OcxTooltipDirective } from '../../../directives/tooltip.directive'
import { DiagramColumn } from '../../../model/diagram-column'
import { DiagramComponent } from '../../diagram/diagram.component'
import { GroupByCountDiagramComponent } from '../group-by-count-diagram.component'

export interface GroupByCountDiagramTestSetup {
  fixture: ComponentFixture<GroupByCountDiagramComponent>
  component: GroupByCountDiagramComponent
  translateService: TranslateService
  loader: HarnessLoader
}

export interface GroupByCountDiagramTestSetupOptions {
  data: unknown[]
  column: DiagramColumn
  sumKey: string
  colors?: Record<string, string>
}

// `provideHttpClient` and friends return EnvironmentProviders, not Provider, so the array needs the union
// type. Narrowing it to `Provider[]` makes this file fail to compile (TS2322), and it is only reachable from
// specs, which are excluded from the library build, so the library build does not surface it.
const TRANSLATION_PROVIDERS: (Provider | EnvironmentProviders)[] = [
  provideHttpClient(withInterceptorsFromDi()),
  provideHttpClientTesting(),
  provideTranslateTestingService({
    en: require('../../../../../assets/i18n/en.json'),
    de: require('../../../../../assets/i18n/de.json'),
  }),
]

/**
 * Creates the `ocx-group-by-count-diagram` fixture shared by its specs, declaring the diagram it embeds
 * and loading the translations of the library.
 *
 * @param options the inputs the component under test starts with
 * @returns the created fixture together with the component, the translate service and the harness loader
 */
export async function setupGroupByCountDiagram(
  options: GroupByCountDiagramTestSetupOptions
): Promise<GroupByCountDiagramTestSetup> {
  await TestBed.configureTestingModule({
    declarations: [GroupByCountDiagramComponent, DiagramComponent],
    imports: [AngularAcceleratorModule, OcxTooltipDirective],
    providers: TRANSLATION_PROVIDERS,
  }).compileComponents()

  const fixture = TestBed.createComponent(GroupByCountDiagramComponent)
  const translateService = TestBed.inject(TranslateService)
  translateService.setFallbackLang('en')
  translateService.use('en')

  applyInputs(fixture, options)
  fixture.detectChanges()

  return {
    fixture,
    component: fixture.componentInstance,
    translateService,
    loader: TestbedHarnessEnvironment.loader(fixture),
  }
}

function applyInputs(
  fixture: ComponentFixture<GroupByCountDiagramComponent>,
  options: GroupByCountDiagramTestSetupOptions
): void {
  fixture.componentRef.setInput('data', options.data)
  fixture.componentRef.setInput('column', options.column)
  fixture.componentRef.setInput('sumKey', options.sumKey)
  if (options.colors) {
    fixture.componentInstance.colors.set(options.colors)
  }
}
