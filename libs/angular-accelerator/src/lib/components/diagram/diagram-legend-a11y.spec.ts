import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { DiagramHarness, provideTranslateTestingService, TestbedHarnessEnvironment } from '../../../../testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DiagramComponent, DiagramDataSelectedEvent } from './diagram.component'

// Use the power of 2 (2^n) to identify the error of a possibly failed test more quickly
const diagramData: { label: string; value: number }[] = [
  { label: 'test0', value: 1 },
  { label: 'test1', value: 2 },
  { label: 'test2', value: 4 },
  { label: 'test3', value: 8 },
  { label: 'test4', value: 16 },
  { label: 'test5', value: 32 },
  { label: 'test6', value: 64 },
]

interface DiagramFixture {
  component: DiagramComponent
  fixture: ComponentFixture<DiagramComponent>
  translateService: TranslateService
}

async function createDiagramFixture(): Promise<DiagramFixture> {
  await TestBed.configureTestingModule({
    declarations: [DiagramComponent],
    imports: [
      NoopAnimationsModule,
      FormsModule,
      AngularAcceleratorOptimusModule,
      TranslateModule.forRoot(),
      OcxTooltipDirective,
    ],
    providers: [
      provideHttpClient(withInterceptorsFromDi()),
      provideHttpClientTesting(),
      provideTranslateTestingService({
        en: require('./../../../../assets/i18n/en.json'),
        de: require('./../../../../assets/i18n/de.json'),
      }),
    ],
  }).compileComponents()
  const fixture = TestBed.createComponent(DiagramComponent)
  fixture.componentRef.setInput('data', diagramData)
  const translateService = TestBed.inject(TranslateService)
  translateService.setFallbackLang('en')
  translateService.use('en')
  return { component: fixture.componentInstance, fixture, translateService }
}

describe('DiagramComponent legend accessibility', () => {
  let translateService: TranslateService
  let component: DiagramComponent
  let fixture: ComponentFixture<DiagramComponent>

  beforeEach(async () => {
    ;({ component, fixture, translateService } = await createDiagramFixture())
    fixture.componentRef.setInput('sumKey', 'OCX_DIAGRAM.SUM')
  })

  describe('legend', () => {
    it('should render a legend button per entry with a translated count label and no color codes', async () => {
      const legendItems = await (
        await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
      ).getLegendItems()
      const countLabel = translateService.instant('OCX_DIAGRAM.LEGEND.COUNT')
      expect(legendItems).toHaveLength(diagramData.length)
      expect(await legendItems[1].getAttribute('type')).toBe('button')
      expect(await legendItems[1].text()).toBe(`test1: ${countLabel} 2`)
      expect(component.chartOptions().plugins?.legend?.display).toBe(false)
    })

    it('should label the legend list in the selected language', () => {
      translateService.use('de')
      fixture.detectChanges()
      const list = fixture.nativeElement.querySelector('ul.diagram-legend-list') as HTMLElement
      expect(list.getAttribute('aria-label')).toBe('Diagrammlegende')
    })

    it('should select an entry from the keyboard via the legend with Enter', async () => {
      const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
      const legendItems = await diagram.getLegendItems()
      let dataSelectedEvent: DiagramDataSelectedEvent | undefined
      component.dataSelected.subscribe((event) => (dataSelectedEvent = event))
      await legendItems[3].focus()
      expect(await legendItems[3].isFocused()).toBe(true)
      // a native button turns Enter into a click; happy-dom does not synthesise it, so send the keydown
      // the browser hears first and then the click that Enter triggers on the button
      const button = fixture.nativeElement.querySelectorAll('.diagram-legend button')[3] as HTMLButtonElement
      button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      button.click()

      expect(dataSelectedEvent).toMatchObject({ index: 3, data: diagramData[3] })
    })
  })
})
describe('DiagramComponent chart heading', () => {
  let fixture: ComponentFixture<DiagramComponent>

  beforeEach(async () => {
    ;({ fixture } = await createDiagramFixture())
  })

  it('should clamp an out-of-range title heading level to h2', async () => {
    fixture.componentRef.setInput('chartTitleKey', 'OCX_DIAGRAM.SUM')
    fixture.componentRef.setInput('titleHeadingLevel', 7)
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    expect(await (await diagram.getTitle())?.getProperty('tagName')).toBe('H2')
  })
})
