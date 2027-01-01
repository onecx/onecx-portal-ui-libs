import { TestBed } from '@angular/core/testing'
import { AppStateService } from '@onecx/angular-integration-interface'
import { AppStateServiceMock, provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { translationPathFactory } from './translation-path-factory.utils'

function setup() {
  TestBed.configureTestingModule({ providers: [provideAppStateServiceMock()] })
  return {
    appState: TestBed.inject(AppStateServiceMock),
    appStateService: TestBed.inject(AppStateService),
  }
}

async function publishMfe(appState: AppStateServiceMock, remoteBaseUrl: string) {
  await appState.currentMfe$.publish({
    mountPath: '/',
    remoteBaseUrl,
    baseHref: '/',
    shellName: 'shell',
    appId: 'app',
    productName: 'product',
  })
}

function collect(path: string, appStateService: AppStateService): string[] {
  const urls: string[] = []
  translationPathFactory(path)(appStateService).subscribe((url) => urls.push(url))
  return urls
}

describe('translationPathFactory', () => {
  it('given the application is loading, when the path is subscribed, then nothing is emitted', async () => {
    const { appState, appStateService } = setup()
    await appState.globalLoading$.publish(true)
    await publishMfe(appState, 'http://host/mfe')

    const urls = collect('assets/i18n/', appStateService)

    expect(urls).toStrictEqual([])
  })

  it('given the application is loading, when loading finishes, then the url of the loaded mfe is emitted', async () => {
    const { appState, appStateService } = setup()
    await appState.globalLoading$.publish(true)
    const urls = collect('assets/i18n/', appStateService)
    await publishMfe(appState, 'http://host/mfe/')

    await appState.globalLoading$.publish(false)

    await vi.waitFor(() => expect(urls).toStrictEqual(['http://host/mfe/assets/i18n/']))
  })

  it.each([
    ['http://host/mfe/', '/assets/i18n/'],
    ['http://host/mfe', 'assets/i18n/'],
  ])('given base url %s and path %s, when emitted, then one slash separates them', async (baseUrl, path) => {
    const { appState, appStateService } = setup()
    await appState.globalLoading$.publish(false)
    await publishMfe(appState, baseUrl)

    const urls = collect(path, appStateService)

    await vi.waitFor(() => expect(urls).toStrictEqual(['http://host/mfe/assets/i18n/']))
  })

  it('given loading finished, when another mfe is published, then its url is emitted', async () => {
    const { appState, appStateService } = setup()
    await appState.globalLoading$.publish(false)
    await publishMfe(appState, 'http://host/first')
    const urls = collect('i18n/', appStateService)

    await publishMfe(appState, 'http://host/second')

    await vi.waitFor(() => expect(urls).toStrictEqual(['http://host/first/i18n/', 'http://host/second/i18n/']))
  })
})
