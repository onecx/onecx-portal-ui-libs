import { argsToTemplate, Meta, StoryFn } from '@storybook/angular'
import { InteractiveDataViewComponent } from './interactive-data-view.component'
import {
  InteractiveDataViewComponentSBConfig,
  defaultInteractiveDataViewActionsArgs,
  defaultInteractiveDataViewArgs,
} from './storybook-config'
import { ColumnType } from '../../model/column-type.model'

const InteractiveDataViewComponentDefaultSBConfig: Meta<InteractiveDataViewComponent> = {
  ...InteractiveDataViewComponentSBConfig,
  title: 'Components/InteractiveDataViewComponent',
}

const defaultComponentArgs = {
  ...defaultInteractiveDataViewArgs,
}

const defaultComponentActionsArgs = {
  ...defaultInteractiveDataViewActionsArgs,
}

export const WithMockData = {
  args: {
    ...defaultComponentArgs,
    selectedRows: [],
  },
  render: (args: any) => ({
    props: {
      ...args,
      ...defaultComponentActionsArgs,
    },
    template: `<ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)" (componentStateChanged)="componentStateChanged.emit($event)" (selectionChanged)="selectionChanged.emit($event)"></ocx-interactive-data-view>`,
  }),
}

export const WithTooltipData = {
  render: WithMockData.render,
  args: {
    ...defaultComponentArgs,
    selectedRows: [],
    columns: defaultComponentArgs.columns.map((column) => ({
      ...column,
      tooltip: {
        product: 'Name of the product',
        amount: 'Number of items in stock',
        date: 'Date the product was added',
      }[column.id],
      tooltipKey: column.id === 'available' ? 'datatable.availableTooltip' : undefined,
    })),
  },
}

// Table layout exposes the hosted column selector. The displayed columns start in a scrambled
// order so that enabling order restoration is observable: after a transfer + Save the visible
// table columns return to the main (columns) order.
export const TableLayoutWithRestoredColumnOrder = {
  args: {
    ...defaultComponentArgs,
    selectedRows: [],
    layout: 'table',
    displayedColumnKeys: ['date', 'product', 'amount'],
    draggableColumnGroupSelectorDialog: true,
    resizableColumnGroupSelectorDialog: true,
    restoreColumnGroupSelectorOrder: true,
  },
  render: (args: any) => ({
    props: {
      ...args,
      ...defaultComponentActionsArgs,
    },
    template: `<ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)" (componentStateChanged)="componentStateChanged.emit($event)" (selectionChanged)="selectionChanged.emit($event)"></ocx-interactive-data-view>`,
  }),
}

function generateColumns(count: number) {
  const data = []
  for (let i = 0; i < count; i++) {
    const row = {
      id: `${i + 1}`,
      columnType: ColumnType.STRING,
      nameKey: `Product${i + 1}`,
      sortable: false,
      filterable: true,
      predefinedGroupKeys: ['test'],
    }
    data.push(row)
  }
  return data
}

const sharedUnsplashImage =
  'https://images.unsplash.com/photo-1682686581427-7c80ab60e3f3?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDF8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'

function generateRows(rowCount: number, columnCount: number) {
  const data = []
  for (let i = 0; i < rowCount; i++) {
    const row = {} as any
    row.product = `Product ${i + 1}`
    row.imagePath = sharedUnsplashImage
    row.amount = (i + 1) * 10
    for (let j = 0; j < columnCount; j++) {
      row[j + 1] = `Test value for ${j + 1}`
    }
    data.push(row)
  }
  return data
}

function generateColumnTemplates(columnCount: number) {
  let templates = ''
  for (let i = 0; i < columnCount; i++) {
    templates += `
    <ng-template pTemplate="${i + 1}IdListValue" let-rowObject="rowObject" let-column="column">
      <ng-container>${i + 1} {{ rowObject[${i + 1}] }} </ng-container>
    </ng-template>`
  }
  return templates
}

const columnCount = 30
const rowCount = 500

