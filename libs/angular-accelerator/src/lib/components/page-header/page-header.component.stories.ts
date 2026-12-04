import { importProvidersFrom } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { RouterModule } from '@angular/router'
import { action } from 'storybook/actions'
import { Meta, StoryFn, applicationConfig, moduleMetadata } from '@storybook/angular'
import { OpenngIcons } from '@openng/optimus-ui/api'
import { BreadcrumbModule } from '@openng/optimus-ui/breadcrumb'
import { ButtonModule } from '@openng/optimus-ui/button'
import { MenuModule } from '@openng/optimus-ui/menu'
import { SkeletonModule } from '@openng/optimus-ui/skeleton'
import { DynamicPipe } from '../../pipes/dynamic.pipe'
import { StorybookTranslateModule } from '../../storybook-translate.module'
import { StorybookBreadcrumbModule } from './../../storybook-breadcrumb.module'
import { Action, ObjectDetailItem, PageHeaderComponent } from './page-header.component'
import { StorybookThemeModule } from '../../storybook-theme.module'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { UserService } from '@onecx/angular-integration-interface'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'

export default {
  title: 'Components/PageHeaderComponent',
  component: PageHeaderComponent,
  parameters: {
    // Marks the story for the a11y gate. Not evaluated in CI yet, see dev-docs/testing/a11y-testing.adoc
    a11y: { test: 'error' },
  },
  decorators: [
    applicationConfig({
      providers: [
        importProvidersFrom(BrowserModule),
        importProvidersFrom(RouterModule.forRoot([], { useHash: true })),
        importProvidersFrom(StorybookThemeModule),
        provideUserServiceMock(),
        {
          provide: HAS_PERMISSION_CHECKER,
          useExisting: UserService,
        },
      ],
    }),
    moduleMetadata({
      declarations: [PageHeaderComponent, DynamicPipe],
      imports: [
        MenuModule,
        BreadcrumbModule,
        ButtonModule,
        SkeletonModule,
        StorybookTranslateModule,
        StorybookBreadcrumbModule.init([
          { labelKey: 'Level 1', routerLink: ['/something'] },
          { labelKey: 'Level 2', url: '/' },
        ]),
        TooltipModule,
        OcxTooltipDirective,
        RouterModule,
      ],
    }),
  ],
} as Meta<PageHeaderComponent>

const Template: StoryFn<PageHeaderComponent> = (args) => ({
  props: args,
})

const demoActions: Action[] = [
  {
    label: 'Save',
    actionCallback: () => {
      console.log(`you clicked 'Save'`)
      action('actionButtonClick')({ button: 'Save' })
    },
    title: 'Tooltip for Save',
  },
  {
    label: 'Reload',
    actionCallback: () => {
      console.log(`you clicked 'Reload'`)
      action('actionButtonClick')({ button: 'Reload' })
    },
    title: 'Tooltip for Reload',
    show: 'always',
    icon: OpenngIcons.REFRESH,
  },
  {
    label: 'Delete',
    actionCallback: () => {
      console.log(`you clicked 'Delete'`)
      action('actionButtonClick')({ button: 'Delete' })
    },
    title: 'Tooltip for Delete',
    show: 'always',
    icon: OpenngIcons.TRASH,
  },
  {
    label: 'Some action that has a long text',
    actionCallback: () => {
      console.log(`you clicked 'Some action'`)
    },
    show: 'asOverflow',
    icon: OpenngIcons.ADDRESS_BOOK,
    title: 'Tooltip for some action',
  },
  {
    label: 'Disabled OverFlow Action',
    actionCallback: () => {
      console.log(`you clicked 'Disabled'`)
    },
    title: 'Tooltip for Disabled',
    disabled: true,
    icon: OpenngIcons.BRIEFCASE,
    show: 'asOverflow',
    disabledTooltip: 'Tooltip for Disabled Button',
  },
  {
    label: 'Other action',
    actionCallback: () => {
      console.log(`you clicked 'Other Action'`)
    },
    show: 'asOverflow',
    icon: OpenngIcons.ELLIPSIS_V,
    title: 'Tooltip for Other action',
  },
  {
    label: 'Loading',
    actionCallback: () => {
      console.log(`you clicked 'Loading'`)
    },
    title: 'This action is currently loading',
    loading: true,
    icon: OpenngIcons.SPINNER,
    show: 'always',
  },
  {
    icon: OpenngIcons.BOOK,
    actionCallback: () => {
      console.log(`you clicked 'BOOK'`)
    },
    show: 'always',
    ariaLabel: 'Aria label for BOOK action',
  },
]

