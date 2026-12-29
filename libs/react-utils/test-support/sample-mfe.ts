import { ReplaySubject } from 'rxjs'
import type { MfeInfo } from '@onecx/integration-interface'

export function createSampleMfe(appId: string) {
  const currentMfe$ = new ReplaySubject<MfeInfo>(1)
  currentMfe$.next({
    appId,
    productName: 'sample',
    baseHref: `/${appId}/`,
    mountPath: '',
    remoteBaseUrl: '',
    shellName: 'portal',
  })
  return currentMfe$
}
