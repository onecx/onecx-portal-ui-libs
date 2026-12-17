import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RouterTestingModule } from '@angular/router/testing'
import { expectNoAxeViolations, provideTranslateTestingService } from '@onecx/angular-testing'
import { AppStateService, CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import {
  ConfigurationServiceMock,
  provideAppStateServiceMock,
  provideConfigurationServiceMock,
  provideUserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { BreadcrumbModule } from '@openng/optimus-ui/breadcrumb'
import { ButtonModule } from '@openng/optimus-ui/button'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { IfPermissionDirective } from '../../directives/if-permission.directive'
import { PageHeaderComponent } from '../page-header/page-header.component'
import { SearchHeaderComponent } from './search-header.component'
import { expectInstanceScopedIds, INSTANCE_ID_AXE_RULES, SearchHeaderHarness } from '@onecx/angular-accelerator/testing'

async function createFixture(): Promise<ComponentFixture<SearchHeaderComponent>> {
  await TestBed.configureTestingModule({
    declarations: [SearchHeaderComponent, PageHeaderComponent, IfPermissionDirective],
    imports: [RouterTestingModule, ButtonModule, BreadcrumbModule, AngularAcceleratorModule],
    providers: [
      AppStateService,
      provideHttpClient(withInterceptorsFromDi()),
      provideHttpClientTesting(),
      provideAppStateServiceMock(),
      provideUserServiceMock(),
      provideTranslateTestingService({
        en: require('../../../../assets/i18n/en.json'),
        de: require('../../../../assets/i18n/de.json'),
      }),
      provideConfigurationServiceMock(),
    ],
  }).compileComponents()

  const configurationService = TestBed.inject(ConfigurationService) as any as ConfigurationServiceMock
  await configurationService.setProperty(CONFIG_KEY.ONECX_PORTAL_SEARCH_BUTTONS_REVERSED, 'false')

  const fixture = TestBed.createComponent(SearchHeaderComponent)
  fixture.detectChanges()
  return fixture
}

const renderAdvanced = async (f: ComponentFixture<SearchHeaderComponent>): Promise<void> => {
  f.componentInstance.hasAdvanced.set(true)
  f.detectChanges()
  await f.whenStable()
  f.detectChanges()
}

const idsOf = (f: ComponentFixture<SearchHeaderComponent>): Record<string, boolean> => ({
  legacyPageHeader: f.nativeElement.querySelector('#page-header') !== null,
  suffixedPageHeader: f.nativeElement.querySelector('#page-header-1') !== null,
  legacyAdvanced: f.nativeElement.querySelector('#simpleAdvancedButton') !== null,
  suffixedAdvanced: f.nativeElement.querySelector('#simpleAdvancedButton-1') !== null,
})

const LEGACY_IDS = { legacyPageHeader: true, suffixedPageHeader: false, legacyAdvanced: true, suffixedAdvanced: false }
const SUFFIXED_IDS = {
  legacyPageHeader: false,
  suffixedPageHeader: true,
  legacyAdvanced: false,
  suffixedAdvanced: true,
}

/**
 * The instance id registry is module level state: slot allocation depends on creation order, so the tests in
 * this file create their fixtures in a fixed order and destroy the extra ones again.
 */
describe('SearchHeaderComponent instance scoped ids', () => {
  let fixture: ComponentFixture<SearchHeaderComponent>

  it('should scope the inner page header ids by the search header instance, not by the outer page header instances', async () => {
    fixture = await createFixture()
    const second = TestBed.createComponent(SearchHeaderComponent)
    // the outer page header takes slot 0 of the `ocx-page-header` registry, so the inner page header
    // of the first search header must not inherit the `-1` suffix from it
    const outerPageHeader = TestBed.createComponent(PageHeaderComponent)
    outerPageHeader.detectChanges()
    await outerPageHeader.whenStable()

    for (const f of [fixture, second]) {
      f.componentRef.setInput('subheader', 'Subheader')
      await renderAdvanced(f)
    }

    expect(idsOf(fixture)).toEqual(LEGACY_IDS)
    expect(idsOf(second)).toEqual(SUFFIXED_IDS)
    expectInstanceScopedIds([outerPageHeader.nativeElement, fixture.nativeElement, second.nativeElement])
    await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })

    const secondHarness = await TestbedHarnessEnvironment.harnessForFixture(second, SearchHeaderHarness)
    const advancedButton = await secondHarness.getSimpleAdvancedButton()
    expect(await advancedButton?.getId()).toBe('simpleAdvancedButton-1')

    outerPageHeader.destroy()
  })

  it('should keep the legacy ids of the first instance when only two search headers are alive', async () => {
    // the sibling page header of the previous test is destroyed again, so the slot must not be reused wrongly
    fixture = await createFixture()
    const second = TestBed.createComponent(SearchHeaderComponent)

    await renderAdvanced(fixture)
    await renderAdvanced(second)

    expect(idsOf(fixture)).toMatchObject({ legacyPageHeader: true, legacyAdvanced: true })
    expect(idsOf(second)).toMatchObject({ suffixedPageHeader: true, suffixedAdvanced: true })

    second.destroy()
  })
})