const HugeMockDataTemplate: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: {
    ...args,
    ...defaultComponentActionsArgs,
  },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (componentStateChanged)="componentStateChanged.emit($event)" (selectionChanged)="selectionChanged.emit($event)" (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
  ${generateColumnTemplates(Math.ceil(columnCount / 3))}
  </ocx-interactive-data-view>`,
})

export const WithHugeMockData = {
  render: HugeMockDataTemplate,
  args: {
    ...defaultComponentArgs,
    columns: generateColumns(columnCount),
    data: generateRows(rowCount, columnCount),
    emptyResultsMessage: 'No results',
    selectedRows: [],
    pageSize: 50,
  },
}

export const WithPageSizes = {
  argTypes: {
    componentStateChanged: { action: 'componentStateChanged' },
  },
  render: (args: any) => ({
    props: {
      ...args,
      ...defaultComponentActionsArgs,
    },
    template: `<ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)" (componentStateChanged)="componentStateChanged.emit($event)" (selectionChanged)="selectionChanged.emit($event)"></ocx-interactive-data-view>`,
  }),
  args: {
    ...defaultComponentArgs,
    pageSizes: [2, 15, 25],
  },
}

export const WithCustomStyleClasses = {
  render: (args: any) => ({
    props: {
      ...args,
      ...defaultComponentActionsArgs,
    },
    template: `<ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)" (componentStateChanged)="componentStateChanged.emit($event)" (selectionChanged)="selectionChanged.emit($event)"></ocx-interactive-data-view>`,
  }),
  args: {
    ...defaultComponentArgs,
    headerStyleClass: 'py-2',
    contentStyleClass: 'py-4',
  },
}

const topStartTopEndWithoutRefsRender: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: { ...args, ...defaultComponentActionsArgs },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
    <ng-template #topStart>
      <span class="text-muted">Custom topStart content</span>
    </ng-template>
    <ng-template #topEnd>
      <span class="text-muted">Custom topEnd content</span>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithTopStartAndTopEndWithoutRefTemplates = {
  render: topStartTopEndWithoutRefsRender,
  args: { ...defaultComponentArgs, disableFilterView: false },
}

const topStartTopEndDefaultRender: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: { ...args, ...defaultComponentActionsArgs },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
    <ng-template
      #topStart
      let-dataLayoutSelection="dataLayoutSelectionTemplate"
      let-filterView="filterViewTemplate"
    >
      <ng-container [ngTemplateOutlet]="dataLayoutSelection"></ng-container>
      <ng-container [ngTemplateOutlet]="filterView"></ng-container>
    </ng-template>
    <ng-template
      #topEnd
      let-listGridSorting="listGridSortingTemplate"
      let-columnGroupSelection="columnGroupSelectionTemplate"
      let-customGroupColumnSelector="customGroupColumnSelectorTemplate"
    >
      <ng-container [ngTemplateOutlet]="listGridSorting"></ng-container>
      <ng-container [ngTemplateOutlet]="columnGroupSelection"></ng-container>
      <ng-container [ngTemplateOutlet]="customGroupColumnSelector"></ng-container>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithTopStartAndTopEndDefaultTemplates = {
  render: topStartTopEndDefaultRender,
  args: { ...defaultComponentArgs, disableFilterView: false },
}

const topStartTopEndCustomElementsRender: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: { ...args, ...defaultComponentActionsArgs, showAlert: (message: string) => window.alert(message) },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
    <ng-template
      #topStart
      let-dataLayoutSelection="dataLayoutSelectionTemplate"
      let-filterView="filterViewTemplate"
    >
      <div class="flex items-center gap-3 p-3 rounded-border" style="background-color: #fee2e2; color: #7f1d1d; border: 1px solid #fca5a5">
        <span class="font-bold">Start</span>
        <ng-container [ngTemplateOutlet]="dataLayoutSelection"></ng-container>
        <button pButton type="button" severity="secondary" label="Custom start action" (click)="showAlert('Custom start action clicked')"></button>
        <ng-container [ngTemplateOutlet]="filterView"></ng-container>
      </div>
    </ng-template>
    <ng-template
      #topEnd
      let-listGridSorting="listGridSortingTemplate"
      let-columnGroupSelection="columnGroupSelectionTemplate"
      let-customGroupColumnSelector="customGroupColumnSelectorTemplate"
    >
      <div class="flex items-center gap-3 p-3 rounded-border" style="background-color: #fef2f2; color: #7f1d1d; border: 1px solid #fecaca">
        <span class="font-bold">End</span>
        <ng-container [ngTemplateOutlet]="listGridSorting"></ng-container>
        <ng-container [ngTemplateOutlet]="columnGroupSelection"></ng-container>
        <ng-container [ngTemplateOutlet]="customGroupColumnSelector"></ng-container>
        <button pButton type="button" label="Custom end action" (click)="showAlert('Custom end action clicked')"></button>
      </div>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithTopStartAndTopEndCustomElementsAndAllRefTemplates = {
  render: topStartTopEndCustomElementsRender,
  args: { ...defaultComponentArgs, layout: 'table', disableFilterView: false },
}

