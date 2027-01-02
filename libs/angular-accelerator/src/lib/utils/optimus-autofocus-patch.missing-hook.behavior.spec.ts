import { AutoFocus } from '@openng/optimus-ui/autofocus'
import { patchOptimusAutoFocus } from './optimus-autofocus-patch.utils'

// The patch remembers that it ran, so this Optimus shape needs a spec file of its own.
describe('patchOptimusAutoFocus without the Optimus hook', () => {
  const originalHook = Object.getOwnPropertyDescriptor(
    AutoFocus.prototype,
    'onAfterContentChecked'
  ) as PropertyDescriptor

  afterEach(() => {
    Object.defineProperty(AutoFocus.prototype, 'onAfterContentChecked', originalHook)
  })

  it('given an Optimus version without the hook when patched then no hook is added', () => {
    Object.defineProperty(AutoFocus.prototype, 'onAfterContentChecked', { ...originalHook, value: undefined })

    patchOptimusAutoFocus()

    expect(AutoFocus.prototype.onAfterContentChecked).toBeUndefined()
  })
})
