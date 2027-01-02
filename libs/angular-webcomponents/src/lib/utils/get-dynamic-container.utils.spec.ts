import { getDynamicContainer, removeDynamicContainer } from './get-dynamic-container.utils'

const TAG = 'onecx-dynamic-my-app'

function installShellFactory() {
  const created = document.createElement('div')
  const factory = vi.fn().mockReturnValue(created)
  Object.assign(document, { createOnecxDynamicContainer: factory })
  return { created, factory }
}

function addContainer() {
  return document.body.appendChild(document.createElement(TAG))
}

describe('dynamic container utils', () => {
  afterEach(() => {
    document.body.replaceChildren()
    Reflect.deleteProperty(document, 'createOnecxDynamicContainer')
  })

  it('given a container element in the document, when it is requested, then it is reused', () => {
    const { factory } = installShellFactory()
    const existing = addContainer()

    const container = getDynamicContainer(TAG, 'my-app')

    expect(container).toBe(existing)
    expect(factory).not.toHaveBeenCalled()
  })

  it('given no container element, when it is requested, then the Shell creates it', () => {
    const { created, factory } = installShellFactory()

    const container = getDynamicContainer(TAG, 'my-app')

    expect(container).toBe(created)
    expect(factory).toHaveBeenCalledWith(TAG, 'my-app')
  })

  it('given a container element in the document, when it is removed, then it is detached', () => {
    const existing = addContainer()

    removeDynamicContainer(TAG)

    expect(existing.isConnected).toBe(false)
  })

  it('given no container element, when it is removed, then nothing fails', () => {
    expect(() => removeDynamicContainer(TAG)).not.toThrow()
  })
})
