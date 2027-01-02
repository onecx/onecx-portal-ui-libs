import { AutoFocus } from '@openng/optimus-ui/autofocus'
import { patchOptimusAutoFocus } from './optimus-autofocus-patch.utils'

// The patch remembers that it ran, so this Optimus shape needs a spec file of its own.
describe('patchOptimusAutoFocus with a locked Optimus hook', () => {
  const originalHook = Object.getOwnPropertyDescriptor(
    AutoFocus.prototype,
    'onAfterContentChecked'
  ) as PropertyDescriptor

  afterEach(() => {
    Object.defineProperty(AutoFocus.prototype, 'onAfterContentChecked', originalHook)
  })

  it('given a read-only hook when patched then the application start is not interrupted', () => {
    Object.defineProperty(AutoFocus.prototype, 'onAfterContentChecked', { ...originalHook, writable: false })

    expect(() => patchOptimusAutoFocus()).not.toThrow()
    expect(AutoFocus.prototype.onAfterContentChecked).toBe(originalHook.value)
  })
})
