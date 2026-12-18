import { ChangeDetectionStrategy, Component, Input, computed, importProvidersFrom, signal } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { Meta, StoryFn, applicationConfig, moduleMetadata } from '@storybook/angular'
import { BreadcrumbModule } from '@openng/optimus-ui/breadcrumb'
import { ButtonModule } from '@openng/optimus-ui/button'
import { MenuModule } from '@openng/optimus-ui/menu'
import { SkeletonModule } from '@openng/optimus-ui/skeleton'
import { ChartModule } from '@openng/optimus-ui/chart'
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton'
import { StorybookTranslateModule } from '../../storybook-translate.module'
import { DynamicPipe } from '../../pipes/dynamic.pipe'
import { DiagramType } from '../../model/diagram-type'
import { GroupByCountDiagramComponent, GroupByCountDiagramComponentState } from './group-by-count-diagram.component'
import { ChartDataSelectEvent, DiagramComponent } from '../diagram/diagram.component'
import { ColumnType } from '../../model/column-type.model'
import { StorybookThemeModule } from '../../storybook-theme.module'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { FormsModule } from '@angular/forms'

const FRUIT_TYPE: string[] = []

function generateGroupByCountMockData(fruitCount = 10, itemsPerFruit = 2) {
  const fruits = Array.from({ length: fruitCount }, (_, i) => `Fruit ${i + 1}`)

  let id = 1
  const data: { id: number; fruitType: string; name: string }[] = []
  const fruitNames = fruits.slice(0, fruitCount)

  fruitNames.forEach((fruit, index) => {
    const fruitType = `chart.fruit${index + 1}`
    FRUIT_TYPE.push(fruitType)
    for (let i = 0; i < itemsPerFruit; i++) {
      data.push({
        id: id++,
        fruitType: `chart.fruit${index + 1}`,
        name: `${fruit}${i + 1}`,
      })
    }
  })

  return data
}

/**
 * Flattens the chart payload to the fields that identify the click. Only primitives are read — see
 * `selected` for why the payload cannot be serialised.
 *
 * `labels` resolves `element.index` to the group it names, so a click can be matched against a slice that
 * is visible on the page. It mirrors the component's own grouping: count of rows per distinct value of
 * `column.id`, in first-appearance order.
 */
function describeSelected(event: ChartDataSelectEvent | null, labels: string[]): SelectedDescription {
  const element = event?.element as { index?: number; datasetIndex?: number } | undefined
  const index = element?.index
  const label = typeof index === 'number' ? labels[index] : undefined
  return {
    index,
    datasetIndex: element?.datasetIndex,
    // `dataset` is chart-wide, so this is the same number on every click. Shown only to make that visible.
    datasetLength: Array.isArray(event?.dataset) ? event.dataset.length : undefined,
    label,
  }
}

interface SelectedDescription {
  index?: number
  datasetIndex?: number
  datasetLength?: number
  label?: string
}

/**
 * Story-only host that renders `ocx-group-by-count-diagram` and shows the three events it emits, so the
 * wiring the component performs on behalf of its consumer is visible on the page.
 *
 * The emitted values are held in signals because the Storybook renderer assigns `props` and runs change
 * detection once per emission; a plain object property would be written but never re-rendered.
 */
