import { RemoteComponent, Technologies as IntegrationTechnologies } from '@onecx/integration-interface'
import { createRemoteConfig, Technologies, toLoadRemoteEntryOptions } from './get-load-remote-entry-options.utils'

const entry = 'http://example.com/remoteEntry.js'
const route = { appId: 'app1', productName: 'product1', remoteEntryUrl: entry, baseUrl: 'http://example.com' }
const component: RemoteComponent = {
  ...route,
  technology: IntegrationTechnologies.Angular,
  exposedModule: './Module',
  name: 'component1',
  remoteName: 'my_remote',
}

describe('createRemoteConfig', () => {
  it('given all arguments, when a config is created, then it holds them', () => {
    const result = createRemoteConfig(entry, 'my-remote', 'script', 'custom')

    expect(result).toEqual({ type: 'script', entry, name: 'my-remote', shareScope: 'custom' })
  })

  it('given only entry and name, when a config is created, then it is a module in the default share scope', () => {
    const result = createRemoteConfig(entry, 'my-remote')

    expect(result).toEqual({ type: 'module', entry, name: 'my-remote', shareScope: 'default' })
  })
})

describe('toLoadRemoteEntryOptions', () => {
  it('given an Angular RemoteComponent, when converted, then a module remote is named by product and app', async () => {
    const result = await toLoadRemoteEntryOptions(component)

    expect(result).toEqual({ type: 'module', entry, name: 'product1|app1', shareScope: 'default' })
  })

  it('given a route with an own share scope, when converted, then the share scope is kept', async () => {
    const result = await toLoadRemoteEntryOptions({ ...route, shareScope: 'custom' })

    expect(result.shareScope).toBe('custom')
  })

  it('given a WebComponentScript route with a remote name, when converted, then a script remote uses it', async () => {
    const technology = Technologies.WebComponentScript

    const result = await toLoadRemoteEntryOptions({ ...route, technology, remoteName: 'my_remote' })

    expect(result).toMatchObject({ type: 'script', name: 'my_remote' })
  })

  it('given a WebComponentScript route without remote name, when converted, then product and app name it', async () => {
    const result = await toLoadRemoteEntryOptions({ ...route, technology: Technologies.WebComponentScript })

    expect(result.name).toBe('product1|app1')
  })

  it('given an Angular route with a remote name, when converted, then product and app still name it', async () => {
    const result = await toLoadRemoteEntryOptions({ ...route, technology: Technologies.Angular, remoteName: 'other' })

    expect(result.name).toBe('product1|app1')
  })

  it('given a WebComponentModule route, when converted, then the type is module', async () => {
    const result = await toLoadRemoteEntryOptions({ ...route, technology: Technologies.WebComponentModule })

    expect(result.type).toBe('module')
  })

  it('given a WebComponent route, when converted, then the type is script', async () => {
    const result = await toLoadRemoteEntryOptions({ ...route, technology: Technologies.WebComponent })

    expect(result.type).toBe('script')
  })

  it('given a route without technology, when converted, then the type is script', async () => {
    const result = await toLoadRemoteEntryOptions(route)

    expect(result.type).toBe('script')
  })
})
