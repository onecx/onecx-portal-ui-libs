import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Router, Routes, provideRouter } from '@angular/router'
import { AppStateService } from '@onecx/angular-integration-interface'
import { CurrentMfeTopic, MfeInfo } from '@onecx/integration-interface'
import { initializeRouter } from './webcomponent-router-initializer.utils'

@Component({ selector: 'ocx-page', template: '' })
class PageComponent {}

const mfeInfo: MfeInfo = {
  mountPath: '/app/',
  remoteBaseUrl: '.',
  baseHref: '/app/',
  shellName: 'shell',
  appId: 'app',
  productName: 'product',
}

const topics: CurrentMfeTopic[] = []

function setup(routes: Routes) {
  const currentMfe$ = new CurrentMfeTopic()
  topics.push(currentMfe$)
  TestBed.configureTestingModule({
    providers: [provideRouter(routes), { provide: AppStateService, useValue: { currentMfe$ } }],
  })
  const router = TestBed.inject(Router)
  return { router, currentMfe$, initialize: initializeRouter(router, TestBed.inject(AppStateService)) }
}

async function initializeWith(routes: Routes) {
  const { router, currentMfe$, initialize } = setup(routes)
  const done = initialize()
  await currentMfe$.publish(mfeInfo)
  await done
  return router.config
}

describe('initializeRouter', () => {
  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given no micro frontend is published yet, when it runs, then it waits for the first one', async () => {
    const { router, currentMfe$, initialize } = setup([{ path: '', component: PageComponent }])
    const finished = vi.fn()

    const done = initialize().then(finished)
    await new Promise((resolve) => setTimeout(resolve))
    const finishedBeforePublish = finished.mock.calls.length
    await currentMfe$.publish(mfeInfo)
    await done

    expect(finishedBeforePublish).toBe(0)
    expect(router.config).toHaveLength(2)
  })

  it('given the router already shows a page, when it runs, then opening the page again uses the new routes', async () => {
    const { router, currentMfe$, initialize } = setup([{ path: '', component: PageComponent }])
    await router.navigateByUrl('/')
    await currentMfe$.publish(mfeInfo)
    await initialize()

    await router.navigateByUrl('/')

    expect(router.routerState.snapshot.root.firstChild?.data).toEqual({ mfeInfo })
  })

  it('given a redirect, when it runs, then the redirect points below the base href', async () => {
    const config = await initializeWith([{ path: '', redirectTo: 'home', pathMatch: 'full' }])

    expect(config[0].redirectTo).toBe('/app/home')
  })

  it('given a redirect function, when it runs, then the function is kept', async () => {
    const redirectTo = () => 'home'

    const config = await initializeWith([{ path: '', redirectTo, pathMatch: 'full' }])

    expect(config[0].redirectTo).toBe(redirectTo)
  })

  it('given a route with data, when it runs, then the data is kept next to the micro frontend info', async () => {
    const config = await initializeWith([{ path: '', component: PageComponent, data: { title: 'Home' } }])

    expect(config[0].data).toEqual({ title: 'Home', mfeInfo })
    expect(config[0].redirectTo).toBeUndefined()
  })

  it('given routes of an app, when it runs, then a catch-all without children is appended', async () => {
    const config = await initializeWith([{ path: '', component: PageComponent }])

    expect(config).toHaveLength(2)
    expect(config[1]).toEqual({ path: '**', children: [] })
  })
})