@Component({
  standalone: false,
  selector: 'ocx-group-by-count-diagram-event-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <ocx-group-by-count-diagram
      [diagramType]="diagramType"
      [data]="data"
      [sumKey]="sumKey"
      [column]="column"
      [customLegends]="customLegends"
      [fillMissingColors]="fillMissingColors"
      [supportedDiagramTypes]="supportedDiagramTypes"
      [colors]="colors"
      (dataSelected)="onDataSelected($event)"
      (diagramTypeChanged)="onDiagramTypeChanged($event)"
      (componentStateChanged)="onComponentStateChanged($event)"
    ></ocx-group-by-count-diagram>

    <div class="event-panel">
      <div class="event-panel__row">
        <span class="event-panel__key">dataSelected</span>
        @if (hasDataSelected()) {
          <span class="event-panel__value">
            <strong>{{ selected().label ?? 'element #' + selected().index }}</strong>
            <span class="event-panel__muted">
              (element.index {{ selected().index }}, element.datasetIndex {{ selected().datasetIndex }})
            </span>
          </span>
        } @else {
          <span class="event-panel__muted">click a slice of the diagram</span>
        }
      </div>
      <div class="event-panel__row">
        <span class="event-panel__key">diagramTypeChanged</span>
        <span class="event-panel__value">{{ diagramTypeChangedValue() ?? '—' }}</span>
      </div>
      <div class="event-panel__row">
        <span class="event-panel__key">componentStateChanged</span>
        <span class="event-panel__value">
          {{ componentStateChangedValue() ? (componentStateChangedValue() | json) : '—' }}
        </span>
      </div>
      <p class="event-panel__hint">
        <code>dataset.length</code> is chart-wide — it is the same number on every click, so it does not identify the
        clicked slice. <code>element.index</code> does: {{ hasDataSelected() ? selected().datasetLength : '—' }} here.
      </p>
    </div>
  `,
  styles: [
    `
      .event-panel {
        margin-top: 1rem;
        padding: 0.75rem 1rem;
        border: 1px solid var(--surface-border, #dfe1e6);
        border-radius: 6px;
        background: var(--surface-a, #fff);
        font-size: 0.8125rem;
        line-height: 1.5;
      }
      .event-panel__row {
        display: flex;
        gap: 0.5rem;
        align-items: baseline;
      }
      .event-panel__key {
        flex: 0 0 13rem;
        font-family: monospace;
        color: var(--text-color-secondary, #6b7785);
      }
      .event-panel__value {
        flex: 1 1 auto;
        overflow-wrap: anywhere;
      }
      .event-panel__muted {
        color: var(--text-color-secondary, #6b7785);
      }
      .event-panel__hint {
        margin: 0.75rem 0 0;
        padding-top: 0.75rem;
        border-top: 1px solid var(--surface-border, #dfe1e6);
        color: var(--text-color-secondary, #6b7785);
      }
    `,
  ],
})
class GroupByCountDiagramEventHostComponent {
  @Input() diagramType: DiagramType = DiagramType.PIE
  @Input() data: unknown[] = []
  @Input() sumKey = 'Total'
  @Input() column = { id: 'fruitType', columnType: ColumnType.STRING }
  @Input() customLegends = false
  @Input() fillMissingColors = true
  @Input() supportedDiagramTypes: DiagramType[] = []
  @Input() colors: Record<string, string> = {}

  readonly dataSelectedValue = signal<ChartDataSelectEvent | null>(null)
  readonly diagramTypeChangedValue = signal<DiagramType | null>(null)
  readonly componentStateChangedValue = signal<GroupByCountDiagramComponentState | null>(null)
  // A separate flag rather than testing the value for null, so "never clicked" stays distinguishable from a
  // click whose payload is present but empty.
  readonly hasDataSelected = signal(false)

  /** The group labels in the order the chart draws them, so `element.index` can be read against the pie. */
  readonly groupLabels = computed(() => {
    const rows = Array.isArray(this.data) ? this.data : []
    const field = this.column?.id
    const labels: string[] = []
    for (const row of rows) {
      const value = field ? (row as Record<string, unknown>)[field] : undefined
      if (!labels.includes(value as string)) labels.push(value as string)
    }
    return labels
  })

  /**
   * The last payload, flattened. Deliberately not `{{ value | json }}`: `element` is a live Chart.js
   * `ArcElement`, which reaches an `Animation` whose `_target` points back at the element, so `json` throws
   * "converting circular structure to JSON", aborts change detection and leaves the panel frozen on its
   * previous text — which reads as "the click never arrived".
   */
  readonly selected = computed(() => describeSelected(this.dataSelectedValue(), this.groupLabels()))

  onDataSelected(value: ChartDataSelectEvent) {
    this.hasDataSelected.set(true)
    this.dataSelectedValue.set(value)
  }

  onDiagramTypeChanged(value: DiagramType) {
    this.diagramTypeChangedValue.set(value)
  }

  onComponentStateChanged(value: GroupByCountDiagramComponentState) {
    this.componentStateChangedValue.set(value)
  }
}

export default {
  title: 'Components/GroupByCountDiagramComponent',
  component: GroupByCountDiagramComponent,
  argTypes: {
    diagramType: {
      options: [DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR, DiagramType.PIE],
      control: { type: 'select' },
    },
    colorPalette: {
      options: ['categorical', 'sequential'],
      control: { type: 'select' },
    },
  },
  decorators: [
    applicationConfig({
      providers: [
        importProvidersFrom(BrowserModule),
        importProvidersFrom(BrowserAnimationsModule),
        importProvidersFrom(StorybookThemeModule),
      ],
    }),
    moduleMetadata({
      declarations: [
        GroupByCountDiagramComponent,
        DiagramComponent,
        DynamicPipe,
        GroupByCountDiagramEventHostComponent,
      ],
      imports: [
        MenuModule,
        BreadcrumbModule,
        ButtonModule,
        SkeletonModule,
        StorybookTranslateModule,
        ChartModule,
        SelectButtonModule,
        TooltipModule,
        FormsModule,
      ],
    }),
  ],
} as Meta<GroupByCountDiagramComponent>

const Template: StoryFn<GroupByCountDiagramComponent> = (args) => ({
  props: args,
})

const mockData = [
  {
    id: 1,
    fruitType: 'Apple',
    name: 'Apple1',
  },
  {
    id: 2,
    fruitType: 'Apple',
    name: 'Apple2',
  },
  {
    id: 3,
    fruitType: 'Apple',
    name: 'Apple3',
  },
  {
    id: 4,
    fruitType: 'Banana',
    name: 'Banana1',
  },
  {
    id: 5,
    fruitType: 'Banana',
    name: 'Banana2',
  },
]

/**
 * Eight distinct groups with distinct counts. `WithDataSelection` uses this rather than `mockData` on
 * purpose: with two slices `element.index` is only ever 0 or 1, so any value looks plausible and a payload
 * that is not really tracking the click cannot be told apart from one that is. Eight slices make it visible.
 */
const mockDataEightGroups = [
  { id: 1, fruitType: 'Apple', name: 'a1' },
  { id: 2, fruitType: 'Apple', name: 'a2' },
  { id: 3, fruitType: 'Apple', name: 'a3' },
  { id: 4, fruitType: 'Banana', name: 'b1' },
  { id: 5, fruitType: 'Banana', name: 'b2' },
  { id: 6, fruitType: 'Cherry', name: 'c1' },
  { id: 7, fruitType: 'Damson', name: 'd1' },
  { id: 8, fruitType: 'Elderberry', name: 'e1' },
  { id: 9, fruitType: 'Fig', name: 'f1' },
  { id: 10, fruitType: 'Gooseberry', name: 'g1' },
  { id: 11, fruitType: 'Hazelnut-orange', name: 'h1' },
  { id: 12, fruitType: 'Ice-plant-blueberry', name: 'i1' },
]

const mockDataWithTranslationKeys = [
  {
    id: 1,
    fruitType: 'chart.fruit1',
    name: 'Apple1',
  },
  {
    id: 2,
    fruitType: 'chart.fruit1',
    name: 'Apple2',
  },
  {
    id: 3,
    fruitType: 'chart.fruit1',
    name: 'Apple3',
  },
  {
    id: 4,
    fruitType: 'chart.fruit2',
    name: 'Banana1',
  },
  {
    id: 5,
    fruitType: 'chart.fruit2',
    name: 'Banana2',
  },
]
export const PieChart = {
  render: Template,

  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    sumKey: 'Total',
  },
}

export const HorizontalBarChart = {
  render: Template,

  args: {
    diagramType: DiagramType.HORIZONTAL_BAR,
    data: mockData,
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    sumKey: 'Total',
  },
}

export const VerticalBarChart = {
  render: Template,

  args: {
    diagramType: DiagramType.VERTICAL_BAR,
    data: mockData,
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    sumKey: 'Total',
  },
}

export const WithDiagramTypeSelection = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    sumKey: 'Total',
  },
}

export const WithCustomColors = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    sumKey: 'Total',
    colors: {
      ['Apple']: 'green',
      ['Banana']: 'yellow',
    },
  },
}

export const WithForcedCustomColors = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    sumKey: 'Total',
    colors: {
      ['Apple']: 'green',
    },
    fillMissingColors: true,
  },
}

export const withAllLabels = {
  render: Template,
  args: {
    diagramType: DiagramType.VERTICAL_BAR,
    data: mockData,
    sumKey: 'With all Labels',
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    fillMissingColors: false,
    showAllLabels: false,
    columnType: ColumnType.TRANSLATION_KEY,
    allLabels: ['Apple', 'Banana', 'Orange'],
  },
}

export const withAllLabelAndTranslationKeys = {
  render: Template,
  args: {
    diagramType: DiagramType.VERTICAL_BAR,
    data: mockDataWithTranslationKeys,
    sumKey: 'With all labels and translation keys',
    column: {
      id: 'fruitType',
      columnType: ColumnType.TRANSLATION_KEY,
    },
    fillMissingColors: false,
    showAllLabels: true,
    allLabelKeys: ['chart.fruit1', 'chart.fruit2', 'chart.fruit3'],
  },
}

// The host's inputs all have defaults and `props: args` already lands every arg on it as a property, so no
// binding is needed for an arg a story sets. But an Angular binding whose value is `undefined` is not a
// no-op: it assigns `undefined` over the `@Input` default. `supportedDiagramTypes` is the sharp case —
// `DiagramComponent.shownDiagramTypes` calls `.includes` on it and throws, taking the whole diagram down —
// so it is bound only where the story provides it, and the template below is rendered per story.
const TemplateWithEvents: StoryFn<GroupByCountDiagramComponent> = (args) => ({
  props: args,
  template: `<ocx-group-by-count-diagram-event-host
      [diagramType]="diagramType"
      [data]="data"
      [sumKey]="sumKey"
      [column]="column"
      [customLegends]="customLegends"
      [fillMissingColors]="fillMissingColors"
      ${args.supportedDiagramTypes ? '[supportedDiagramTypes]="supportedDiagramTypes"' : ''}
      ${args.colors ? '[colors]="colors"' : ''}
    ></ocx-group-by-count-diagram-event-host>`,
})

export const WithDataSelection = {
  render: TemplateWithEvents,
  args: {
    diagramType: DiagramType.PIE,
    data: mockDataEightGroups,
    sumKey: 'Total',
    column: {
      id: 'fruitType',
      columnType: ColumnType.STRING,
    },
  },
}

export const WithCustomLegends = {
  render: TemplateWithEvents,
  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    sumKey: 'Total',
    customLegends: true,
    column: {
      id: 'fruitType',
      columnType: ColumnType.STRING,
    },
  },
}

export const WithCustomLegendsAndDiagramTypeSelection = {
  render: TemplateWithEvents,
  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    sumKey: 'Total',
    customLegends: true,
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
    column: {
      id: 'fruitType',
      columnType: ColumnType.STRING,
    },
  },
}

const TemplateWithContainer: StoryFn<GroupByCountDiagramComponent> = (args) => ({
  template: `
    <div class="flex justify-center">
    <div style="height: 450px; width:350px;"> <!--Container should have fixed height-->
      <ocx-group-by-count-diagram
        [diagramType]="diagramType"
        [data]="data"
        [sumKey]="sumKey"
        [column]="column"
        [fillMissingColors]="fillMissingColors"
        [showAllLabels]="showAllLabels"
        [allLabelKeys]="allLabelKeys"
        [fullHeight]="true"     
      ></ocx-group-by-count-diagram>
      </div>
    </div>
  `,
  props: args,
})

export const WithChartFillingContainerHeight = {
  render: TemplateWithContainer,
  args: {
    diagramType: DiagramType.PIE,
    data: generateGroupByCountMockData(25, 1),
    sumKey: 'Responsive Height Enabled',
    column: {
      id: 'fruitType',
      columnType: ColumnType.TRANSLATION_KEY,
    },
    fillMissingColors: false,
    showAllLabels: true,
    allLabelKeys: FRUIT_TYPE,
  },
}

export const SequentialPalette = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    column: {
      id: 'fruitType',
      type: ColumnType.STRING,
    },
    sumKey: 'Total',
    colorPalette: 'sequential',
  },
}