const CustomTableCellsInteractiveDataView: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: {
    ...args,
    ...defaultComponentActionsArgs,
  },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
    <ng-template pTemplate="stringTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>STRING: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
    <ng-template pTemplate="dateTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>DATE: {{ rowObject[column.id] | date }} </ng-container>
    </ng-template>
    <ng-template pTemplate="numberTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>NUMBER: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithCustomTableCellTemplates = {
  render: CustomTableCellsInteractiveDataView,
  args: {
    ...defaultComponentArgs,
  },
}

const CustomTableFilterCellsInteractiveDataView: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: {
    ...args,
    ...defaultComponentActionsArgs,
  },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
    <ng-template pTemplate="stringTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>STRING: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
    <ng-template pTemplate="stringTableFilterCell" let-rowObject="rowObject" let-column="column">
      <ng-container>STRING FILTER: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
    <ng-template pTemplate="dateTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>DATE: {{ rowObject[column.id] | date }} </ng-container>
    </ng-template>
    <ng-template pTemplate="dateTableFilterCell" let-rowObject="rowObject" let-column="column">
      <ng-container>DATE FILTER: {{ rowObject[column.id] | date }} </ng-container>
    </ng-template>
    <ng-template pTemplate="numberTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>NUMBER: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithCustomTableFilterCellTemplates = {
  render: CustomTableFilterCellsInteractiveDataView,
  args: {
    ...defaultComponentArgs,
  },
}

const CustomTableColumnCellsInteractiveDataView: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: {
    ...args,
    ...defaultComponentActionsArgs,
  },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
    <ng-template pTemplate="stringTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>STRING: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
    <ng-template pTemplate="stringTableFilterCell" let-rowObject="rowObject" let-column="column">
      <ng-container>STRING FILTER: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
    <ng-template pTemplate="productIdTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container> PRODUCT (ID): {{ rowObject[column.id] }} </ng-container>
    </ng-template>
    <ng-template pTemplate="productIdTableFilterCell" let-rowObject="rowObject" let-column="column">
      <ng-container> PRODUCT FILTER (ID): {{ rowObject[column.id] }} </ng-container>
    </ng-template>
    <ng-template pTemplate="dateTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>DATE: {{ rowObject[column.id] | date }} </ng-container>
    </ng-template>
    <ng-template pTemplate="dateTableFilterCell" let-rowObject="rowObject" let-column="column">
      <ng-container>DATE FILTER: {{ rowObject[column.id] | date }} </ng-container>
    </ng-template>
    <ng-template pTemplate="dateIdTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container> DATE (ID): {{ rowObject[column.id] | date }} </ng-container>
    </ng-template>
    <ng-template pTemplate="dateIdTableFilterCell" let-rowObject="rowObject" let-column="column">
      <ng-container> DATE FILTER (ID): {{ rowObject[column.id] | date }} </ng-container>
    </ng-template>
    <ng-template pTemplate="numberTableCell" let-rowObject="rowObject" let-column="column">
      <ng-container>NUMBER: {{ rowObject[column.id] }} </ng-container>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithCustomTableColumnTemplates = {
  render: CustomTableColumnCellsInteractiveDataView,
  args: {
    ...defaultComponentArgs,
  },
}

const ExampleTemplate: StoryFn<InteractiveDataViewComponent & { content: any }> = (args) => ({
  props: {
    ...args,
    ...defaultComponentActionsArgs,
  },
  template: `
  <ocx-interactive-data-view ${argsToTemplate(args)} (deleteItem)="deleteItem.emit($event)" (editItem)="editItem.emit($event)" (viewItem)="viewItem.emit($event)">
    ${args.content}
  </ocx-interactive-data-view>`,
})

export const ExampleWithTemplateControl = {
  render: ExampleTemplate,
  args: {
    ...defaultComponentArgs,
    content: `<ng-template pTemplate="stringTableCell" let-rowObject="rowObject" let-column="column">
  <ng-container>MY STRING TEMPLATE PROVIDED VIA CONTENT CONTROL: {{ rowObject[column.id] }} </ng-container>
</ng-template>`,
  },
}

