import { ReplaySubject } from 'rxjs'
import { RemoteComponentConfig } from '../model/remote-component-config.model'
import { remoteComponentTranslationPathFactory } from './remote-component-translation-path-factory.utils'

function config(baseUrl: string): RemoteComponentConfig {
  return { appId: 'app', productName: 'product', permissions: [], baseUrl }
}

function setup(path: string) {
  const configs = new ReplaySubject<RemoteComponentConfig>()
  const urls: string[] = []
  remoteComponentTranslationPathFactory(path)(configs).subscribe((url) => urls.push(url))
  return { configs, urls }
}

describe('remoteComponentTranslationPathFactory', () => {
  it('given no config yet, when a config arrives, then the url is emitted only then', () => {
    const { configs, urls } = setup('assets/i18n/')
    const urlsBeforeConfig = [...urls]

    configs.next(config('http://host/rc/'))

    expect(urlsBeforeConfig).toStrictEqual([])
    expect(urls).toStrictEqual(['http://host/rc/assets/i18n/'])
  })

  it.each([
    ['http://host/rc', '/assets/i18n/'],
    ['http://host/rc', 'assets/i18n/'],
    ['http://host/rc/', '/assets/i18n/'],
  ])('given base url %s and path %s, when emitted, then one slash separates them', (baseUrl, path) => {
    const { configs, urls } = setup(path)

    configs.next(config(baseUrl))

    expect(urls).toStrictEqual(['http://host/rc/assets/i18n/'])
  })

  it('given two configs, when both are emitted, then one url per config is emitted in order', () => {
    const { configs, urls } = setup('i18n/')

    configs.next(config('http://host/first/'))
    configs.next(config('http://host/second/'))

    expect(urls).toStrictEqual(['http://host/first/i18n/', 'http://host/second/i18n/'])
  })
})
