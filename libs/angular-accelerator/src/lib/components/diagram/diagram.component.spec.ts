import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import 'jest-canvas-mock'
import { OpenngIcons } from '@openng/optimus-ui/api'
import { DiagramHarness, provideTranslateTestingService, TestbedHarnessEnvironment } from '../../../../testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DiagramType } from '../../model/diagram-type'
import { ColorUtils } from '../../utils/colorutils'
import * as d3 from 'd3-scale-chromatic'
import {
  contrastRatio,
  ensureGraphicsContrast,
  getThemeColor,
  MIN_GRAPHICS_CONTRAST,
  parseColor,
  Rgb,
} from '../../utils/diagram-contrast-utils'
import {
  ChartDataSelectEvent,
  DiagramComponent,
  DiagramDataSelectedEvent,
  DiagramLayouts,
} from './diagram.component'
import { By } from '@angular/platform-browser'

declare global {
  interface Window {
    __setForcedColorsActive?: (active: boolean) => void
  }
}

describe('DiagramComponent', () => {
  let translateService: TranslateService
  let component: DiagramComponent
  let fixture: ComponentFixture<DiagramComponent>

  const definedSumKey = 'OCX_DIAGRAM.SUM'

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
  const numberOfResults = Math.pow(2, diagramData.length) - 1

  beforeEach(async () => {
    window.__setForcedColorsActive?.(false)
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

    fixture = TestBed.createComponent(DiagramComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('data', diagramData)
    fixture.componentRef.setInput('sumKey', definedSumKey)
    fixture.componentRef.setInput('fullHeight', false)
    translateService = TestBed.inject(TranslateService)
    translateService.setFallbackLang('en')
    translateService.use('en')
  })

  it('should create the diagram component', () => {
    expect(component).toBeTruthy()
  })

  it('loads diagramHarness', async () => {
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    expect(diagram).toBeTruthy()
  })

  it('should display the sumKey on the diagram component', async () => {
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const displayedText = await diagram.getSumLabel()
    const definedSumKeyTranslation = translateService.instant(definedSumKey)
    expect(displayedText).toEqual(definedSumKeyTranslation)
  })

  it('should be created', () => {
    expect(translateService).toBeTruthy()
  })

  it('should display the amountOfData on the diagram component', async () => {
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const displayedNumber = await diagram.getTotalNumberOfResults()
    expect(displayedNumber).toEqual(numberOfResults)
  })

  it('should display pie chart by default', async () => {
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const chartHarness = await diagram.getChart()
    const chartType = await chartHarness.getType()
    expect(chartType).toEqual('pie')
  })

  it('should display horizontal bar chart', async () => {
    fixture.componentRef.setInput('diagramType', DiagramType.HORIZONTAL_BAR)
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const chartHarness = await diagram.getChart()
    const chartType = await chartHarness.getType()
    expect(chartType).toEqual('bar')
  })

  it('should display vertical bar chart', async () => {
    fixture.componentRef.setInput('diagramType', DiagramType.VERTICAL_BAR)
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const chartHarness = await diagram.getChart()
    const chartType = await chartHarness.getType()
    expect(chartType).toEqual('bar')
  })

  it('should not display a diagramType select button by default', async () => {
    expect(component.supportedDiagramTypes()).toEqual([])
    expect(component.shownDiagramTypes()).toEqual([])

    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const diagramTypeSelectButton = await diagram.getDiagramTypeSelectButton()

    expect(diagramTypeSelectButton).toBe(null)
  })

  it('should render a diagramType select button if supportedDiagramTypes is specified', async () => {
    const expectedDiagramLayouts: DiagramLayouts[] = [
      {
        id: 'diagram-pie',
        icon: OpenngIcons.CHART_PIE,
        layout: DiagramType.PIE,
        tooltipKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.PIE',
        labelKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.PIE',
      },
      {
        id: 'diagram-horizontal-bar',
        icon: OpenngIcons.BARS,
        layout: DiagramType.HORIZONTAL_BAR,
        tooltipKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.HORIZONTAL_BAR',
        labelKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.HORIZONTAL_BAR',
      },
    ]

    fixture.componentRef.setInput('supportedDiagramTypes', [DiagramType.PIE, DiagramType.HORIZONTAL_BAR])
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const diagramTypeSelectButton = await diagram.getDiagramTypeSelectButton()
    const diagramTypeSelectButtonOptions = await diagram.getAllSelectionButtons()

    expect(component.shownDiagramTypes()).toEqual(expectedDiagramLayouts)
    expect(diagramTypeSelectButton).toBeTruthy()
    expect(diagramTypeSelectButtonOptions.length).toBe(2)
  })

  it('should change the rendered diagram whenever the select button is used to change the diagramType', async () => {
    fixture.componentRef.setInput('supportedDiagramTypes', [DiagramType.PIE, DiagramType.HORIZONTAL_BAR])

    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const diagramTypeSelectButton = await diagram.getDiagramTypeSelectButton()
    const diagramTypeSelectButtonOptions = await diagram.getAllSelectionButtons()

    let diagramTypeChangedEvent: DiagramType | undefined
    component.diagramTypeChanged.subscribe((event) => (diagramTypeChangedEvent = event))

    expect(diagramTypeSelectButton).toBeTruthy()
    expect(component.diagramType()).toBe(DiagramType.PIE)
    let chartHarness = await diagram.getChart()
    let chartType = await chartHarness.getType()
    expect(chartType).toEqual('pie')

    await diagramTypeSelectButtonOptions[1].click()
    expect(component.diagramType()).toBe(DiagramType.HORIZONTAL_BAR)
    chartHarness = await diagram.getChart()
    chartType = await chartHarness.getType()
    expect(chartType).toEqual('bar')
    expect(diagramTypeChangedEvent).toBe(DiagramType.HORIZONTAL_BAR)

    await diagramTypeSelectButtonOptions[0].click()
    expect(component.diagramType()).toBe(DiagramType.PIE)
    chartHarness = await diagram.getChart()
    chartType = await chartHarness.getType()
    expect(chartType).toEqual('pie')
    expect(diagramTypeChangedEvent).toBe(DiagramType.PIE)
  })

  it('should dynamically add/remove options to/from the diagramType select button', async () => {
    const allDiagramLayouts: DiagramLayouts[] = [
      {
        id: 'diagram-pie',
        icon: OpenngIcons.CHART_PIE,
        layout: DiagramType.PIE,
        tooltipKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.PIE',
        labelKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.PIE',
      },
      {
        id: 'diagram-horizontal-bar',
        icon: OpenngIcons.BARS,
        layout: DiagramType.HORIZONTAL_BAR,
        tooltipKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.HORIZONTAL_BAR',
        labelKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.HORIZONTAL_BAR',
      },
      {
        id: 'diagram-vertical-bar',
        icon: OpenngIcons.CHART_BAR,
        layout: DiagramType.VERTICAL_BAR,
        tooltipKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.VERTICAL_BAR',
        labelKey: 'OCX_DIAGRAM.SWITCH_DIAGRAM_TYPE.VERTICAL_BAR',
      },
    ]

    expect(component.shownDiagramTypes()).toEqual([])

    fixture.componentRef.setInput('supportedDiagramTypes', [DiagramType.PIE, DiagramType.HORIZONTAL_BAR])
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const diagramTypeSelectButton = await diagram.getDiagramTypeSelectButton()

    expect(diagramTypeSelectButton).toBeTruthy()
    expect(component.shownDiagramTypes()).toEqual(allDiagramLayouts.slice(0, 2))
    const diagramTypeSelectButtonOptions = await diagram.getAllSelectionButtons()
    expect(diagramTypeSelectButtonOptions.length).toBe(2)

    fixture.componentRef.setInput('supportedDiagramTypes', [
      DiagramType.PIE,
      DiagramType.HORIZONTAL_BAR,
      DiagramType.VERTICAL_BAR,
    ])
    const diagramTypeSelectButtonAfterUpdate = await diagram.getDiagramTypeSelectButton()
    const diagramTypeSelectButtonOptionsAfterUpdate = await diagram.getAllSelectionButtons()
    expect(diagramTypeSelectButtonAfterUpdate).toBeTruthy()
    expect(component.shownDiagramTypes()).toEqual(allDiagramLayouts)
    expect(diagramTypeSelectButtonOptionsAfterUpdate.length).toBe(3)
  })

  it('should automatically select the button for the currently displayed diagram', async () => {
    fixture.componentRef.setInput('supportedDiagramTypes', [DiagramType.PIE, DiagramType.HORIZONTAL_BAR])
    fixture.componentRef.setInput('diagramType', DiagramType.HORIZONTAL_BAR)

    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const diagramTypeSelectButtonOptions = await diagram.getAllSelectionButtons()

    expect(await diagramTypeSelectButtonOptions[0].hasClass('p-togglebutton-checked')).toEqual(false)
    expect(await diagramTypeSelectButtonOptions[1].hasClass('p-togglebutton-checked')).toEqual(true)
  })

  /**
   * The rendered colors are the Tableau hues run through `ensureGraphicsContrast`, so a light hue comes back
   * as a darkened `rgb(...)` string and a dark one is returned verbatim. This walks the expected hue through
   * the same adjustment, which keeps the assertion about which palette was used and not about the theme the
   * test happens to run under. `getThemeColor` returns `undefined` when a variable is unset, which is what
   * the component itself sees in this spec, so both sides take the same `ensureGraphicsContrast` fallback.
   */
  const expectedHue = (hue: string): string =>
    ensureGraphicsContrast(hue, getThemeColor('--content-bg-color'), getThemeColor('--text-color'))

  it('should use the categorical palette by default', () => {
    const interpolateSpy = jest.spyOn(ColorUtils, 'interpolateColors')

    fixture.detectChanges()

    expect(component.colorPalette()).toBe('categorical')
    expect(interpolateSpy).not.toHaveBeenCalled()
    const hues = d3.schemeTableau10.slice(0, diagramData.length)
    const colors = (component.chartData()?.datasets[0] as unknown as { backgroundColor: string[] }).backgroundColor
    expect(colors).toEqual(hues.map(expectedHue))
  })

  it('should repeat the categorical hues when there are more entries than hues', () => {
    const amount = d3.schemeTableau10.length + 2
    fixture.componentRef.setInput(
      'data',
      Array.from({ length: amount }, (_, i) => ({ label: `segment${i}`, value: i + 1 }))
    )
    fixture.detectChanges()

    const colors = (component.chartData()?.datasets[0] as unknown as { backgroundColor: string[] }).backgroundColor
    const repeatedHues = d3.schemeTableau10.slice(0, 2)
    expect(colors.slice(-2)).toEqual(repeatedHues.map(expectedHue))
  })

  it('should interpolate colors with the sequential palette (opt-out)', () => {
    const mockResult = diagramData.map((v, i) => i.toString())
    jest.spyOn(ColorUtils, 'interpolateColors').mockReturnValue(mockResult)
    fixture.componentRef.setInput('colorPalette', 'sequential')

    fixture.detectChanges()

    expect(component.chartData()?.datasets).toEqual([
      {
        data: diagramData.map((d) => d.value),
        backgroundColor: mockResult,
      },
    ])
  })

  it('should use custom colors', () => {
    fixture.componentRef.setInput('data', [
      { label: 'test0', value: 1, backgroundColor: 'blue' },
      { label: 'test1', value: 2, backgroundColor: 'red' },
    ])
    fixture.detectChanges()

    expect(component.chartData()?.datasets).toEqual([
      {
        data: [1, 2],
        backgroundColor: ['blue', 'red'],
      },
    ])
  })
  it('should interpolate all colors if not all items have custom colors and filling missing colors is not allowed', () => {
    const mockData = [
      { label: 'test0', value: 1, backgroundColor: 'blue' },
      { label: 'test1', value: 2 },
    ]
    const mockResult = mockData.map((v, i) => i.toString())
    jest.spyOn(ColorUtils, 'interpolateColors').mockReturnValue(mockResult)
    fixture.componentRef.setInput('colorPalette', 'sequential')
    fixture.componentRef.setInput('fillMissingColors', false)

    fixture.componentRef.setInput('data', mockData)
    fixture.detectChanges()

    expect(component.chartData()?.datasets).toEqual([
      {
        data: [1, 2],
        backgroundColor: ['0', '1'],
      },
    ])
  })
  it('should use custom colors and interpolate undefined ones if custom colors are forced', () => {
    const mockData = [
      { label: 'test0', value: 1, backgroundColor: 'blue' },
      { label: 'test1', value: 2 },
    ]
    const mockResult = mockData.map((v, i) => i.toString())
    jest.spyOn(ColorUtils, 'interpolateColors').mockReturnValue(mockResult)
    fixture.componentRef.setInput('colorPalette', 'sequential')

    fixture.componentRef.setInput('data', mockData)
    fixture.detectChanges()

    expect(component.chartData()?.datasets).toEqual([
      {
        data: [1, 2],
        backgroundColor: ['blue', '0'],
      },
    ])
  })

  it('should fill missing colors from the categorical palette', () => {
    fixture.componentRef.setInput('data', [
      { label: 'test0', value: 1, backgroundColor: 'blue' },
      { label: 'test1', value: 2 },
    ])
    fixture.detectChanges()

    expect(component.chartData()?.datasets).toEqual([
      {
        data: [1, 2],
        backgroundColor: ['blue', d3.schemeTableau10[0]],
      },
    ])
  })

  it('should set useFullHeight to true when fullHeight is true and diagramType is PIE', () => {
    fixture.componentRef.setInput('fullHeight', true)
    component.diagramType.set(DiagramType.PIE)
    expect(component.useFullHeight()).toBe(true)
  })

  it('should set useFullHeight to false when fullHeight is true and diagramType is not PIE', () => {
    fixture.componentRef.setInput('fullHeight', true)
    component.diagramType.set(DiagramType.HORIZONTAL_BAR)
    expect(component.useFullHeight()).toBe(false)
  })

  it('should set useFullHeight to false when fullHeight is false and diagramType is not PIE', () => {
    fixture.componentRef.setInput('fullHeight', false)
    component.diagramType.set(DiagramType.HORIZONTAL_BAR)
    expect(component.useFullHeight()).toBe(false)
  })

  it('should set useFullHeight to false when fullHeight is false and diagramType is PIE', () => {
    fixture.componentRef.setInput('fullHeight', false)
    component.diagramType.set(DiagramType.PIE)
    expect(component.useFullHeight()).toBe(false)
  })

  // Optimus `p-chart` emits `{ originalEvent, element, dataset }` from `onCanvasClick`, never an array.
  // These specs build that payload. The handler used to read `.length` off it, which made `dataSelected`
  // emit `undefined` for every real consumer while the specs stayed green on an invented array payload.
  function selectChartData(payload: object) {
    let dataSelectedEvent: DiagramDataSelectedEvent | undefined
    component.dataSelected.subscribe((event) => (dataSelectedEvent = event))

    // Earlier tests in this file clear the `data` input, and the chart is only rendered while data is set.
    fixture.componentRef.setInput('data', diagramData)
    fixture.detectChanges()

    fixture.debugElement.query(By.css('p-chart')).triggerEventHandler('onDataSelect', payload)

    return dataSelectedEvent
  }

  it('should emit the selected entry when a chart segment is clicked', async () => {
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
    const chartHarness = await diagram.getChart()

    const clickedElement = { datasetIndex: 0, index: 2 }
    const payload = {
      originalEvent: new MouseEvent('click'),
      element: clickedElement,
      dataset: [{ datasetIndex: 0, index: 0 }, clickedElement],
    }

    expect(selectChartData(payload)).toEqual({ ...payload, index: 2, data: diagramData[2] })
    expect(chartHarness).toBeTruthy()
  })

  // `dataset` is chart-wide: for a pie it holds every slice, so its length is the same for every click and
  // identifies nothing. `element` is the part that says what was clicked, and `element.index` has to be
  // resolved to the entry it identifies.
  it('should resolve the clicked element to the entry at that index', () => {
    const wholeDataset = diagramData.map((item, index) => ({ datasetIndex: 0, index }))
    const click = (element: object) => ({ originalEvent: new MouseEvent('click'), element, dataset: wholeDataset })

    expect(selectChartData(click({ datasetIndex: 0, index: 0 }))).toMatchObject({ index: 0, data: diagramData[0] })
    expect(selectChartData(click({ datasetIndex: 0, index: 1 }))).toMatchObject({ index: 1, data: diagramData[1] })
  })

  it('should keep the clicked chart element available for handlers of the former payload', () => {
    const clickedElement = { datasetIndex: 0, index: 2 }
    let received: ChartDataSelectEvent | undefined
    const formerHandler = (event: ChartDataSelectEvent) => (received = event)
    component.dataSelected.subscribe(formerHandler)

    selectChartData({ originalEvent: new MouseEvent('click'), element: clickedElement, dataset: [clickedElement] })

    expect(received?.element).toBe(clickedElement)
    expect(received?.dataset).toEqual([clickedElement])
    expect(received?.originalEvent).toBeInstanceOf(MouseEvent)
  })

  it('should not emit when the chart event names no element', () => {
    const emitSpy = jest.spyOn(component.dataSelected, 'emit')

    component.dataClicked({})

    expect(emitSpy).not.toHaveBeenCalled()
  })

  it('should not emit when the selected index has no data entry', () => {
    const emitSpy = jest.spyOn(component.dataSelected, 'emit')

    component.selectData(diagramData.length)
    fixture.componentRef.setInput('data', undefined)
    component.selectData(0)

    expect(emitSpy).not.toHaveBeenCalled()
  })

  it('should not set chartOptions and amoutOfData when data is null', () => {
    fixture.componentRef.setInput('data', null)
    fixture.detectChanges()

    expect(component.amountOfData()).toBeUndefined()
    expect(component.chartOptions()).toEqual({})
  })

  it('should not set chartOptions and amoutOfData when data is null', () => {
    fixture.componentRef.setInput('diagramType', null)
    fixture.detectChanges()

    expect(component.chartType()).toEqual('pie')
  })

  describe('High Contrast Mode', () => {
    it('should apply white chart label colors when high contrast mode is enabled', () => {
      window.__setForcedColorsActive?.(true)
      fixture.detectChanges()

      expect(component.chartOptions().plugins?.legend?.labels?.color).toEqual('#ffffff')
    })

    it('should apply text-color variable when high contrast mode is disabled', () => {
      window.__setForcedColorsActive?.(false)
      fixture.detectChanges()

      const expectedColor = getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim()
      expect(component.chartOptions().plugins?.legend?.labels?.color).toEqual(expectedColor)
    })
  })
  describe('Reduced motion', () => {
    const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
    const originalMatchMedia = globalThis.matchMedia
    let reducedMotionActive: boolean
    let reducedMotionListeners: Set<() => void>
    let reducedMotionMediaQuery: MediaQueryList

    // The outer fixture was created before matchMedia was mocked, so replace it
    // (destroying the old one) instead of keeping a second live component.
    function createDiagram() {
      fixture.destroy()
      fixture = TestBed.createComponent(DiagramComponent)
      fixture.componentRef.setInput('data', diagramData)
      fixture.detectChanges()
      return fixture
    }

    beforeEach(() => {
      reducedMotionActive = false
      reducedMotionListeners = new Set()
      reducedMotionMediaQuery = {
        media: reducedMotionQuery,
        get matches() {
          return reducedMotionActive
        },
        addEventListener: jest.fn((_type: string, listener: () => void) => reducedMotionListeners.add(listener)),
        removeEventListener: jest.fn((_type: string, listener: () => void) => reducedMotionListeners.delete(listener)),
      } as unknown as MediaQueryList
      globalThis.matchMedia = jest.fn((query: string) =>
        query === reducedMotionQuery ? reducedMotionMediaQuery : originalMatchMedia(query)
      )
    })

    afterEach(() => {
      globalThis.matchMedia = originalMatchMedia
    })

    it('should keep the default chart animation when reduced motion is not requested', () => {
      const diagramFixture = createDiagram()

      expect(diagramFixture.componentInstance.chartOptions().animation).toBeUndefined()
    })

    it('should disable the chart animation when reduced motion is requested', () => {
      reducedMotionActive = true
      const diagramFixture = createDiagram()

      expect(diagramFixture.componentInstance.chartOptions().animation).toBe(false)
    })

    it('should update the chart animation when the reduced motion preference changes', () => {
      const diagramFixture = createDiagram()
      expect(reducedMotionMediaQuery.addEventListener).toHaveBeenCalledWith(
        'change',
        diagramFixture.componentInstance.refreshTheme
      )

      reducedMotionActive = true
      reducedMotionListeners.forEach((listener) => listener())
      expect(diagramFixture.componentInstance.chartOptions().animation).toBe(false)

      reducedMotionActive = false
      reducedMotionListeners.forEach((listener) => listener())
      expect(diagramFixture.componentInstance.chartOptions().animation).toBeUndefined()
    })

    it('should remove the reduced motion listener on destroy', () => {
      const diagramFixture = createDiagram()
      const refreshTheme = diagramFixture.componentInstance.refreshTheme

      diagramFixture.destroy()

      expect(reducedMotionMediaQuery.removeEventListener).toHaveBeenCalledWith('change', refreshTheme)
      expect(reducedMotionListeners.size).toBe(0)
    })
  })

  describe('Accessibility', () => {
    it('should render a legend button per entry that reads "label: count" without color codes', async () => {
      const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
      const legendItems = await diagram.getLegendItems()

      expect(legendItems.length).toBe(diagramData.length)
      expect(await legendItems[1].getAttribute('type')).toBe('button')
      // the count label itself is covered in diagram-legend-a11y.spec.ts
      expect((await legendItems[1].text()).trimEnd()).toBe('test1: Count 2')
      expect(component.chartOptions().plugins?.legend?.display).toBe(false)
    })

    it('should select an entry from the keyboard via the legend', async () => {
      const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)
      const legendItems = await diagram.getLegendItems()
      let dataSelectedEvent: DiagramDataSelectedEvent | undefined
      component.dataSelected.subscribe((event) => (dataSelectedEvent = event))

      await legendItems[3].focus()
      expect(await legendItems[3].isFocused()).toBe(true)
      // a native button turns Enter and Space into a click
      await legendItems[3].click()

      expect(dataSelectedEvent).toEqual({ element: { datasetIndex: 0, index: 3 }, index: 3, data: diagramData[3] })
    })

    it('should not render an empty legend list when there is no data', () => {
      fixture.componentRef.setInput('data', [])
      fixture.detectChanges()

      expect(fixture.nativeElement.querySelector('.diagram-legend')).toBeNull()
      expect(fixture.nativeElement.querySelector('ul[aria-label]')).toBeNull()
    })

    it('should render the two column legend in a scroll container with custom legends', async () => {
      fixture.componentRef.setInput('customLegends', true)
      fixture.detectChanges()

      const container = fixture.debugElement.query(By.css('.diagram-legend')).nativeElement as HTMLElement
      expect(container.classList).toContain('custom-legends-container')
      expect(container.getAttribute('aria-hidden')).toBeNull()
    })

    it('should not add a focus stop on the chart', () => {
      fixture.detectChanges()

      const chart = fixture.debugElement.query(By.css('p-chart')).nativeElement as HTMLElement
      expect(chart.hasAttribute('tabindex')).toBe(false)
      expect(chart.hasAttribute('aria-describedby')).toBe(false)
    })

    it('should render the title as a heading with a configurable level', async () => {
      fixture.componentRef.setInput('chartTitleKey', 'OCX_DIAGRAM.SUM')
      const diagram = await TestbedHarnessEnvironment.harnessForFixture(fixture, DiagramHarness)

      expect(await (await diagram.getTitle())?.getProperty('tagName')).toBe('H2')
      for (const level of [1, 3, 4, 5, 6]) {
        fixture.componentRef.setInput('titleHeadingLevel', level)
        expect(await (await diagram.getTitle())?.getProperty('tagName')).toBe(`H${level}`)
      }
    })

    // the static attribute form delivers a string; the numberAttribute transform must convert it
    it('should honour the heading level set as a static attribute', async () => {
      @Component({
        standalone: false,
        template: '<ocx-diagram chartTitleKey="OCX_DIAGRAM.SUM" titleHeadingLevel="3"></ocx-diagram>',
      })
      class StaticHeadingLevelHostComponent {}

      await TestBed.resetTestingModule()
      await TestBed.configureTestingModule({
        declarations: [StaticHeadingLevelHostComponent, DiagramComponent],
        imports: [NoopAnimationsModule, FormsModule, AngularAcceleratorOptimusModule, TranslateModule.forRoot()],
        providers: [
          provideHttpClient(withInterceptorsFromDi()),
          provideHttpClientTesting(),
          provideTranslateTestingService({ en: require('./../../../../assets/i18n/en.json') }),
        ],
      }).compileComponents()

      const attributeFixture = TestBed.createComponent(StaticHeadingLevelHostComponent)
      attributeFixture.detectChanges()
      const diagram = await TestbedHarnessEnvironment.harnessForFixture(attributeFixture, DiagramHarness)

      expect(await (await diagram.getTitle())?.getProperty('tagName')).toBe('H3')
    })

    it('should list label and count in the screen reader table without color codes', () => {
      fixture.componentRef.setInput('data', [{ label: 'test0', value: 1, backgroundColor: '#ff0000' }])
      fixture.detectChanges()

      const table = fixture.nativeElement.querySelector('table') as HTMLTableElement
      expect(table.querySelector('caption')).toBeNull()
      expect(table.querySelectorAll('thead th').length).toBe(2)
      const cells = Array.from(table.querySelectorAll('tbody tr:first-child > *'))
      expect(cells.map((cell) => [cell.tagName, cell.textContent?.trim()])).toEqual([
        ['TH', 'test0'],
        ['TD', '1'],
      ])
      expect(table.textContent).not.toContain('#ff0000')
    })

    // The unit-test axe run (happy-dom) does not flag a nameless custom-element host with role="button" (p-togglebutton),
    // so the sr-only DOM assertion is the guard for the button names. The Storybook axe run covers button-name.
    it('should give every diagram type toggle button a visually hidden accessible name', async () => {
      fixture.componentRef.setInput('supportedDiagramTypes', [DiagramType.PIE, DiagramType.HORIZONTAL_BAR])
      fixture.detectChanges()
      await fixture.whenStable()

      const toggleButtons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('p-togglebutton'))
      expect(toggleButtons.map((button) => button.querySelector('.sr-only')?.textContent?.trim())).toEqual([
        'Switch to pie chart',
        'Switch to horizontal bar chart',
      ])
      toggleButtons.forEach((button) => expect(button.querySelector('.sr-only')?.closest('[aria-hidden]')).toBeNull())
    })

    describe('palette', () => {
      const themes = [
        { name: 'light', background: '#ffffff', text: '#212529' },
        { name: 'dark', background: '#1e1e1e', text: '#f8f9fa' },
      ]

      beforeEach(() => jest.restoreAllMocks())

      afterEach(() => {
        document.documentElement.style.removeProperty('--content-bg-color')
        document.documentElement.style.removeProperty('--text-color')
      })

      const palettes = ['categorical', 'sequential'] as const
      it.each(themes.flatMap((theme) => palettes.map((palette) => ({ ...theme, palette }))))(
        'should give 12 generated $palette segments at least 3:1 against the $name background and separate them by a background border',
        ({ background, text, palette }) => {
          fixture.componentRef.setInput('colorPalette', palette)
          document.documentElement.style.setProperty('--content-bg-color', background)
          document.documentElement.style.setProperty('--text-color', text)
          fixture.componentRef.setInput(
            'data',
            Array.from({ length: 12 }, (_, i) => ({ label: `segment${i}`, value: i + 1 }))
          )
          fixture.detectChanges()

          const dataset = component.chartData()?.datasets[0] as unknown as {
            backgroundColor: string[]
            borderColor?: string
          }
          const bg = parseColor(background) as Rgb
          expect(dataset.backgroundColor.length).toBe(12)
          dataset.backgroundColor.forEach((color) => {
            expect(contrastRatio(parseColor(color) as Rgb, bg)).toBeGreaterThanOrEqual(MIN_GRAPHICS_CONTRAST)
          })
          expect(dataset.borderColor).toBe(background)
        }
      )
    })

    it('should carry the count on every legend item so the screen reader span is not empty', async () => {
      fixture.componentRef.setInput('customLegends', true)
      fixture.componentRef.setInput('diagramType', DiagramType.PIE)
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()

      // The legend's screen-reader span prints `value` as the count. It used to render empty because
      // generateChart mapped only `label` and `color` into legendItems. Colours are deliberately
      // left unasserted: this spec supplies no colors, so they are undefined by design.
      expect(component.legendItems.map((item) => item.value)).toEqual(diagramData.map((item) => item.value))
      expect(component.legendItems.map((item) => item.label)).toEqual(diagramData.map((item) => item.label))
      expect(component.legendItems.every((item) => item.value !== undefined)).toBe(true)
    })
  })
})
