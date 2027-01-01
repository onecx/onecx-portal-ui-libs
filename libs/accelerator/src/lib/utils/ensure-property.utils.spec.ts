import { ensureProperty } from './ensure-property.utils'

describe('ensureProperty on a missing path', () => {
  it.each([
    { path: ['name'], expected: { name: 'John' } },
    { path: ['user', 'name'], expected: { user: { name: 'John' } } },
    { path: ['a', 'b', 'c', 'd'], expected: { a: { b: { c: { d: 'John' } } } } },
    { path: [0, 'name'], expected: { 0: { name: 'John' } } },
    { path: ['users', 0, 'name'], expected: { users: { 0: { name: 'John' } } } },
    { path: [''], expected: { '': 'John' } },
    { path: ['user', '', 'name'], expected: { user: { '': { name: 'John' } } } },
  ])('given an object without $path, when ensured, then the path is created with the value', ({ path, expected }) => {
    const obj = {}

    ensureProperty(obj, path, 'John')

    expect(obj).toEqual(expected)
  })

  it.each([
    { type: 'string', value: 'text' },
    { type: 'number', value: 42 },
    { type: 'boolean', value: true },
    { type: 'null', value: null },
    { type: 'undefined', value: undefined },
    { type: 'object', value: { nested: 'object' } },
    { type: 'array', value: [1, 2, 3] },
  ])('given a missing property, when ensured with a value of type $type, then that value is set', ({ value }) => {
    const obj = {}

    ensureProperty(obj, ['value'], value)

    expect(obj).toHaveProperty('value', value)
  })

  it('given an object, when a property is ensured, then the same object is returned', () => {
    const obj = {}

    expect(ensureProperty(obj, ['name'], 'John')).toBe(obj)
  })
})

describe('ensureProperty on existing values', () => {
  it.each([{ current: 'Jane' }, { current: 0 }, { current: false }, { current: '' }])(
    'given the value "$current", when ensured, then it is kept',
    ({ current }) => {
      const obj = { value: current }

      ensureProperty(obj, ['value'], 'initial')

      expect(obj.value).toBe(current)
    }
  )

  it.each([{ current: null }, { current: undefined }])(
    'given the value $current, when ensured, then it is replaced',
    ({ current }) => {
      const obj = { value: current }

      ensureProperty(obj, ['value'], 'initial')

      expect(obj.value).toBe('initial')
    }
  )

  it.each([{ user: 'text' }, { user: 42 }, { user: true }, { user: null }, { user: undefined }])(
    'given the intermediate value $user, when a nested property is ensured, then it becomes an object',
    ({ user }) => {
      const obj = { user }

      ensureProperty(obj, ['user', 'name'], 'John')

      expect(obj).toEqual({ user: { name: 'John' } })
    }
  )

  it('given an existing intermediate object, when a property is ensured, then that object is extended', () => {
    const user = { email: 'john@example.com' }
    const obj = { user }

    ensureProperty(obj, ['user', 'name'], 'John')

    expect(obj.user).toBe(user)
  })

  it('given existing siblings, when a nested property is ensured, then they are preserved', () => {
    const obj = { id: 1, level1: { a: 'a', level2: { b: 'b' } } }

    ensureProperty(obj, ['level1', 'level2', 'c'], 'c')

    expect(obj).toEqual({ id: 1, level1: { a: 'a', level2: { b: 'b', c: 'c' } } })
  })

  it('given an array on the path, when a property is ensured, then the array is kept and gets the property', () => {
    const users = [1, 2, 3]
    const obj = { users }

    ensureProperty(obj, ['users', 'name'], 'John')

    expect(obj.users).toBe(users)
    expect(users).toEqual(Object.assign([1, 2, 3], { name: 'John' }))
  })

  it('given a property set by an earlier call, when ensured again, then the first value is kept', () => {
    const config: { database?: { host?: string } } = {}
    ensureProperty(config, ['database', 'host'], 'localhost')

    ensureProperty(config, ['database', 'host'], 'other-host')

    expect(config).toEqual({ database: { host: 'localhost' } })
  })
})

describe('ensureProperty paths', () => {
  it('given an empty path, when ensured, then the object is unchanged', () => {
    const obj = { existing: 'value' }

    ensureProperty(obj, [], 'newValue')

    expect(obj).toStrictEqual({ existing: 'value' })
  })

  it('given an empty path, when ensured, then the same object is returned', () => {
    const obj = {}

    expect(ensureProperty(obj, [], 'newValue')).toBe(obj)
  })

  it('given a path array, when ensured, then the path array is not mutated', () => {
    const path = ['user', 'name'] as const

    ensureProperty({}, path, 'John')

    expect(path).toEqual(['user', 'name'])
  })
})

describe('ensureProperty on globalThis', () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, '__ensurePropertySpec')
  })

  it('given a missing global, when ensured, then the returned type gives access to it', () => {
    const result = ensureProperty(globalThis, ['__ensurePropertySpec'], 'value')

    expect(result.__ensurePropertySpec).toBe('value')
  })

  it('given a missing nested global, when ensured, then the whole path is created', () => {
    const result = ensureProperty(globalThis, ['__ensurePropertySpec', 'nested', 'deep'], 'value')

    expect(result.__ensurePropertySpec).toEqual({ nested: { deep: 'value' } })
  })
})
