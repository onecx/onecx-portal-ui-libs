import { importProvidersFrom } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { Meta, StoryFn, applicationConfig, componentWrapperDecorator, moduleMetadata } from '@storybook/angular'
import { StorybookTranslateModule } from '../../storybook-translate.module'
import { StorybookThemeModule } from '../../storybook-theme.module'
import { LifecycleComponent, LifecycleStep } from './lifecycle.component'
import { TimelineModule } from '@openng/optimus-ui/timeline'
import { CardModule } from '@openng/optimus-ui/card'

export default {
  title: 'Components/LifecycleComponent',
  component: LifecycleComponent,
  decorators: [
    applicationConfig({
      providers: [importProvidersFrom(BrowserModule), importProvidersFrom(StorybookThemeModule)],
    }),
    moduleMetadata({
      declarations: [LifecycleComponent],
      imports: [StorybookTranslateModule, TimelineModule, CardModule],
    }),
  ],
} as Meta<LifecycleComponent>

const Template: StoryFn<LifecycleComponent> = (args) => ({
  props: args,
})

const mockData: LifecycleStep[] = [
  {
    id: 'todo',
    title: 'ToDo',
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    details: 'This event is currently in progress',
  },
  {
    id: 'done',
    title: 'Done',
  },
]

export const WithoutHighlightedStep = {
  render: Template,
  args: {
    steps: mockData,
  },
}

export const WithHighlightedStep = {
  render: Template,
  args: {
    steps: mockData,
    activeStepId: 'in_progress',
  },
}

// Custom palettes to check the contrast of the active step (axe color-contrast) with primary colours on both
// sides of, and right at, the luminance crossover (Y = 0.1791) where the derived colour switches between white
// and black and the contrast is the weakest (4.58:1).
const withPrimaryColor = (primaryColor: string) =>
  componentWrapperDecorator((story) => `<div style="--p-primary-color: ${primaryColor}">${story}</div>`)

export const WithHighlightedStepDarkPrimary = {
  render: Template,
  decorators: [withPrimaryColor('#274B5F')],
  args: {
    steps: mockData,
    activeStepId: 'in_progress',
  },
}

export const WithHighlightedStepLightPrimary = {
  render: Template,
  decorators: [withPrimaryColor('#90caf9')],
  args: {
    steps: mockData,
    activeStepId: 'in_progress',
  },
}

// Just above the crossover luminance (Y = 0.17910): the derived colour switches to black here and the
// contrast is at its weakest point (4.58:1), so this is the case most likely to regress.
export const WithHighlightedStepNearCrossoverPrimary = {
  render: Template,
  decorators: [withPrimaryColor('#be5727')],
  args: {
    steps: mockData,
    activeStepId: 'in_progress',
  },
}