const demoFields: ObjectDetailItem[] = [
  {
    label: 'Venue',
    value: 'AIE Munich ',
    labelTooltipKey: 'Label Tooltip',
    actionItemIcon: OpenngIcons.COPY,
    actionItemTooltipKey: 'Copy to clipboard',
    actionItemAriaLabelKey: 'Copy venue to clipboard',
    actionItemCallback: () => {
      console.log('Copy to clipboard')
    },
  },
  {
    label: 'Status',
    value: 'Confirmed',
    icon: OpenngIcons.CHECK_CIRCLE,
  },
  {
    label: 'Start Date',
    value: '14.3.2022',
    icon: OpenngIcons.CALENDAR,
    actionItemIcon: OpenngIcons.COPY,
    actionItemCallback: () => {
      console.log('Copy to clipboard')
    },
    actionItemAriaLabelKey: 'Copy start date to clipboard',
  },
  {
    label: 'End Date',
    value: '19.06.2024',
    icon: OpenngIcons.CALENDAR,
  },
]

export const Primary = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    loading: false,
    objectDetails: demoFields,
    showBreadcrumbs: false,
  },
}

export const TitleBarOnly = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    showBreadcrumbs: false,
  },
}

export const WithCustomButtons = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    actions: demoActions,
    objectDetails: demoFields,
    disableDefaultActions: true,
    showBreadcrumbs: false,
  },
}

export const WithRouterLinkActions = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    disableDefaultActions: true,
    showBreadcrumbs: false,
    actions: [
      {
        label: 'Inline Router Link',
        routerLink: '/page-header-inline-link',
        show: 'always',
      },
      {
        label: 'Overflow Router Link',
        routerLink: '/page-header-overflow-link',
        show: 'asOverflow',
      },
    ],
  },
}

export const WithBreadcrumbs = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    actions: demoActions,
    objectDetails: demoFields,
    disableDefaultActions: true,
    showBreadcrumbs: true,
    manualBreadcrumbs: true,
  },
}

export const WithImageUrl = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    actions: demoActions,
    objectDetails: demoFields,
    disableDefaultActions: true,
    showBreadcrumbs: true,
    manualBreadcrumbs: true,
  },
}

export const WithImageWithoutBG = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'Figure/image is shown without colored background',
    actions: demoActions,
    objectDetails: demoFields,
    disableDefaultActions: true,
    showBreadcrumbs: true,
    figureBackground: false,
    manualBreadcrumbs: true,
  },
}

export const WithoutFigure = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'No figure/image is shown to the left',
    actions: demoActions,
    objectDetails: demoFields,
    disableDefaultActions: true,
    showBreadcrumbs: true,
    showFigure: false,
    manualBreadcrumbs: true,
  },
}

export const WithLoadingState = {
  render: Template,

  args: {
    loading: true,
    header: 'My title',
    subheader: 'My subtitle',
    actions: demoActions,
    objectDetails: demoFields,
    showBreadcrumbs: false,
  },
}

const TemplateWithProjection: StoryFn<PageHeaderComponent> = (args) => ({
  props: args,
  template: `
  <ocx-page-header [header]="header" [subheader]="subheader" [actions]="actions">
    <div>
      <span>My dynamic content</span>
      <ul>
        <li>Can be anything you want</li>
        <li>Will be rendered under title bar</li>
      </ul>
    </div>
  </ocx-page-header>`,
})

