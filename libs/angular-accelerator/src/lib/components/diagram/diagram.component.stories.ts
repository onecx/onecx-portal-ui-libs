import { importProvidersFrom } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { FormsModule } from '@angular/forms'
import { Meta, StoryFn, applicationConfig, moduleMetadata } from '@storybook/angular'
import { BreadcrumbModule } from '@openng/optimus-ui/breadcrumb'
import { ButtonModule } from '@openng/optimus-ui/button'
import { MenuModule } from '@openng/optimus-ui/menu'
import { SkeletonModule } from '@openng/optimus-ui/skeleton'
import { ChartModule } from '@openng/optimus-ui/chart'
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton'
import { StorybookTranslateModule } from '../../storybook-translate.module'
import { DynamicPipe } from '../../pipes/dynamic.pipe'
import { DiagramComponent } from './diagram.component'
import { DiagramType } from '../../model/diagram-type'
import { DiagramData } from '../../model/diagram-data'
import { StorybookThemeModule } from '../../storybook-theme.module'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { action } from 'storybook/actions'

function generateMockData(count = 10): DiagramData[] {
  const fruits = Array.from({ length: count }, (_, i) => `Fruit ${i + 1}`)
  return fruits.slice(0, count).map((fruit, index) => ({
    label: fruit,
    value: Math.floor(index * 20) + 1,
  }))
}

export const mockData2: DiagramData[] = generateMockData(25)

export default {
  title: 'Components/DiagramComponent',
  component: DiagramComponent,
  argTypes: {
    diagramType: {
      options: [DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR, DiagramType.PIE],
      control: { type: 'select' },
    },
    colorPalette: {
      options: ['categorical', 'sequential'],
      control: { type: 'select' },
    },
    titleHeadingLevel: {
      options: [1, 2, 3, 4, 5, 6],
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
      declarations: [DiagramComponent, DynamicPipe],
      imports: [
        MenuModule,
        BreadcrumbModule,
        ButtonModule,
        SkeletonModule,
        StorybookTranslateModule,
        ChartModule,
        SelectButtonModule,
        FormsModule,
        TooltipModule,
        OcxTooltipDirective,
      ],
    }),
  ],
} as Meta<DiagramComponent>

const Template: StoryFn<DiagramComponent> = (args) => ({
  props: args,
})

const mockData: DiagramData[] = [
  {
    label: 'Apples',
    value: 10,
  },
  {
    label: 'Bananas',
    value: 7,
  },
  {
    label: 'Oranges',
    value: 3,
  },
]

export const PieChart = {
  render: Template,

  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    chartTitleKey: 'OCX_DIAGRAM.ACCESSIBILITY_TITLE',
    chartDescriptionKey: 'OCX_DIAGRAM.ACCESSIBILITY_DESCRIPTION',
  },
}

export const HorizontalBarChart = {
  render: Template,

  args: {
    diagramType: DiagramType.HORIZONTAL_BAR,
    data: mockData,
  },
}

export const VerticalBarChart = {
  render: Template,

  args: {
    diagramType: DiagramType.VERTICAL_BAR,
    data: mockData,
  },
}

export const WithDiagramTypeSelection = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: mockData,
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
  },
}

const mockDataWithColors: DiagramData[] = [
  {
    label: 'Apples',
    value: 10,
    backgroundColor: 'yellow',
  },
  {
    label: 'Bananas',
    value: 7,
    backgroundColor: 'orange',
  },
  {
    label: 'Oranges',
    value: 3,
    backgroundColor: 'red',
  },
]

export const WithCustomColors = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: mockDataWithColors,
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
  },
}

export const WithForcedCustomColors = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: [
      ...mockData,
      {
        label: 'Peaches',
        value: 2,
        backgroundColor: 'Yellow',
      },
    ],
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
    fillMissingColors: true,
  },
}
export const WithAccessibilityImprovements = {
  render: (args: any) => ({
    props: { ...args, onDataSelected: action('dataSelected') },
    template: `
      <ocx-diagram
        [diagramType]="diagramType"
        [data]="data"
        [customLegends]="customLegends"
        [supportedDiagramTypes]="supportedDiagramTypes"
        [chartTitleKey]="chartTitleKey"
        [chartDescriptionKey]="chartDescriptionKey"
        [titleHeadingLevel]="titleHeadingLevel"
        [sumKey]="sumKey"
        (dataSelected)="onDataSelected($event)"
      ></ocx-diagram>
    `,
  }),
  args: {
    diagramType: DiagramType.PIE,
    customLegends: true,
    data: Array.from({ length: 12 }, (_, i) => ({ label: `Fruit ${i + 1}`, value: i * 20 + 1 })),
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
    chartTitleKey: 'OCX_DIAGRAM.ACCESSIBILITY_TITLE',
    chartDescriptionKey: 'OCX_DIAGRAM.ACCESSIBILITY_DESCRIPTION',
    titleHeadingLevel: 3,
    sumKey: 'OCX_DIAGRAM.SUM',
  },
}

const TemplateWithContainer: StoryFn<DiagramComponent> = (args) => ({
  template: `
    <div class="flex justify-center">
    <div style="height: 360px; width:350px"> <!--Container should have fixed height-->
      <ocx-diagram
        [diagramType]="diagramType"
        [data]="data"
        [sumKey]="sumKey"
        [supportedDiagramTypes]="supportedDiagramTypes"
        [fillMissingColors]="fillMissingColors"
        [fullHeight]="true"
        [chartTitleKey]="chartTitleKey"
        [titleHeadingLevel]="titleHeadingLevel"
      ></ocx-diagram>
      </div>
    </div>
  `,
  props: args,
})

export const WithChartFillingContainerHeight = {
  render: TemplateWithContainer,
  args: {
    diagramType: DiagramType.PIE,
    sumKey: 'Responsive Height Enabled',
    data: [
      ...mockData2,
      {
        label: 'Peaches',
        value: 2,
        backgroundColor: 'Yellow',
      },
    ],
    supportedDiagramTypes: [DiagramType.PIE, DiagramType.HORIZONTAL_BAR, DiagramType.VERTICAL_BAR],
    fillMissingColors: true,
  },
}

export const SequentialPalette = {
  render: Template,
  args: {
    diagramType: DiagramType.PIE,
    data: generateMockData(8),
    colorPalette: 'sequential',
  },
}
