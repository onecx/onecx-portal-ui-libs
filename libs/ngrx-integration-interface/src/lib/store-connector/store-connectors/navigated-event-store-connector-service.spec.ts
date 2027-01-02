import { TestBed } from '@angular/core/testing'
import { Action } from '@ngrx/store'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { FakeTopic } from '@onecx/accelerator'
import { Capability } from '@onecx/angular-integration-interface'
import {
  AppStateServiceMock,
  provideAppStateServiceMock,
  provideShellCapabilityServiceMock,
  ShellCapabilityServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { CurrentLocationTopicPayload, EventType, TopicEventType } from '@onecx/integration-interface'
import { OneCxActions } from '../onecx-actions'
import {
  NavigatedEventStoreConnectorService,
  provideNavigatedEventStoreConnector,
} from './navigated-event-store-connector-service'

vi.mock('@onecx/integration-interface', async () => {
  const actual = await vi.importActual<typeof import('@onecx/integration-interface')>('@onecx/integration-interface')
  return {
    ...actual,
    EventsTopic: vi.fn().mockImplementation(function () {
      return new FakeTopic()
    }),
  }
})

const location: CurrentLocationTopicPayload = { url: '/test-page', isFirst: false }
const navigated = (event: unknown) => OneCxActions.navigated({ event })
const dispatched: Action[] = []

function observeStore(): void {
  TestBed.inject(MockStore).scannedActions$.subscribe((action) => dispatched.push(action))
}

function createConnector(capability: Capability): NavigatedEventStoreConnectorService {
  ShellCapabilityServiceMock.setCapabilities([capability])
  observeStore()
  return TestBed.inject(NavigatedEventStoreConnectorService)
}

const navigatedActions = () => dispatched.filter((action) => action.type === OneCxActions.navigated.type)

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideNavigatedEventStoreConnector(),
      provideMockStore(),
      provideShellCapabilityServiceMock(),
      provideAppStateServiceMock(),
    ],
  })
})

afterEach(() => {
  dispatched.length = 0
  ShellCapabilityServiceMock.setCapabilities([])
})

describe('NavigatedEventStoreConnectorService', () => {
  it('given the current-location capability, when a location is published, then navigated is dispatched with it', () => {
    createConnector(Capability.CURRENT_LOCATION_TOPIC)

    TestBed.inject(AppStateServiceMock).currentLocation$.publish(location)

    expect(navigatedActions()).toContainEqual(navigated(location))
  })

  it('given no current-location capability, when a navigated event is published, then navigated is dispatched with its payload', () => {
    const connector = createConnector(Capability.PARAMETERS_TOPIC)

    connector.eventsTopic$.publish({ type: EventType.NAVIGATED, payload: location })

    expect(navigatedActions()).toEqual([navigated(location)])
  })

  it('given no current-location capability, when an event of another type is published, then only the later navigated event is dispatched', () => {
    const connector = createConnector(Capability.PARAMETERS_TOPIC)

    connector.eventsTopic$.publish({ type: EventType.AUTH_LOGOUT_BUTTON_CLICKED, payload: 'logout' })
    connector.eventsTopic$.publish({ type: EventType.NAVIGATED, payload: location })

    expect(navigatedActions()).toEqual([navigated(location)])
  })

  it('given the provider function, when the environment is initialised, then the connector dispatches the location', () => {
    ShellCapabilityServiceMock.setCapabilities([Capability.CURRENT_LOCATION_TOPIC])

    observeStore()

    expect(navigatedActions()).toEqual([navigated({ url: '/', isFirst: true })])
  })
})

describe('NavigatedEventStoreConnectorService on destroy', () => {
  it('given a connector that listens to events, when it is destroyed, then its events topic is destroyed', () => {
    const connector = createConnector(Capability.PARAMETERS_TOPIC)
    const destroy = vi.spyOn(connector.eventsTopic$, 'destroy')

    connector.ngOnDestroy()

    expect(destroy).toHaveBeenCalled()
  })

  it('given a replaced events topic, when the connector is destroyed, then the replacement is destroyed', () => {
    const connector = createConnector(Capability.CURRENT_LOCATION_TOPIC)
    const replacement = FakeTopic.create<TopicEventType>()
    const destroy = vi.spyOn(replacement, 'destroy')
    connector.eventsTopic$ = replacement

    connector.ngOnDestroy()

    expect(destroy).toHaveBeenCalled()
  })

  it('given the current-location capability and a destroyed connector, when a location is published, then it is not dispatched', () => {
    const connector = createConnector(Capability.CURRENT_LOCATION_TOPIC)
    const { currentLocation$ } = TestBed.inject(AppStateServiceMock)
    const published = vi.fn()
    currentLocation$.subscribe(published)

    connector.ngOnDestroy()
    currentLocation$.publish(location)

    expect(published).toHaveBeenCalledWith(location)
    expect(navigatedActions()).not.toContainEqual(navigated(location))
  })

  it('given no current-location capability and a destroyed connector, when a navigated event is published, then nothing is dispatched', () => {
    const connector = createConnector(Capability.PARAMETERS_TOPIC)

    connector.ngOnDestroy()
    void connector.eventsTopic$.publish({ type: EventType.NAVIGATED, payload: location })

    expect(navigatedActions()).toEqual([])
  })
})
