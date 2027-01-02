import { renderHook } from '@testing-library/react'
import { useContext } from 'react'
import { PermissionsRpcTopic } from '@onecx/integration-interface'
import { PermissionContext } from './permissionContext'
import { answerRequests, destroyPermissionTopics, renderPermissionService } from './permissionContext.spec-setup'

describe('PermissionProvider', () => {
  afterEach(() => {
    destroyPermissionTopics()
    vi.restoreAllMocks()
  })

  it('given no provider, when the context is read, then there is none', () => {
    const { result } = renderHook(() => useContext(PermissionContext))

    expect(result.current).toBeUndefined()
  })

  it('given an answering application, when permissions are requested, then its reply is returned', async () => {
    answerRequests((request) => [{ ...request, permissions: [`${request.appId}#${request.productName}`] }])

    await expect(renderPermissionService().getPermissions('app', 'product')).resolves.toEqual(['app#product'])
  })

  it('given an answered request, when it is repeated, then the first answer is returned', async () => {
    let answers = 0
    answerRequests((request) => [{ ...request, permissions: [String(++answers)] }])
    const service = renderPermissionService()
    await service.getPermissions('app', 'product')
    // the topic replays its last message, which must not be the reply of the repeated request
    await service.getPermissions('other', 'product')

    await expect(service.getPermissions('app', 'product')).resolves.toEqual(['1'])
  })

  it.each([
    { appId: 'other', productName: 'product' },
    { appId: 'app', productName: 'other' },
  ])('given an answered request, when $appId of $productName is requested, then it has its own', async (other) => {
    answerRequests((request) => [{ ...request, permissions: [`${request.appId}#${request.productName}`] }])
    const service = renderPermissionService()
    await service.getPermissions('app', 'product')

    await expect(service.getPermissions(other.appId, other.productName)).resolves.toEqual([
      `${other.appId}#${other.productName}`,
    ])
  })

  it.each([
    { appId: 'other', productName: 'product', permissions: ['foreign'] },
    { appId: 'app', productName: 'other', permissions: ['foreign'] },
    { appId: 'app', productName: 'product' },
  ])('given the message %o first, when permissions are requested, then the matching reply wins', async (message) => {
    let answered = false
    answerRequests((request) => {
      if (answered) return []
      answered = true
      return [message, { ...request, permissions: ['own'] }]
    })

    await expect(renderPermissionService().getPermissions('app', 'product')).resolves.toEqual(['own'])
  })

  it('given a request which cannot be published, when it is repeated, then it is requested anew', async () => {
    answerRequests((request) => [{ ...request, permissions: ['own'] }])
    const service = renderPermissionService()
    vi.spyOn(PermissionsRpcTopic.prototype, 'publish').mockRejectedValueOnce(new Error('offline'))
    await expect(service.getPermissions('app', 'product')).rejects.toThrow('offline')

    await expect(service.getPermissions('app', 'product')).resolves.toEqual(['own'])
  })
})
