import { TestBed } from '@angular/core/testing'
import { FormsModule } from '@angular/forms'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { DataLayoutSelectionHarness } from '@onecx/angular-accelerator/testing'
import { expectNoAxeViolations, provideTranslateTestingService } from '@onecx/angular-testing'
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton'
import { firstValueFrom } from 'rxjs'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { ViewLayout } from '../../model/view-layout.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { DataLayoutSelectionComponent, DataLayoutSelectionComponentState } from './data-layout-selection.component'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

const ALL_LAYOUTS = ['list', 'grid', 'table']

describe('DataLayoutSelectionComponent behavior', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DataLayoutSelectionComponent],
      imports: [TranslateModule.forRoot(), FormsModule, SelectButtonModule, OcxTooltipDirective],
      providers: [
        DataViewStateService,
        provideTranslateTestingService({ en: require('../../../../assets/i18n/en.json') }),
      ],
    }).compileComponents()
    await firstValueFrom(TestBed.inject(TranslateService).use('en'))
  })

  const render = async (supportedViewLayouts: string[], layout?: ViewLayout) => {
    const fixture = TestBed.createComponent(DataLayoutSelectionComponent)
    const layoutChanges: ViewLayout[] = []
    const states: DataLayoutSelectionComponentState[] = []
    fixture.componentInstance.dataViewLayoutChange.subscribe((changed) => layoutChanges.push(changed))
    fixture.componentInstance.componentStateChanged.subscribe((state) => states.push(state))
    fixture.componentRef.setInput('supportedViewLayouts', supportedViewLayouts)
    const inputs = layout ? [layout] : []
    inputs.forEach((value) => fixture.componentRef.setInput('layout', value))
    fixture.detectChanges()
    await fixture.whenStable()
    const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataLayoutSelectionHarness)
    const element: HTMLElement = fixture.nativeElement
    return { harness, element, layoutChanges, states }
  }

  const optionLabels = (element: HTMLElement) =>
    Array.from(element.querySelectorAll('p-togglebutton .sr-only')).map((label) => label.textContent)

  describe('offered layouts', () => {
    it('given the supported layouts list, grid and table, when the component is rendered, then it offers List, Grid and Table', async () => {
      const { element } = await render(ALL_LAYOUTS)

      expect(optionLabels(element)).toEqual(['List', 'Grid', 'Table'])
    })

    it('given the supported layouts table and list, when the component is rendered, then it offers only List and Table', async () => {
      const { element } = await render(['table', 'list'])

      expect(optionLabels(element)).toEqual(['List', 'Table'])
    })

    it.each([
      ['a single supported layout', ['grid']],
      ['no supported layout', []],
    ])('given %s, when the component is rendered, then no select button is shown', async (_name, supported) => {
      const { element, states } = await render(supported)

      expect({
        reportedStates: states.length,
        selectButtons: element.querySelectorAll('p-selectbutton').length,
      }).toEqual({
        reportedStates: 1,
        selectButtons: 0,
      })
    })
  })

  describe('selected layout', () => {
    it.each<ViewLayout>(['list', 'grid', 'table'])(
      'given the layout %s, when the component is rendered, then that option is marked as selected',
      async (layout) => {
        const { harness } = await render(ALL_LAYOUTS, layout)

        expect(await harness.getCurrentLayout()).toBe(layout)
      }
    )

    it('given no layout, when the component is rendered, then the layout of the shared view state is marked as selected', async () => {
      const { harness } = await render(ALL_LAYOUTS)

      expect(await harness.getCurrentLayout()).toBe(TestBed.inject(DataViewStateService).layout())
    })

    it('given the layout list, when the user clicks the table option, then dataViewLayoutChange emits table', async () => {
      const { harness, layoutChanges } = await render(ALL_LAYOUTS, 'list')

      await harness.selectTableLayout()

      expect(layoutChanges).toEqual(['table'])
    })

    it('given the layout list, when the user clicks the table option, then the table option is marked as selected', async () => {
      const { harness } = await render(ALL_LAYOUTS, 'list')

      await harness.selectTableLayout()

      expect(await harness.getCurrentLayout()).toBe('table')
    })

    it('given the layout list, when the user clicks the table option, then the shared view state holds table', async () => {
      const { harness } = await render(ALL_LAYOUTS, 'list')

      await harness.selectTableLayout()

      expect(TestBed.inject(DataViewStateService).layout()).toBe('table')
    })
  })

  describe('reported state', () => {
    it('given the layout table, when the component is initialized, then componentStateChanged emits the layout once', async () => {
      const { states } = await render(ALL_LAYOUTS, 'table')

      expect(states).toEqual([{ layout: 'table' }])
    })

    it('given the layout list, when the user clicks the table option, then componentStateChanged emits table', async () => {
      const { harness, states } = await render(ALL_LAYOUTS, 'list')

      await harness.selectTableLayout()

      expect(states).toEqual([{ layout: 'list' }, { layout: 'table' }])
    })
  })

  describe('accessibility', () => {
    it('given the select button, when it is rendered, then every option has a text alternative that is not hidden', async () => {
      const { element } = await render(ALL_LAYOUTS)

      expect(
        Array.from(element.querySelectorAll('.sr-only:not([aria-hidden] .sr-only)')).map((label) => label.textContent)
      ).toEqual(['List', 'Grid', 'Table'])
    })

    it('given the select button, when it is rendered, then the icons are hidden from assistive technology', async () => {
      const { element } = await render(ALL_LAYOUTS)

      expect(Array.from(element.querySelectorAll('i')).map((icon) => icon.getAttribute('aria-hidden'))).toEqual([
        'true',
        'true',
        'true',
      ])
    })

    it.each([
      [0, 'List'],
      [1, 'Grid'],
      [2, 'Table'],
    ])('given the select button, when icon %s is hovered, then the tooltip shows %s', async (position, tooltip) => {
      const { element } = await render(ALL_LAYOUTS)

      element.querySelectorAll('i')[position].dispatchEvent(new MouseEvent('mouseenter'))

      await vi.waitFor(() => expect(document.querySelector('.p-tooltip-text')?.textContent).toBe(tooltip))
    })

    it('given the select button, when it is rendered, then its accessible name is the translated label', async () => {
      const { element } = await render(ALL_LAYOUTS)

      expect(element.querySelector('p-selectbutton')?.ariaLabel).toBe('Select layout')
    })

    it('given the select button, when it is rendered, then it does not take the focus', async () => {
      const { element } = await render(ALL_LAYOUTS)

      expect({
        options: element.querySelectorAll('p-togglebutton').length,
        autofocus: element.querySelectorAll('[autofocus]:not(p-selectbutton)').length,
        focusInside: element.contains(document.activeElement),
      }).toEqual({ options: 3, autofocus: 0, focusInside: false })
    })

    it('given the select button, when it is rendered, then it has no axe violations', async () => {
      const { element } = await render(ALL_LAYOUTS)

      await expect(expectNoAxeViolations(element)).resolves.toBeUndefined()
    })
  })
})
