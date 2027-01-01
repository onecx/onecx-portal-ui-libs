import { extractComponentName } from './scopedStyleContainer'

describe('extractComponentName', () => {
  it.each(['button', 'datatable', 'base'])('given the plain ID %s, when extracted, then it is unchanged', (id) => {
    expect(extractComponentName(id)).toBe(id)
  })

  it.each([
    ['button-AppA|AppA', 'button'],
    ['dialog-AppA|AppA', 'dialog'],
    ['datatable-onecx-react-module-test|onecx-react-module-test', 'datatable'],
    ['button-onecx-react-module-test|onecx-react-module-test', 'button'],
  ])('given the product suffix in %s, when extracted, then %s is returned', (id, name) => {
    expect(extractComponentName(id)).toBe(name)
  })

  it.each([
    ['undefined-button', 'button'],
    ['undefined-dialog', 'dialog'],
    ['undefined-button-AppA|AppA', 'button'],
  ])('given the undefined prefix in %s, when extracted, then %s is returned', (id, name) => {
    expect(extractComponentName(id)).toBe(name)
  })

  it('given an ID that is only an empty product suffix, when extracted, then nothing remains', () => {
    expect(extractComponentName('-|')).toBe('')
  })

  it('given an extracted name, when extracted again, then it does not change', () => {
    expect(extractComponentName(extractComponentName('button-AppA|AppA'))).toBe('button')
  })

  it.each(['myapp|myapp', 'name|other-name'])(
    'given a pipe without product suffix in %s, when extracted, then it is unchanged',
    (id) => {
      expect(extractComponentName(id)).toBe(id)
    }
  )
})
