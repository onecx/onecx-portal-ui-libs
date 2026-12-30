import { HarnessLoader } from '@angular/cdk/testing'
import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { TranslateService } from '@ngx-translate/core'
import 'jest-canvas-mock'
import { firstValueFrom, of } from 'rxjs'
import { DiagramHarness, provideTranslateTestingService, TestbedHarnessEnvironment } from '../../../../testing'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { DiagramComponent } from '../diagram/diagram.component'
import { DiagramType } from '../../model/diagram-type'
import { GroupByCountDiagramComponent } from './group-by-count-diagram.component'
import { setupGroupByCountDiagram } from './testing/group-by-count-diagram-test-setup.harness'

describe('GroupByCountDiagramComponent', () => {
  let translateService: TranslateService
  let component: GroupByCountDiagramComponent
  let fixture: ComponentFixture<GroupByCountDiagramComponent>
  let loader: HarnessLoader

  const definedSumKey = 'Total'

  const diagramData: { label: string; value: number; backgroundColor?: string }[] = [
    { label: 'test0', value: 1, backgroundColor: 'green' },
    { label: 'test1', value: 2, backgroundColor: 'darkgreen' },
    { label: 'test2', value: 4, backgroundColor: undefined },
  ]

  const originalData = [
    {
      version: 0,
      creationDate: '2023-09-12T09:34:11.997048Z',
      creationUser: 'creation user',
      modificationDate: '2023-09-12T09:34:11.997048Z',
      modificationUser: '',
      id: '195ee34e-41c6-47b7-8fc4-3f245dee7651',
      name: 'some name',
      description: '',
      status: 'some status',
      responsible: 'someone responsible',
      endDate: '2023-09-14T09:34:09Z',
      startDate: '2023-09-13T09:34:05Z',
      imagePath: '/path/to/image',
      testNumber: 'test0',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:33:58.544494Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:33:58.544494Z',
      modificationUser: '',
      id: '5f8bb05b-d089-485e-a234-0bb6ff25234e',
      name: 'example',
      description: 'example description',
      status: 'status example',
      responsible: '',
      endDate: '2023-09-13T09:33:55Z',
      startDate: '2023-09-12T09:33:53Z',
      imagePath: '',
      testNumber: 'test1',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 1',
      description: '',
      status: 'status name 1',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: 'test1',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 2',
      description: '',
      status: 'status name 2',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: 'test2',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 3',
      description: '',
      status: 'status name 3',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: 'test2',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 3',
      description: '',
      status: 'status name 4',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: 'test2',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 3',
      description: '',
      status: 'status name 5',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: 'test2',
    },
  ]

  const inputColumn = { columnType: ColumnType.STRING, id: 'testNumber' }

  const labelsMock = ['test0', 'test1', 'test2', 'testNone']

  async function getHarness() {
    return loader.getHarness(DiagramHarness)
  }

  async function getCanvasAriaLabel() {
    const harness = await getHarness()
    const canvas = await harness.getCanvasElement()
    return canvas?.getAttribute('aria-label')
  }

  beforeEach(async () => {
    const setup = await setupGroupByCountDiagram({
      data: originalData,
      column: inputColumn,
      sumKey: definedSumKey,
      colors: { test0: 'green', test1: 'darkgreen' },
    })
    fixture = setup.fixture
    component = setup.component
    translateService = setup.translateService
    loader = setup.loader
  })

  it('should create the group-by-count-diagram component', () => {
    expect(component).toBeTruthy()
    expect(component.data()).toEqual(originalData)
    expect(component.column()).toEqual(inputColumn)
    expect(component.columnType()).toBe(ColumnType.STRING)
    expect(component.columnField()).toBe('testNumber')
  })

  it('should convert the data properly to diagramData', async () => {
    const result = await firstValueFrom(component.diagramData$ ?? of())
    expect(result).toEqual(diagramData)
  })

  it('should load diagram harness', async () => {
    const diagram = await getHarness()
    expect(diagram).toBeTruthy()
  })

  it('should display the sumKey on the diagram component', async () => {
    const diagram = await getHarness()
    const displayedText = await diagram.getSumLabel()
    const definedSumKeyTranslation = translateService.instant(definedSumKey)
    expect(displayedText).toEqual(definedSumKeyTranslation)
  })

  it('should not display a selectButton on the diagram by default', async () => {
    expect(component.supportedDiagramTypes()).toEqual([])

    const diagramTypeSelectButton = await (await getHarness()).getDiagramTypeSelectButton()

    expect(diagramTypeSelectButton).toBe(null)
  })

  it('should display a selectButton on the diagram if supportedDiagramTypes is specified', async () => {
    fixture.componentRef.setInput('supportedDiagramTypes', [DiagramType.PIE, DiagramType.HORIZONTAL_BAR])

    const diagramTypeSelectButton = await (await getHarness()).getDiagramTypeSelectButton()

    expect(diagramTypeSelectButton).toBeTruthy()
  })

  it('should verify if all labels appear', async () => {
    fixture.componentRef.setInput('allLabelKeys', labelsMock)
    fixture.componentRef.setInput('showAllLabels', true)

    fixture.detectChanges()
    const ariaLabel = await getCanvasAriaLabel()

    expect(ariaLabel).toContain('test0: 1')
    expect(ariaLabel).toContain('test1: 2')
    expect(ariaLabel).toContain('test2: 4')
    expect(ariaLabel).toContain('testNone: 0')
    expect(ariaLabel).toContain('Total amount: 7')
    expect(component.allLabelKeys()).toEqual(labelsMock)
    expect(component.showAllLabels()).toBe(true)
    expect(component.colors()).toEqual({ test0: 'green', test1: 'darkgreen' })
  })

  it('should verify if label with zero count will not appear', async () => {
    fixture.componentRef.setInput('allLabelKeys', labelsMock)

    fixture.detectChanges()
    const ariaLabel = await getCanvasAriaLabel()

    expect(ariaLabel).not.toContain('testNone: 0')
    expect(ariaLabel).toContain('Total amount: 7')
    expect(component.allLabelKeys()).toEqual(labelsMock)
    expect(component.showAllLabels()).toBe(false)
  })

  // `dataClicked` forwards the `p-chart` payload unchanged. This used to pass a `{ label, value }` object
  // through, which is neither the input nor the output of the real handler, so it asserted nothing.
  it('should emit dataSelected event when dataClicked is called', () => {
    const emitSpy = jest.spyOn(component.dataSelected, 'emit')
    const payload = { index: 0, data: { label: 'test0', value: 1 } }

    component.dataClicked(payload)

    expect(emitSpy).toHaveBeenCalledWith(payload)
    expect(emitSpy).toHaveBeenCalledTimes(1)
  })

  it('should forward a legend selection of the diagram as dataSelected', async () => {
    const emitSpy = jest.spyOn(component.dataSelected, 'emit')
    const legendItems = await (await getHarness()).getLegendItems()

    await legendItems[1].click()

    expect(emitSpy).toHaveBeenCalledWith({
      element: { datasetIndex: 0, index: 1 },
      index: 1,
      data: diagramData[1],
    })
  })

  it('should pass title heading level and custom legends to the diagram', async () => {
    fixture.componentRef.setInput('chartTitleKey', 'Total')
    fixture.componentRef.setInput('titleHeadingLevel', 4)
    fixture.componentRef.setInput('customLegends', true)
    const diagram = await getHarness()

    expect(await (await diagram.getTitle())?.getProperty('tagName')).toBe('H4')
    expect(fixture.nativeElement.querySelector('.diagram-legend.custom-legends-container')).toBeTruthy()
  })

  // the static attribute form delivers a string; the numberAttribute transform must convert it
  it('should pass a heading level set as a static attribute to the diagram', async () => {
    @Component({
      standalone: true,
      imports: [AngularAcceleratorModule],
      template: '<ocx-group-by-count-diagram chartTitleKey="Total" titleHeadingLevel="5"></ocx-group-by-count-diagram>',
    })
    class StaticHeadingLevelHostComponent {}

    await TestBed.resetTestingModule()
    await TestBed.configureTestingModule({
      imports: [StaticHeadingLevelHostComponent],
      providers: [
        provideTranslateTestingService({
          en: require('../../../../assets/i18n/en.json'),
        }),
      ],
    }).compileComponents()
    const attributeFixture = TestBed.createComponent(StaticHeadingLevelHostComponent)
    attributeFixture.detectChanges()
    const diagram = await TestbedHarnessEnvironment.harnessForFixture(attributeFixture, DiagramHarness)

    expect(await (await diagram.getTitle())?.getProperty('tagName')).toBe('H5')
  })

  it('should emit diagramTypeChanged event when diagram type is changed', async () => {
    fixture.componentRef.setInput('supportedDiagramTypes', [DiagramType.PIE, DiagramType.HORIZONTAL_BAR])
    const emitDiagramTypeChangedSpy = jest.spyOn(component.diagramTypeChanged, 'emit')
    const emitComponentStateChangedSpy = jest.spyOn(component.componentStateChanged, 'emit')
    fixture.detectChanges()

    const harness = await getHarness()
    const buttons = await harness.getAllSelectionButtons()

    await buttons[1]?.click()
    fixture.detectChanges()

    expect(emitDiagramTypeChangedSpy).toHaveBeenCalledWith(DiagramType.HORIZONTAL_BAR)
    expect(component.diagramType()).toBe(DiagramType.HORIZONTAL_BAR)
    expect(emitComponentStateChangedSpy).toHaveBeenCalledWith({
      activeDiagramType: DiagramType.HORIZONTAL_BAR,
    })
  })

  it('should return translated keys when columnType is TranslationKey', async () => {
    const translationsMock = {
      test0: 'test0_en',
      test1: 'test1_en',
      test2: 'test2_en',
    }
    jest.spyOn(translateService, 'get').mockReturnValue(of(translationsMock))
    component.columnType.set(ColumnType.TRANSLATION_KEY)
    component.columnField.set('testNumber')
    fixture.detectChanges()

    const result = await firstValueFrom(component.diagramData$ ?? of([]))

    expect(result).toBeDefined()
    expect(result.length).toBe(3)
    expect(result[0].label).toBe('test0_en')
    expect(result[0].value).toBe(1)
  })

  it('should include missing labels with configured color when all labels are shown', async () => {
    component.colors.set({ ...component.colors(), test3: 'blue' })
    component.data.set([...originalData, { ...originalData[0], testNumber: 'test3' }])
    fixture.componentRef.setInput('allLabelKeys', labelsMock)
    fixture.componentRef.setInput('showAllLabels', true)
    fixture.detectChanges()

    const result = await firstValueFrom(component.diagramData$ ?? of([]))
    const extraLabel = result.find((entry) => entry.label === 'test3')

    expect(result.length).toBe(5)
    expect(extraLabel?.value).toBe(1)
    expect(extraLabel?.backgroundColor).toBe('blue')
  })

  it('should not set columnType and columnField when column is null', async () => {
    component.columnType.set(ColumnType.STRING)
    component.columnField.set('')
    fixture.componentRef.setInput('column', null)

    fixture.detectChanges()

    expect(component.columnType()).toEqual(ColumnType.STRING)
    expect(component.columnField()).toEqual('')
  })

  // The contrast guarantee of `MIN_GRAPHICS_CONTRAST` is measured inside `diagram.component.spec.ts`, so the only
  // thing that has to be proven here is that the input actually reaches the embedded diagram. Without this, the
  // `[colorPalette]` binding in the template could be dropped and every contrast test would still pass.
  it.each(['categorical', 'sequential'] as const)(
    'should forward colorPalette "%s" to the embedded diagram',
    (palette) => {
      fixture.componentRef.setInput('colorPalette', palette)
      fixture.detectChanges()

      const innerDiagram = fixture.debugElement.query(By.css('ocx-diagram')).componentInstance as DiagramComponent

      expect(innerDiagram.colorPalette()).toBe(palette)
    }
  )
})
