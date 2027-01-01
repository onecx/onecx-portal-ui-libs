import { createElement, type ComponentType } from 'react'
import { render } from '@testing-library/react'
import { composeProviders } from './composeProviders'

interface Props {
  label: string
}

const Label = ({ label }: Props) => createElement('span', null, label)

function provider(name: string) {
  return (Inner: ComponentType<Props>): ComponentType<Props> =>
    (props: Props) =>
      createElement('section', { 'data-provider': name }, createElement(Inner, props))
}

function renderedMarkup(Component: ComponentType<Props>): string {
  return render(createElement(Component, { label: 'content' })).container.innerHTML
}

describe('composeProviders', () => {
  it('given no providers, when applied to a component, then the component itself is returned', () => {
    expect(composeProviders<Props>()(Label)).toBe(Label)
  })

  it('given one provider, when applied, then the component is rendered inside it', () => {
    const Composed = composeProviders<Props>(provider('A'))(Label)

    expect(renderedMarkup(Composed)).toBe('<section data-provider="A"><span>content</span></section>')
  })

  it('given providers A and B, when applied, then A is outside, B inside and the component innermost', () => {
    const Composed = composeProviders<Props>(provider('A'), provider('B'))(Label)

    expect(renderedMarkup(Composed)).toBe(
      '<section data-provider="A"><section data-provider="B"><span>content</span></section></section>'
    )
  })
})
