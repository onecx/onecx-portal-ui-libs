import { renderHook } from '@testing-library/react'
import { createElement, type PropsWithChildren, useContext } from 'react'
import type { Observable } from 'rxjs'
import { Topic } from '@onecx/accelerator'
import { RemoteComponentsTopic, type RemoteComponent, type Slot, Technologies } from '@onecx/integration-interface'
import type { SlotComponentConfiguration } from '../models/slot-types'
import { PermissionContext } from './permissionContext'
import { SlotContext, SlotProvider } from './slotContext'

const topics: Array<{ destroy: () => void }> = []

export function remoteComponent(name: string, overrides: Partial<RemoteComponent> = {}): RemoteComponent {
  return {
    name,
    appId: `${name}-app`,
    productName: `${name}-product`,
    baseUrl: 'http://localhost',
    remoteEntryUrl: `http://localhost/${name}/remoteEntry.js`,
    exposedModule: `./${name}`,
    remoteName: name,
    technology: Technologies.WebComponentScript,
    ...overrides,
  }
}

export function publishRemoteComponents(components: RemoteComponent[], slots: Slot[]) {
  const topic = new RemoteComponentsTopic()
  topics.push(topic)
  return topic.publish({ components, slots })
}

export function publishComponentsWithoutSlots(components: RemoteComponent[]) {
  const topic = new Topic<{ components: RemoteComponent[] }>('remoteComponentsInfo', 1)
  topics.push(topic)
  return topic.publish({ components })
}

export function stubShell() {
  const shell = { name: 'onecx-shell-ui', registerRemotes: vi.fn(), loadRemote: vi.fn() }
  vi.stubGlobal('__FEDERATION__', { __INSTANCES__: [shell] })
  return shell
}

export function createPermissionService(permissions: string[] = []) {
  return { getPermissions: vi.fn((_appId: string, _productName: string) => Promise.resolve(permissions)) }
}

export function renderSlotService(permissionService = createPermissionService()) {
  let permissions = permissionService
  const wrapper = ({ children }: PropsWithChildren) =>
    createElement(PermissionContext.Provider, { value: permissions }, createElement(SlotProvider, null, children))
  const view = renderHook(() => useContext(SlotContext), { wrapper })
  const service = () => {
    const context = view.result.current
    if (!context) throw new Error('SlotProvider provides no context')
    return context
  }
  const provide = (next: ReturnType<typeof createPermissionService>) => {
    permissions = next
    view.rerender()
  }
  return { service, provide, rerender: view.rerender }
}

/** Waits for the emission which holds exactly the entries of these applications and returns it. */
export async function entriesOf(source$: Observable<SlotComponentConfiguration[]>, appIds: string[]) {
  let latest: SlotComponentConfiguration[] | undefined
  const subscription = source$.subscribe((entries) => (latest = entries))
  await vi.waitFor(() => expect(latest?.map((entry) => entry.remoteComponent.appId)).toEqual(appIds))
  subscription.unsubscribe()
  return latest ?? []
}

export function destroyRemoteComponentTopics() {
  topics.splice(0).forEach((topic) => topic.destroy())
  vi.unstubAllGlobals()
}
