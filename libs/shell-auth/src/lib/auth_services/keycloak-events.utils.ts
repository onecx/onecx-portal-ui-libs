import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import type { ComponentLogger } from '@onecx/accelerator'
import type Keycloak from 'keycloak-js'
import { formatStoredRefreshTokenExpiry } from './refresh-token.utils'

/** Everything the keycloak event wiring needs from the service that owns it. */
export type KeycloakEventHost = {
  logger: ComponentLogger
  configService: ConfigurationService
  /** The keycloak instance the callbacks are registered on. */
  keycloak: () => Keycloak | undefined
  /** Refreshes an expired token; the service serialises this with a semaphore. */
  refresh: (keycloak: Keycloak) => Promise<void>
  config: () => Record<string, unknown> | undefined
  clearStoredTokens: () => void
  persistTokens: () => void
}

/** The two event behaviours the deployment can switch on. */
export type KeycloakEventFlags = { onTokenExpired: boolean; onAuthRefreshError: boolean }

/** Describes the tokens keycloak currently holds, in the shape the events log them. */
function describeTokenExpiry(keycloak: Keycloak | undefined): { expiry: string } {
  return { expiry: formatStoredRefreshTokenExpiry(keycloak?.tokenParsed?.exp) }
}

/** Starts a login and logs a failure instead of letting it become an unhandled rejection. */
function loginAndLogFailure(host: KeycloakEventHost, keycloak: Keycloak): void {
  keycloak.login(host.config()).catch((err: unknown) => {
    host.logger.error('[KC event] login redirect failed', { err })
  })
}

/** Registers the callbacks that persist the tokens and only report what keycloak told them. */
function registerReportingEvents(host: KeycloakEventHost, keycloak: Keycloak): void {
  keycloak.onAuthError = (errorData: unknown) => {
    host.logger.error(`[KC event] 2.1 onAuthError:`, { errorData })
    host.persistTokens()
  }
  keycloak.onAuthRefreshSuccess = () => {
    host.persistTokens()
    host.logger.info('[KC event] 2.3 onAuthRefreshSuccess - token silently refreshed', describeTokenExpiry(keycloak))
  }
  keycloak.onAuthSuccess = () => {
    host.persistTokens()
    host.logger.info('[KC event] 2.5 onAuthSuccess - authenticated, token expires', describeTokenExpiry(keycloak))
  }
  keycloak.onReady = (authenticated: boolean | undefined) => {
    host.persistTokens()
    host.logger.info(`[KC event] 2.8 onReady `, { authenticated })
  }
  keycloak.onActionUpdate = (state: 'success' | 'cancelled' | 'error') => {
    host.logger.info(`[KC event] 2.7 onActionUpdate`, { state })
    host.persistTokens()
  }
}

/** Registers the callback that re-logins when the refresh token or the SSO session expired. */
function registerRefreshErrorEvent(host: KeycloakEventHost, keycloak: Keycloak, flags: KeycloakEventFlags): void {
  keycloak.onAuthRefreshError = () => {
    host.logger.warn(`[KC event] 2.4.1           onAuthRefreshError - refresh token or SSO session has expired`, {
      onAuthRefreshErrorEnabled: flags.onAuthRefreshError,
    })
    host.persistTokens()
    if (flags.onAuthRefreshError) {
      host.logger.info('[KC event] 2.4.1           onAuthRefreshError - initiating re-login')
      loginAndLogFailure(host, keycloak)
    }
  }
}

/** Registers the callback that renews an expired token, when proactive refresh is enabled. */
function registerTokenExpiredEvent(host: KeycloakEventHost, keycloak: Keycloak, flags: KeycloakEventFlags): void {
  keycloak.onTokenExpired = () => {
    host.logger.info(`[KC event] 2.6 onTokenExpired at ${new Date().toISOString()} ,`, {
      ...describeTokenExpiry(keycloak),
      onTokenExpiredEnabled: flags.onTokenExpired,
    })
    host.persistTokens()
    if (flags.onTokenExpired) {
      void host.refresh(keycloak)
    } else {
      host.logger.info(
        '[KC event] 2.6            onTokenExpired - proactive refresh disabled, token will stay expired until next API call triggers updateTokenIfNeeded()'
      )
    }
  }
}

/** Registers the callbacks that end the session or renew the token. */
function registerSessionEvents(host: KeycloakEventHost, keycloak: Keycloak, flags: KeycloakEventFlags): void {
  keycloak.onAuthLogout = () => {
    host.logger.info('[KC event] 2.2 onAuthLogout - SSO session ended, navigating to login')
    host.clearStoredTokens()
    loginAndLogFailure(host, keycloak)
  }
  registerRefreshErrorEvent(host, keycloak, flags)
  registerTokenExpiredEvent(host, keycloak, flags)
}

/**
 * Wires the token handling of a keycloak instance: every event persists the tokens keycloak holds
 * so the next shell start can reuse them, and the session ending or the refresh token expiring
 * starts a new login.
 */
export async function registerKeycloakEvents(host: KeycloakEventHost): Promise<void> {
  const keycloak = host.keycloak()
  if (!keycloak) {
    return
  }

  const flags: KeycloakEventFlags = {
    onTokenExpired: (await host.configService.getProperty(CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED)) === 'true',
    onAuthRefreshError:
      (await host.configService.getProperty(CONFIG_KEY.KEYCLOAK_ON_AUTH_REFRESH_ERROR_ENABLED)) === 'true',
  }
  host.logger.info(`[KC events] 1 setupEventListener() `, flags)

  registerReportingEvents(host, keycloak)
  registerSessionEvents(host, keycloak, flags)
}
