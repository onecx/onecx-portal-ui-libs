import { createElement, type ReactNode } from 'react'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { BehaviorSubject, of } from 'rxjs'
import { AppStateProvider, UserContext, type UserContextValue } from '@onecx/react-integration-interface'
import { CurrentPageTopic, UserProfileTopic, type PageInfo } from '@onecx/integration-interface'

const topics: Array<CurrentPageTopic | UserProfileTopic> = []

/** Destroy every topic created for a spec. */
export function destroyPageTopics(): void {
  topics.splice(0).forEach((topic) => topic.destroy())
}

function track<T extends CurrentPageTopic | UserProfileTopic>(topic: T): T {
  topics.push(topic)
  return topic
}

function translations() {
  const i18n = createInstance()
  void i18n.init({
    lng: 'en',
    initAsync: false,
    resources: {
      en: { translation: { OCX_PORTAL_PAGE: { UNAUTHORIZED_TITLE: 'Forbidden', UNAUTHORIZED_MESSAGE: 'No access' } } },
    },
  })
  return i18n
}

/**
 * Build the providers PortalPage needs and record what it publishes as current page.
 * @param hasPermission - permission check of the user service.
 * @returns the wrapper for render and the published pages.
 */
export function portalProviders(hasPermission: UserContextValue['hasPermission'] = () => Promise.resolve(true)) {
  const currentPage$ = track(new CurrentPageTopic())
  const published: Array<PageInfo | undefined> = []
  track(new CurrentPageTopic()).subscribe((page) => published.push(page))
  const user: UserContextValue = {
    profile$: track(new UserProfileTopic()),
    lang$: new BehaviorSubject('en'),
    getPermissions: () => of([]),
    hasPermission,
    isInitialized: Promise.resolve(),
  }
  const i18n = translations()
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      I18nextProvider,
      { i18n },
      createElement(
        AppStateProvider,
        { value: { currentPage$ }, children: undefined },
        createElement(UserContext.Provider, { value: user }, children)
      )
    )
  return { wrapper, published }
}
