import { TestBed } from '@angular/core/testing'
import { Router } from '@angular/router'
import { DeactivateGuardsWrapper } from './deactivate-guards-wrapper.utils'
import { GuardsNavigationStateController } from '../services/guards-navigation-controller.service'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { Injectable } from '@angular/core'
import { GuardsGatherer } from '../services/guards-gatherer.service'
import { provideGuardsGathererMock } from '@onecx/angular-utils/mocks'

vi.mock('./logger.utils', () => ({
  createLogger: vi.fn(),
}))

import { createLogger } from './logger.utils'
import type { MockedObject } from 'vitest'

@Injectable()
class MockGuard {
  canDeactivate(_component: any, _currentRoute: any, _currentState: any, _nextState: any) {
    console.log('MockGuard canDeactivate called')
    return Promise.resolve(true)
  }
}

@Injectable()
class GenericClass {}

describe('DeactivateGuardsWrapper', () => {
  let wrapper: DeactivateGuardsWrapper
  let mockRouter: MockedObject<Router>
  let mockGuardsGatherer: GuardsGatherer
  let mockNavigationStateController: MockedObject<Partial<GuardsNavigationStateController>>
  const loggerWarn = vi.fn()

  beforeEach(() => {
    vi.mocked(createLogger).mockReturnValue({
      debug: vi.fn(),
      info: vi.fn(),
      warn: loggerWarn,
      error: vi.fn(),
    } as any)

    mockRouter = {
      getCurrentNavigation: vi.fn(),
    } as unknown as MockedObject<Router>
    mockNavigationStateController = {
      getMode: vi.fn().mockReturnValue('NAVIGATION_REQUESTED'),
      getGuardCheckPromise: vi.fn().mockReturnValue(Promise.resolve()),
    } as MockedObject<Partial<GuardsNavigationStateController>>

    TestBed.configureTestingModule({
      providers: [
        DeactivateGuardsWrapper,
        { provide: Router, useValue: mockRouter },
        { provide: GuardsNavigationStateController, useValue: mockNavigationStateController },
        provideGuardsGathererMock(),
        MockGuard,
        GenericClass,
      ],
    })

    wrapper = TestBed.inject(DeactivateGuardsWrapper)
    mockGuardsGatherer = TestBed.inject(GuardsGatherer)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should be created', () => {
    expect(wrapper).toBeTruthy()
  })

  describe('INITIAL_ROUTER_SYNC', () => {
    it('should run guard and return true for successful guard check', async () => {
      const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
      guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.INITIAL_ROUTER_SYNC)

      const mockGuard = vi.fn().mockResolvedValue(true)
      const component = {}
      const currentRoute = {
        routeConfig: {},
      } as any
      const currentState = {} as any
      const nextState = {
        url: 'test/url',
      } as any

      const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

      expect(mockGuard).toHaveBeenCalledWith(component, currentRoute, currentState, nextState)
      expect(result).toBe(true)
    })

    it('should run guard and return false for failed guard check', async () => {
      const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
      guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.INITIAL_ROUTER_SYNC)

      const mockGuard = vi.fn().mockResolvedValue(false)
      const component = {}
      const currentRoute = {
        routeConfig: {},
      } as any
      const currentState = {} as any
      const nextState = {
        url: 'test/url',
      } as any

      const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

      expect(mockGuard).toHaveBeenCalledWith(component, currentRoute, currentState, nextState)
      expect(result).toBe(false)
    })
  })

  describe('ROUTER_SYNC', () => {
    it('should run guards and return true for successful guard check', async () => {
      const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
      guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.ROUTER_SYNC)

      const mockGuard = vi.fn().mockResolvedValue(true)
      const component = {}
      const currentRoute = {
        routeConfig: {},
      } as any
      const currentState = {} as any
      const nextState = {} as any

      const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

      expect(mockGuard).toHaveBeenCalledWith(component, currentRoute, currentState, nextState)
      expect(result).toBe(true)
    })
  })

  describe('GUARD_CHECK', () => {
    it('should run guards, resolve route and return false for failed guard check', async () => {
      const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
      guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.GUARD_CHECK)

      const guardsGathererSpy = vi.spyOn(mockGuardsGatherer, 'resolveRoute')
      const mockGuard = vi.fn().mockResolvedValue(false)
      const component = {}
      const currentRoute = {
        routeConfig: {},
      } as any
      const currentState = {} as any
      const nextState = {
        url: 'test/url',
      } as any

      const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

      expect(mockGuard).toHaveBeenCalledWith(component, currentRoute, currentState, nextState)
      expect(result).toBe(false)
      expect(guardsGathererSpy).toHaveBeenCalledWith(nextState.url, false)
    })

    it('should run guards and return true for successful guard check', async () => {
      const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
      guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.GUARD_CHECK)

      const guardsGathererSpy = vi.spyOn(mockGuardsGatherer, 'resolveRoute')
      const mockGuard = vi.fn().mockResolvedValue(true)
      const component = {}
      const currentRoute = {
        routeConfig: {},
      } as any
      const currentState = {} as any
      const nextState = {
        url: 'test/url',
      } as any

      const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

      expect(mockGuard).toHaveBeenCalledWith(component, currentRoute, currentState, nextState)
      expect(result).toBe(true)
      expect(guardsGathererSpy).not.toHaveBeenCalled()
    })
  })

  describe('NAVIGATION_REQUESTED', () => {
    it('should wait for guard check promise and return false if guard check fails', async () => {
      const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
      guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.NAVIGATION_REQUESTED)
      guardsNavigationStateController.getGuardCheckPromise = vi.fn().mockReturnValue(Promise.resolve(false))

      const mockGuard = vi.fn().mockResolvedValue(true)
      const component = {}
      const currentRoute = {
        routeConfig: {},
      } as any
      const currentState = {} as any
      const nextState = {
        url: 'test/url',
      } as any

      const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

      expect(result).toBe(false)
    })

    it('should wait for guard check promise and return true if guard check passes', async () => {
      const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
      guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.NAVIGATION_REQUESTED)
      guardsNavigationStateController.getGuardCheckPromise = vi.fn().mockReturnValue(Promise.resolve(true))

      const mockGuard = vi.fn().mockResolvedValue(true)
      const component = {}
      const currentRoute = {
        routeConfig: {},
      } as any
      const currentState = {} as any
      const nextState = {
        url: 'test/url',
      } as any

      const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

      expect(result).toBe(true)
    })
  })

  it('should handle no route config gracefully', async () => {
    const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
    guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.GUARD_CHECK)

    const mockGuard = vi.fn().mockResolvedValue(true)
    const component = {}
    const currentRoute = {} as any // No routeConfig
    const currentState = {} as any
    const nextState = {
      url: 'test/url',
    } as any

    const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

    expect(result).toBe(true)
    expect(mockGuard).not.toHaveBeenCalled()
  })

  it('should handle empty guards array', async () => {
    const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
    guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.GUARD_CHECK)

    const component = {}
    const currentRoute = {
      routeConfig: {},
    } as any
    const currentState = {} as any
    const nextState = {
      url: 'test/url',
    } as any

    const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [])

    expect(result).toBe(true)
  })

  it('should handle class based guards', async () => {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
    guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.GUARD_CHECK)

    const component = {}
    const currentRoute = {
      routeConfig: {},
    } as any
    const currentState = {} as any
    const nextState = {
      url: 'test/url',
    } as any

    const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [MockGuard])

    expect(result).toBe(true)
    expect(consoleSpy).toHaveBeenCalledWith('MockGuard canDeactivate called')
  })

  it('should handle function based guards', async () => {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
    guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.GUARD_CHECK)

    const mockGuard = vi.fn().mockImplementation(() => {
      console.log('mockGuard function canDeactivate')
      return Promise.resolve(true)
    })
    const component = {}
    const currentRoute = {
      routeConfig: {},
    } as any
    const currentState = {} as any
    const nextState = {
      url: 'test/url',
    } as any

    const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [mockGuard])

    expect(result).toBe(true)
    expect(consoleSpy).toHaveBeenCalledWith('mockGuard function canDeactivate')
  })

  it('should handle classes not implementing canDeactivate', async () => {
    const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
    guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.GUARD_CHECK)

    const component = {}
    const currentRoute = {
      routeConfig: {},
    } as any
    const currentState = {} as any
    const nextState = {
      url: 'test/url',
    } as any

    const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [GenericClass as any])

    expect(result).toBe(true)
    expect(loggerWarn).toHaveBeenCalledWith('Guard does not implement canDeactivate:', expect.any(Function))
  })

  it('should handle no check promise in navigation state', async () => {
    const guardsNavigationStateController = TestBed.inject(GuardsNavigationStateController)
    guardsNavigationStateController.getMode = vi.fn().mockReturnValue(GUARD_MODE.NAVIGATION_REQUESTED)
    guardsNavigationStateController.getGuardCheckPromise = vi.fn().mockReturnValue(null)

    const component = {}
    const currentRoute = {
      routeConfig: {},
    } as any
    const currentState = {} as any
    const nextState = {
      url: 'test/url',
    } as any

    const result = await wrapper.canDeactivate(component, currentRoute, currentState, nextState, [])

    expect(result).toBe(true)
    expect(loggerWarn).toHaveBeenCalledWith('No guard check promise found in guards navigation state, returning true.')
  })
})
