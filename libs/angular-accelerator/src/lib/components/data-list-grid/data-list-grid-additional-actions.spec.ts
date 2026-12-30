import {
  CUSTOM_ACTION,
  LINK_ACTION,
  MARKER,
  PERMISSIONS,
  createGridFixture,
  readMenuItems,
  setMenuInputs,
} from './data-list-grid-menu.spec-setup'

describe('DataListGridComponent menu gating', () => {
  it('given a required permission missing for one action, when reading menu items, then only that built-in is omitted', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    setMenuInputs(fixture, { deletePermission: 'DELETE' })
    userServiceMock.permissionsTopic$.publish(['VIEW', 'EDIT'])
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items.map((item) => item.label)).toEqual(['View', 'Edit'])
  })

  it('given the edit output not observed, when reading menu items, then the edit item is omitted', async () => {
    const { component } = await createGridFixture(['viewItem', 'deleteItem'])

    const items = await readMenuItems(component)

    expect(items.map((item) => item.label)).toEqual(['View', 'Delete'])
  })
})

describe('DataListGridComponent additional action mapping', () => {
  it('given additional actions, when reading menu items, then they are mapped after the built-ins', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'CUSTOM#ACTION'])
    setMenuInputs(fixture, { additionalActions: [CUSTOM_ACTION] })
    component.setSelectedItem(MARKER)
    fixture.detectChanges()

    const items = await readMenuItems(component)
    const action = items[3]

    expect(items.map((item) => item.label)).toEqual(['View', 'Edit', 'Delete', 'Custom Action'])
    expect(action.icon).toBe('pi pi-cog')
    expect(action.styleClass).toBe('a b')
    expect(action.disabled).toBe(true)
    expect(action.visible).toBe(true)
    expect(action.automationId).toBe('data-grid-action-button')
    expect(typeof action.command).toBe('function')
    expect(action.routerLink).toBeUndefined()
  })

  it('given an additional action with a string router link, when reading menu items, then routerLink is set and command undefined', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'LINK#ACTION'])
    setMenuInputs(fixture, { additionalActions: [LINK_ACTION] })
    fixture.detectChanges()

    const items = await readMenuItems(component)
    const action = items[3]

    expect(action.label).toBe('Link Action')
    expect(action.routerLink).toBe('/target')
    expect(action.command).toBeUndefined()
    expect(action.styleClass).toBe('')
    expect(action.disabled).toBe(false)
    expect(action.visible).toBe(true)
  })
})

describe('DataListGridComponent additional action label and state', () => {
  afterEach(() => jest.restoreAllMocks())

  it('given an additional action without a label key, when reading menu items, then the default action label is used', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { fixture, component, userServiceMock } = await createGridFixture()
    userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'NO#LABEL'])
    setMenuInputs(fixture, { additionalActions: [{ permission: 'NO#LABEL', routerLink: '/target' }] })
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items[3].label).toBe('Default Action')
  })

  it('given an additional action with disabled set, when reading menu items, then the item is disabled even without an enabled field', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'DISABLED#ACTION'])
    setMenuInputs(fixture, {
      additionalActions: [
        { permission: 'DISABLED#ACTION', labelKey: 'LINK_ACTION', routerLink: '/target', disabled: true },
      ],
    })
    component.setSelectedItem(MARKER)
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items[3].disabled).toBe(true)
  })
})
