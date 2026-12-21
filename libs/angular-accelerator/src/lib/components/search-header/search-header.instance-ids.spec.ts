import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RouterTestingModule } from '@angular/router/testing'
import { expectNoAxeViolations, provideTranslateTestingService } from '@onecx/angular-testing'
import { AppStateService, CONFIG_KEY } from '@onecx/angular-integration-interface'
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

const created: ComponentFixture<unknown>[] = []

async function configureTestBed(): Promise<void> {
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

  const configurationService = TestBed.inject(ConfigurationServiceMock)
  await configurationService.setProperty(CONFIG_KEY.ONECX_PORTAL_SEARCH_BUTTONS_REVERSED, 'false')
}

async function createSearchHeader(): Promise<ComponentFixture<SearchHeaderComponent>> {
  const fixture = TestBed.createComponent(SearchHeaderComponent)
  created.push(fixture)
  fixture.componentRef.setInput('subheader', 'Subheader')
  fixture.componentInstance.hasAdvanced.set(true)
  fixture.componentInstance.resetted.subscribe()
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()
  return fixture
}

function createPageHeader(header: string): ComponentFixture<PageHeaderComponent> {
  const fixture = TestBed.createComponent(PageHeaderComponent)
  created.push(fixture)
  fixture.componentRef.setInput('header', header)
  fixture.detectChanges()
  return fixture
}

const headerIds = ['page-header', 'page-subheader', 'simpleAdvancedButton', 'searchButton', 'resetButton']

function expectSearchHeaderIds(fixture: ComponentFixture<SearchHeaderComponent>, suffix: string): void {
  const host: HTMLElement = fixture.nativeElement
  expect(headerIds.map((id) => host.querySelector(`[id^="${id}"]`)?.id)).toEqual(headerIds.map((id) => id + suffix))
}

describe('SearchHeaderComponent instance scoped ids', () => {
  beforeEach(configureTestBed)

  afterEach(() => {
    created
      .splice(0)
      .reverse()
      .forEach((fixture) => fixture.destroy())
  })

  it('given two search headers, when rendered, then each heading and its controls use the same suffix', async () => {
    const first = await createSearchHeader()
    const second = await createSearchHeader()

    expectSearchHeaderIds(first, '')
    expectSearchHeaderIds(second, '-1')
    expectInstanceScopedIds([first.nativeElement, second.nativeElement])
    await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })

    const secondHarness = await TestbedHarnessEnvironment.harnessForFixture(second, SearchHeaderHarness)
    const advancedButton = await secondHarness.getSimpleAdvancedButton()
    expect(await advancedButton?.getId()).toBe('simpleAdvancedButton-1')
  })

  it('given a standalone page header, when a search header follows it, then all search header ids are suffixed', async () => {
    const standalone = createPageHeader('Standalone title')
    const searchHeader = await createSearchHeader()

    expect(standalone.nativeElement.querySelector('#page-header')).not.toBeNull()
    expectSearchHeaderIds(searchHeader, '-1')
    expectInstanceScopedIds([standalone.nativeElement, searchHeader.nativeElement])
    await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })
  })

  it('given a search header, when a standalone header follows it, then only the standalone header is suffixed', async () => {
    const searchHeader = await createSearchHeader()
    const standalone = createPageHeader('Standalone title')

    expectSearchHeaderIds(searchHeader, '')
    expect(standalone.nativeElement.querySelector('#page-header-1')).not.toBeNull()
    expectInstanceScopedIds([standalone.nativeElement, searchHeader.nativeElement])
  })
})
