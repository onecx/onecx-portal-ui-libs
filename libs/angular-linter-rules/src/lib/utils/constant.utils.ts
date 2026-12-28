import { AST_NODE_TYPES, TSESTree } from '@typescript-eslint/utils'
import { getStaticString } from './test-file.utils'

/** Whether a constant like `true`, `0`, `'text'` or `!0` is truthy; `undefined` for everything that is not constant. */
export function getConstantTruthiness(node: TSESTree.Node): boolean | undefined {
  if (node.type === AST_NODE_TYPES.UnaryExpression && node.operator === '!') {
    const truthiness = getConstantTruthiness(node.argument)
    return truthiness === undefined ? undefined : !truthiness
  }
  if (node.type === AST_NODE_TYPES.Literal) return Boolean(node.value)
  const text = getStaticString(node)
  return text === undefined ? undefined : Boolean(text)
}