const CustomHeaderLabelOnly: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: args,
  template: `
  <ocx-interactive-data-view [emptyResultsMessage]="emptyResultsMessage" [columns]="columns" [data]="data" [defaultGroupKey]="defaultGroupKey">
    <ng-template pTemplate="columnHeader" let-column="column">
      <span style="font-weight: bold; color: darkgreen">★ {{ column?.nameKey }}</span>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithCustomHeaderTemplate = {
  name: 'Custom Header – Label Only',
  render: CustomHeaderLabelOnly,
  args: defaultComponentArgs,
}

const CustomHeaderFullControl: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: args,
  template: `
  <ocx-interactive-data-view [emptyResultsMessage]="emptyResultsMessage" [columns]="columns" [data]="data" [defaultGroupKey]="defaultGroupKey">
    <ng-template pTemplate="columnHeader"
      let-column="column"
      let-labelTemplate="labelTemplate"
      let-sortTemplate="sortTemplate"
      let-filterTemplate="filterTemplate">
      <div style="display: flex; align-items: center; gap: 4px;">
        <ng-container [ngTemplateOutlet]="filterTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
        <ng-container [ngTemplateOutlet]="labelTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
        <ng-container [ngTemplateOutlet]="sortTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
      </div>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithCustomHeaderFullControl = {
  name: 'Custom Header with Layout Control',
  render: CustomHeaderFullControl,
  args: defaultComponentArgs,
}

const CustomHeaderPerColumnLayouts: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: args,
  template: `
  <ocx-interactive-data-view [emptyResultsMessage]="emptyResultsMessage" [columns]="columns" [data]="data" [defaultGroupKey]="defaultGroupKey">

    <ng-template pTemplate="productIdTableHeader" let-column="column" let-filterTemplate="filterTemplate">
      <div style="display:flex; align-items:center; gap:6px;">
        <ng-container [ngTemplateOutlet]="filterTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
        <span style="font-weight:600;">{{ column?.nameKey }}</span>
      </div>
    </ng-template>

    <ng-template pTemplate="amountIdTableHeader" let-column="column" let-sortTemplate="sortTemplate" let-filterTemplate="filterTemplate" let-labelTemplate="labelTemplate">
      <div style="display: flex-direction:column; flex; align-items: center; gap: 4px; color: crimson; font-weight: bold">
        <ng-container [ngTemplateOutlet]="sortTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
        💰 Amount
      </div>
    </ng-template>

    <ng-template pTemplate="availableIdTableHeader" let-column="column" let-filterTemplate="filterTemplate">
      <div style="display:flex; flex-direction:column; align-items:flex-start; gap:3px;">
        <span style="font-size:0.65rem; text-transform:uppercase; letter-spacing:1px; color:#888;">{{ column?.nameKey }}</span>
        <ng-container [ngTemplateOutlet]="filterTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
      </div>
    </ng-template>

    <ng-template pTemplate="dateIdTableHeader" let-column="column" let-filterTemplate="filterTemplate">
      <div style="display:flex; align-items:center; justify-content:flex-end; gap:4px; width:100%;">
        <ng-container [ngTemplateOutlet]="filterTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
        <span style="font-style:italic; color:#555;">{{ column?.nameKey }}</span>
      </div>
    </ng-template>

  </ocx-interactive-data-view>`,
})

export const WithCustomHeaderPerColumnLayouts = {
  name: 'Custom Header Distinct Layouts Per Column',
  render: CustomHeaderPerColumnLayouts,
  args: defaultComponentArgs,
}

const CustomHeaderStyledTheme: StoryFn<InteractiveDataViewComponent> = (args) => ({
  props: args,
  template: `
  <ocx-interactive-data-view [emptyResultsMessage]="emptyResultsMessage" [columns]="columns" [data]="data" [defaultGroupKey]="defaultGroupKey">
    <ng-template pTemplate="columnHeader"
      let-column="column"
      let-labelTemplate="labelTemplate"
      let-sortTemplate="sortTemplate"
      let-filterTemplate="filterTemplate">
      <div style="
        display:flex; flex-direction:column; gap:4px;
        padding: 4px 2px 6px 8px;
        border-left: 3px solid #4a90d9;
        min-width: 60px;
      ">
        <div style="display:flex; align-items:center; gap:4px;">
          <span style="
            font-size:0.73rem; font-weight:700;
            text-transform:uppercase; letter-spacing:0.8px; color:#1a5f9e;
          ">
            <ng-container [ngTemplateOutlet]="labelTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
          </span>
          <ng-container [ngTemplateOutlet]="sortTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
        </div>
        <ng-container [ngTemplateOutlet]="filterTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
      </div>
    </ng-template>
  </ocx-interactive-data-view>`,
})

export const WithCustomHeaderStyledTheme = {
  name: 'Custom Header Styled Theme',
  render: CustomHeaderStyledTheme,
  args: defaultComponentArgs,
}

export default InteractiveDataViewComponentDefaultSBConfig