const TemplateWithFigureProjection: StoryFn<PageHeaderComponent> = (args) => ({
  props: args,
  template: `
  <ocx-page-header [header]="header" [subheader]="subheader" [actions]="actions" [figureBackground]="false">
    <div figureImage [ngStyle]="{backgroundColor:'var(--p-orange-500)'}" class="text-white w-full h-full">
      <div><i class="pi pi-user"></i></div>
    </div>
    <div>
      The figure is an html with the following content:
      <textarea readonly class="block w-full"><div [ngStyle]="{backgroundColor:'var(--p-orange-500)'}" class="text-white"><i class="pi pi-user"></i></div></textarea>
    </div>
  </ocx-page-header>`,
})

export const WithCustomFigureContent = {
  render: TemplateWithFigureProjection,

  args: {
    header: 'My header title',
    subheader: 'Figure to the left is completely controlled by the host',
    actions: demoActions,
    figureBackground: false,
    objectDetails: demoFields,
  },
}

export const WithCustomContent = {
  render: TemplateWithProjection,

  args: {
    header: 'My header title',
    subheader: 'My subtitle',
    actions: demoActions,
    objectDetails: demoFields,
  },
}

const objectDetailsWithoutIcons: ObjectDetailItem[] = [
  {
    label: 'Venue',
    value: 'AIE Munich ',
  },
  {
    label: 'Status',
    value: 'Confirmed',
  },
  {
    label: 'Start Date',
    value: '14.3.2022',
  },
]

export const WithObjectDetails = {
  render: Template,

  args: {
    header: 'Test Page',
    subheader: 'Page header with text based objectDetails and no icons',
    loading: false,
    objectDetails: objectDetailsWithoutIcons,
    showBreadcrumbs: false,
  },
}

const objectDetailsWithIcons: ObjectDetailItem[] = [
  {
    label: 'Venue',
    value: 'AIE Munich ',
  },
  {
    label: 'Event Completed',
    icon: OpenngIcons.CHECK_CIRCLE,
  },
  {
    label: 'Start Date',
    value: '14.3.2022',
    icon: OpenngIcons.CLOCK,
  },
  {
    label: 'I have no value',
  },
  {
    label: 'Status with style',
    value: 'Completed',
    icon: OpenngIcons.CHECK_SQUARE,
    valueCssClass: 'bg-green-400 text-white rounded-sm p-1',
  },
]

export const WithObjectDetailsAndIcons = {
  render: Template,

  args: {
    header: 'Test Page',
    subheader: 'Page header with text and icon based objectDetails',
    loading: false,
    objectDetails: objectDetailsWithIcons,
    showBreadcrumbs: false,
  },
}

export const WithObjectDetailsAndStyledIcons = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    loading: false,
    objectDetails: [
      ...demoFields,
      {
        label: 'Styled Icon',
        value: 'Confirmed',
        icon: OpenngIcons.CHECK_CIRCLE,
        iconStyleClass: 'text-red-400 fadein animation-duration-1000 animation-iteration-infinite',
      },
    ],
    showBreadcrumbs: false,
  },
}

// A11y: demonstrate that a visible label wins over title/ariaLabel (WCAG 2.5.3).
// label, title and ariaLabel are intentionally all different so the accessible
// name can be confirmed to be the visible label, not the tooltip/aria string.
const actionsWithDifferingLabelAndTitle: Action[] = [
  {
    id: 'save',
    label: 'Save',
    title: 'Tooltip for Save',
    ariaLabel: 'Aria label for Save',
    actionCallback: () => {
      console.log("you clicked 'Save'")
      action('actionButtonClick')({ button: 'Save' })
    },
    show: 'always',
  },
  {
    id: 'lock',
    icon: OpenngIcons.LOCK,
    title: 'Title only',
    ariaLabel: 'Aria label for lock',
    actionCallback: () => {
      console.log("you clicked 'lock'")
      action('actionButtonClick')({ button: 'lock' })
    },
    show: 'always',
  },
]

export const ActionsWithDifferingLabelAndTitle = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'Visible labels win over title/ariaLabel; icon-only actions fall back to ariaLabel then title',
    loading: false,
    actions: actionsWithDifferingLabelAndTitle,
    showBreadcrumbs: false,
  },
}

