import { OpenngIcons } from '@openng/optimus-ui/api'
import { ARRAY_IDS, MARKER, createGridFixture, readMenuItems, setMenuInputs } from './data-list-grid-menu.spec-setup'

describe('DataListGridComponent grid action menu mapping', () => {
  describe('built-in actions', () => {
    it('given all outputs observed and permissions granted, when reading menu items, then view/edit/delete map in order with default labels, icons and ids', async () => {
      const { fixture, component } = await createGridFixture()
      component.setSelectedItem(MARKER as never)
      fixture.detectChanges()

      const items = await readMenuItems(component)

      expect(items.map((item) => item.label)).toEqual(['View', 'Edit', 'Delete'])
      expect(items.map((item) => item.icon)).toEqual([OpenngIcons.EYE, OpenngIcons.PENCIL, OpenngIcons.TRASH])
      expect(items.map((item) => item.automationId)).toEqual(Array(3).fill('data-grid-action-button'))
      items.forEach((item) => {
        expect(item.disabled).toBe(false)
        expect(item.visible).toBe(true)
      })
    })

    it('given custom menu item keys set, when reading menu items, then labels come from the translated custom keys', async () => {
      const { fixture, component } = await createGridFixture()
      setMenuInputs(fixture, {
        viewMenuItemKey: 'CUSTOM_VIEW',
        editMenuItemKey: 'OCX_DATA_LIST_GRID.MENU.EDIT',
        deleteMenuItemKey: 'OCX_DATA_LIST_GRID.MENU.DELETE',
      })
      fixture.detectChanges()

      const items = await readMenuItems(component)

      expect(items.map((item) => item.label)).toEqual(['Custom View', 'Edit', 'Delete'])
    })

    it('given selected item, when invoking a built-in command, then the selected item is emitted through the matching output', async () => {
      const { fixture, component } = await createGridFixture(['viewItem'])
      component.setSelectedItem(MARKER as never)
      fixture.detectChanges()

      const viewSpy = jest.spyOn(component.viewItem, 'emit')
      const items = await readMenuItems(component)
      items[0].command?.({} as never)

      expect(viewSpy).toHaveBeenCalledWith(MARKER)
    })
  })
})

describe('DataListGridComponent menu item state', () => {
  it('given enabled fields resolving falsy on the selected item, when reading menu items, then matching items are disabled', async () => {
    const { fixture, component } = await createGridFixture()
    setMenuInputs(fixture, {
      viewActionEnabledField: 'ready',
      editActionEnabledField: 'missingEnabledField',
      deleteActionEnabledField: 'label',
    })
    component.setSelectedItem(MARKER as never)
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items.map((item) => item.disabled)).toEqual([true, true, false])
  })

  it('given a visible field resolving falsy on the selected item, when reading menu items, then only that item is hidden with hidden automation id', async () => {
    const { fixture, component } = await createGridFixture()
    setMenuInputs(fixture, { editActionVisibleField: 'missingVisibleField' })
    component.setSelectedItem(MARKER as never)
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items.map((item) => item.visible)).toEqual([true, false, true])
    expect(items.map((item) => item.automationId)).toEqual(ARRAY_IDS)
  })
})
