import { TestBed } from '@angular/core/testing'
import { PermissionsRpc, PermissionsRpcTopic } from '@onecx/integration-interface'
import { PermissionService } from './permission.service'

const topics: PermissionsRpcTopic[] = []

function createTopic() {
  const topic = new PermissionsRpcTopic()
  topics.push(topic)
  return topic
}

// Plays the Shell: records the requests which arrive and answers with the given replies.
function createShell() {
  const topic = createTopic()
  const requests: PermissionsRpc[] = []
  topic.subscribe((message) => {
    if (!message.permissions) requests.push(message)
  })
  const reply = (productName: string, permissions?: string[], appId = 'app') =>
    topic.publish({ appId, productName, permissions })
  return { requests, reply }
}

describe('PermissionService', () => {
  let service: PermissionService

  beforeEach(() => {
    service = TestBed.inject(PermissionService)
  })

  afterEach(() => {
    TestBed.resetTestingModule()
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given a remote component, when its permissions are requested, then they are asked for and returned', async () => {
    const shell = createShell()

    const permissions = service.getPermissions('app', 'product')
    await vi.waitFor(() => expect(shell.requests).toEqual([{ appId: 'app', productName: 'product' }]))
    await shell.reply('product', ['READ'])

    await expect(permissions).resolves.toEqual(['READ'])
  })

  it('given other replies arrive first, when permissions are pending, then only the matching one counts', async () => {
    const shell = createShell()
    const permissions = service.getPermissions('app', 'product')

    await shell.reply('product', ['OTHER_APP'], 'other')
    await shell.reply('other', ['OTHER_PRODUCT'])
    await shell.reply('product')
    await shell.reply('product', ['MINE'])

    await expect(permissions).resolves.toEqual(['MINE'])
  })

  it('given a reply without any permission, when it arrives, then the result is empty', async () => {
    const shell = createShell()
    const permissions = service.getPermissions('app', 'product')

    await shell.reply('product', [])

    await expect(permissions).resolves.toEqual([])
  })

  it('given permissions were requested, when requested again, then the result is reused', async () => {
    const shell = createShell()
    const first = service.getPermissions('app', 'product')
    await shell.reply('product', ['READ'])
    await first

    const second = await service.getPermissions('app', 'product')
    service.getPermissions('app', 'other')

    expect(second).toEqual(['READ'])
    await vi.waitFor(() => expect(shell.requests.map((r) => r.productName)).toEqual(['product', 'other']))
  })

  it('given a topic was set, when permissions are requested, then that topic is used', async () => {
    const topic = createTopic()
    service.permissionsTopic$ = topic

    const permissions = service.getPermissions('app', 'product')
    await topic.publish({ appId: 'app', productName: 'product', permissions: ['READ'] })

    expect(service.permissionsTopic$).toBe(topic)
    await expect(permissions).resolves.toEqual(['READ'])
  })

  it('given no permissions were requested, when destroyed, then nothing fails', () => {
    expect(() => service.ngOnDestroy()).not.toThrow()
  })

  it('given a pending request, when destroyed, then later replies are not received', async () => {
    const shell = createShell()
    const resolved = vi.fn()
    service.getPermissions('app', 'product').then(resolved, resolved)
    service.ngOnDestroy()
    const witness: PermissionsRpc[] = []
    createTopic().subscribe((message) => witness.push(message))

    await shell.reply('product', ['READ'])
    await vi.waitFor(() => expect(witness).toContainEqual(expect.objectContaining({ permissions: ['READ'] })))

    expect(resolved).not.toHaveBeenCalled()
  })
})
