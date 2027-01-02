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

/** Answers each request with its number, starting at 1. */
export function answerRequestsWithSequence() {
  let answers = 0
  answerRequests((request) => [{ ...request, permissions: [String(++answers)] }])
}

/** Sends `message` before the matching reply to the first request and stays silent afterwards. */
export function answerFirstRequestAfter(message: Request & { permissions?: string[] }, permissions: string[]) {
  let answered = false
  answerRequests((request) => {
    if (answered) return []
    answered = true
    return [message, { ...request, permissions }]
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
