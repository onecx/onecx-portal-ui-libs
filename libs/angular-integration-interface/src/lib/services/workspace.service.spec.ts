import { TestBed } from '@angular/core/testing'
import { firstValueFrom } from 'rxjs'
import { WorkspaceService } from './workspace.service'
import { AppStateServiceMock, provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'

describe('WorkspaceService', () => {
  let service: WorkspaceService
  let mockAppStateService: AppStateServiceMock
  const endpointParameters: Record<string, unknown> = {
    id: 5,
    key: 'xy',
  }

  const endpointParametersWrong: Record<string, unknown> = {
    idx: 5,
  }

  const appId = 'onecx-workspace-ui'
  const productName = 'onecx-workspace'

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideAppStateServiceMock()],
    })

    service = TestBed.inject(WorkspaceService)
    mockAppStateService = TestBed.inject(AppStateServiceMock)

    mockAppStateService.currentWorkspace$.publish({
      workspaceName: 'test-workspace',
      portalName: 'test-workspace',
      microfrontendRegistrations: [],
      baseUrl: 'http://example.com',
      routes: [
        {
          appId: 'onecx-workspace-ui',
          productName: 'onecx-workspace',
          baseUrl: 'http://example.com/workspace/baseurl',
          endpoints: [
            { name: 'details', path: '/details/{id}' },
            { name: 'edit', path: '[[details]]' },
            { name: 'change', path: '[[edit]]' },
          ],
        },
      ],
    })
  })

  it('should be created', () => {
    expect(service).toBeTruthy()
  })

  describe('getUrl', () => {
    it('should find endpoint and return correct url from route and endpoint ', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl/details/5'
      )
    })

    it('should return empty string when workspace baseUrl is empty string"', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: '',
        routes: [],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'detailswrong', endpointParameters))).toBe('')
    })

    it('should return workspace baseUrl when workspace has no routes at all"', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'detailswrong', endpointParameters))).toBe(
        'http://example.com'
      )
    })

    it('should return workspace baseUrl when workspace.routes is empty"', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'detailswrong', endpointParameters))).toBe(
        'http://example.com'
      )
    })

    it('should return workspace baseUrl when route for productName and appId was not found"', async () => {
      expect(await firstValueFrom(service.getUrl('wrong-productname', appId, 'details', {}))).toBe('http://example.com')
    })

    it('should return workspace baseUrl and endpoints when route has no baseUrl', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            endpoints: [
              { name: 'details', path: '/details/{id}' },
              { name: 'edit', path: '[[details]]' },
              { name: 'change', path: '[[edit]]' },
            ],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', endpointParameters))).toBe(
        'http://example.com/details/5'
      )
    })

    it('should return workspace baseUrl with endpoints when route has empty baseUrl', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: '',
            endpoints: [
              { name: 'details', path: '/details/{id}' },
              { name: 'edit', path: '[[details]]' },
              { name: 'change', path: '[[edit]]' },
            ],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', endpointParameters))).toBe(
        'http://example.com/details/5'
      )
    })

    it('should return route.baseUrl when endpoints are empty"', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl',
            endpoints: [],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'detailswrong', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl'
      )
    })

    it('should return route.baseUrl when endpoint was not found', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId, 'detailswrong', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl'
      )
    })

    it('should return well formed url for endpoint with 1 alias', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId, 'edit', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl/details/5'
      )
    })

    it('should return well formed url for endpoint with 2 alias ', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId, 'change', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl/details/5'
      )
    })

    it('should return baseurl when endpoint was not found', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId, 'changexy', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl'
      )
    })

    it('should return baseurl when endpoint has wrong alias', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl',
            endpoints: [
              { name: 'details', path: '/details/{id}/{key}' },
              { name: 'change', path: '[[edit]]' },
            ],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'change', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl'
      )
    })

    it('should return baseurl + endpoint with no endpointparameters', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl',
            endpoints: [
              { name: 'details', path: '/details' },
              { name: 'change', path: '[[edit]]' },
            ],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'details'))).toBe(
        'http://example.com/workspace/baseurl/details'
      )
    })

    it('should return baseurl + endpoint with no endpointparameters', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl',
            endpoints: [
              { name: 'details', path: '/details' },
              { name: 'change', path: '[[edit]]' },
            ],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', undefined))).toBe(
        'http://example.com/workspace/baseurl/details'
      )
    })

    it('should return baseurl when param was not found"', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', endpointParametersWrong))).toBe(
        'http://example.com/workspace/baseurl'
      )
    })

    it('should return baseurl when no endpointName and endpointParameters are given"', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId))).toBe('http://example.com/workspace/baseurl')
    })

    it('should baseurl without endpoint when endpointParameters are empty"', async () => {
      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', {}))).toBe(
        'http://example.com/workspace/baseurl'
      )
    })

    it('should return well formed url with 2 endpointParameters in endpoint', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl/',
            endpoints: [
              { name: 'details', path: '/details/{id}/{key}' },
              { name: 'edit', path: '[[details]]' },
              { name: 'change', path: '[[edit]]' },
            ],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl/details/5/xy'
      )
    })

    it('should return route.baseUrl when no endpoints are available"', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl',
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'detailswrong', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl'
      )
    })

    it('should return well formed url although double / are retrieved', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl/',
            endpoints: [
              { name: 'details', path: '/details/{id}' },
              { name: 'edit', path: '[[details]]' },
              { name: 'change', path: '[[edit]]' },
            ],
          },
        ],
      })

      expect(await firstValueFrom(service.getUrl(productName, appId, 'details', endpointParameters))).toBe(
        'http://example.com/workspace/baseurl/details/5'
      )
    })
  })

  describe('doesUrlExistFor', () => {
    it('should find endpoint by name and return true', async () => {
      expect(await firstValueFrom(service.doesUrlExistFor(productName, appId, 'details'))).toBe(true)
    })
    it('should find no endpoint by name and return false', async () => {
      expect(await firstValueFrom(service.doesUrlExistFor(productName, appId, 'detailsx'))).toBe(false)
    })
    it('should find empty endpoint list in route and return false', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl/',
            endpoints: [],
          },
        ],
      })
      expect(await firstValueFrom(service.doesUrlExistFor(productName, appId, 'details'))).toBe(false)
    })
    it('should find no endpoint in route and return false', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: 'http://example.com/workspace/baseurl/',
          },
        ],
      })
      expect(await firstValueFrom(service.doesUrlExistFor(productName, appId, 'details'))).toBe(false)
    })
    it('should check existing route baseUrl and return true', async () => {
      expect(await firstValueFrom(service.doesUrlExistFor(productName, appId))).toBe(true)
    })
    it('should check empty route baseUrl and return false', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: '',
          },
        ],
      })
      expect(await firstValueFrom(service.doesUrlExistFor(productName, appId))).toBe(false)
    })

    it('should check route with no baseUrl and return false', async () => {
      mockAppStateService.currentWorkspace$.publish({
        workspaceName: 'test-workspace',
        portalName: 'test-workspace',
        microfrontendRegistrations: [],
        baseUrl: 'http://example.com',
        routes: [
          {
            appId: 'onecx-workspace-ui',
            productName: 'onecx-workspace',
            baseUrl: '',
          },
        ],
      })
      expect(await firstValueFrom(service.doesUrlExistFor(productName, appId))).toBe(false)
    })

    it('should check not existing route baseUrl and return false', async () => {
      expect(await firstValueFrom(service.doesUrlExistFor(productName, 'wrongappId'))).toBe(false)
    })
  })
})
