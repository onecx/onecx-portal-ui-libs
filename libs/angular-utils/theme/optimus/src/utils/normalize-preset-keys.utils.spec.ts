import { normalizeKeys } from './normalize-preset-keys.utils'

describe('normalizeKeys', () => {
  it('should handle keys with multiple camelCase segments and leave the value as it is', () => {
    const input = { veryDeepCamelCaseKey: '{general.textSecondaryColor}' }
    const expected = {
      very: {
        deep: {
          camel: {
            case: {
              key: '{general.textSecondaryColor}',
            },
          },
        },
      },
    }
    expect(normalizeKeys(input)).toEqual(expected)
  })

  it('should preserve the colorScheme key as-is because it is excluded', () => {
    const input = {
      colorScheme: {
        primaryColor: '#123456',
        secondaryColor: '#654321',
      },
    }

    const expected = {
      colorScheme: {
        primary: { color: '#123456' },
        secondary: { color: '#654321' },
      },
    }

    expect(normalizeKeys(input)).toEqual(expected)
  })

  it('normalizes flat camelCase keys', () => {
    const input = { hoverColor: '#fff' }
    const output = normalizeKeys(input)
    expect(output).toEqual({ hover: { color: '#fff' } })
  })

  it('normalizes nested camelCase keys', () => {
    const input = {
      hoverColor: {
        backgroundColor: '#eee',
      },
    }
    const output = normalizeKeys(input)
    expect(output).toEqual({
      hover: {
        color: {
          background: { color: '#eee' },
        },
      },
    })
  })

  it('handles mixed keys correctly', () => {
    const input = {
      hoverColor: '#fff',
      primitive: {
        baseColor: '#000',
      },
    }
    const output = normalizeKeys(input)
    expect(output).toEqual({
      hover: { color: '#fff' },
      primitive: { base: { color: '#000' } },
    })
  })

  it('given an excluded key in another case, when normalized, then the key is preserved', () => {
    expect(normalizeKeys({ ColorScheme: '#fff' })).toEqual({ ColorScheme: '#fff' })
  })

  it.each(['darkMode', 'primaryLight'])(
    'given the key %s that only starts or ends with an excluded word, when normalized, then it is split',
    (key) => {
      expect(normalizeKeys({ [key]: 'value' })).not.toHaveProperty([key])
    }
  )

  it.each(['#fff', 42, null, undefined])(
    'given the non-object %s, when normalized, then it is returned unchanged',
    (input) => {
      expect(normalizeKeys(input)).toBe(input)
    }
  )

  it('given camelCase keys below an excluded key, when normalized, then they are still split', () => {
    const result = normalizeKeys({ extend: { topbarColor: '#000' } })

    expect(result).toEqual({ extend: { topbar: { color: '#000' } } })
  })

  it('given sibling keys with a shared prefix, when normalized, then they end up in one shared object', () => {
    const result = normalizeKeys({ itemHoverColor: '#111', itemHoverBackground: '#222' })

    expect(result).toEqual({ item: { hover: { color: '#111', background: '#222' } } })
  })
})
