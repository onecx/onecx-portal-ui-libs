import { renderHook } from '@testing-library/react'
import { useContext } from 'react'
import { PermissionsRpcTopic } from '@onecx/integration-interface'
import { PermissionContext, PermissionProvider } from './permissionContext'

type Request = { appId: string; productName: string }

const topics: PermissionsRpcTopic[] = []

/** The application which answers permission requests over the permissions topic. */
export function answerRequests(replies: (request: Request) => Array<Request & { permissions?: string[] }>) {
  const topic = new PermissionsRpcTopic()
  topics.push(topic)
  topic.subscribe((message) => {
    if (!message.permissions) replies(message).forEach((reply) => void topic.publish(reply))
  })
}

export function renderPermissionService() {
  const { result } = renderHook(() => useContext(PermissionContext), { wrapper: PermissionProvider })
  if (!result.current) throw new Error('PermissionProvider provides no context')
  return result.current
}

export function destroyPermissionTopics() {
  topics.splice(0).forEach((topic) => topic.destroy())
}