// A11y: an icon-only object detail (no value) with a valueTooltipKey.
// The component renders the translated tooltip as a sr-only text alternative.
// Uses a real key so the name also resolves to German in a German-locale run.
const objectDetailsIconOnlyWithTooltip: ObjectDetailItem[] = [
  {
    label: 'Event Completed',
    icon: OpenngIcons.CHECK_CIRCLE,
    valueTooltipKey: 'pageheader.valueTooltip',
  },
  {
    label: 'Needs Review',
    icon: OpenngIcons.INFO_CIRCLE,
    valueTooltipKey: { key: 'pageheader.statusValueTooltip', parameters: { value: 'needs review' } },
  },
]

export const ObjectDetailsIconOnlyWithTooltip = {
  render: Template,

  args: {
    header: 'Test Page',
    subheader: 'Icon-only object details expose their tooltip as a screen-reader-only text alternative',
    loading: false,
    objectDetails: objectDetailsIconOnlyWithTooltip,
    showBreadcrumbs: false,
  },
}

export const DefaultLayout = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    loading: false,
    objectDetails: demoFields,
    showBreadcrumbs: false,
  },
}

export const ForcedColumnLayout = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    loading: false,
    objectDetails: demoFields,
    showBreadcrumbs: false,
    enableGridView: false,
  },
}

export const ForcedGridLayout = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    loading: false,
    objectDetails: demoFields,
    showBreadcrumbs: false,
    enableGridView: true,
  },
}

export const ForcedGridLayoutWithColumnAmount = {
  render: Template,

  args: {
    header: 'My title',
    subheader: 'My subtitle',
    loading: false,
    objectDetails: demoFields,
    showBreadcrumbs: false,
    enableGridView: true,
    gridLayoutDesktopColumns: 4,
  },
}

const demoFieldsWithTranslationKeys: ObjectDetailItem[] = [
  {
    label: 'Venue',
    value: 'AIE Munich 11',
    valueTooltipKey: 'pageheader.valueTooltip',
    labelTooltipKey: 'pageheader.labelTooltip',
    actionItemTooltipKey: 'pageheader.actionItemTooltip',
    actionItemAriaLabelKey: 'pageheader.actionItemAriaLabel',
    actionItemIcon: OpenngIcons.COPY,
    actionItemCallback: () => {
      console.log('Copy to clipboard')
    },
  },
  {
    label: 'Start Date',
    value: '14.3.2022',
    icon: OpenngIcons.CALENDAR,
    labelTooltipKey: 'Simple string tooltip for label',
    valueTooltipKey: 'Simple string tooltip for value',
  },
  {
    label: 'End Date',
    value: '19.06.2024',
    icon: OpenngIcons.CALENDAR,
    actionItemIcon: OpenngIcons.COPY,
    actionItemTooltipKey: 'Simple string tooltip for action',
    actionItemAriaLabelKey: 'Simple string aria label key for action',
    actionItemCallback: () => {
      console.log('Copy to clipboard')
    },
  },
  {
    label: 'Status',
    value: 'Confirmed',
    icon: OpenngIcons.CHECK_CIRCLE,
    labelTooltipKey: { key: 'pageheader.statusLabelTooltip', parameters: { status: 'confirmed' } },
    valueTooltipKey: { key: 'pageheader.statusValueTooltip', parameters: { value: 'Confirmed' } },
  },
  {
    label: 'No Tooltip Test',
    value: 'No tooltips provided',
    icon: OpenngIcons.INFO_CIRCLE,
    actionItemIcon: OpenngIcons.COPY,
    actionItemAriaLabelKey: 'Copy without tooltip',
    actionItemCallback: () => {
      console.log('Copy to clipboard')
    },
  },
]

export const TranslationKeysAndParams = {
  render: Template,
  args: {
    header: 'My title',
    subheader: 'My subtitle',
    loading: false,
    actions: demoActions,
    objectDetails: demoFieldsWithTranslationKeys,
    showBreadcrumbs: false,
  },
}
