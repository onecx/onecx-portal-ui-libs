import { ASTUtils, AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'
import { getMemberName, getTestCall, isFunctionExpression } from './test-file.utils'

/** The name of the call that created the test function: `each` in `it.each(table)(name, fn)`. */
function getFactoryName({ callee }: TSESTree.CallExpression): string | undefined {
  if (callee.type !== AST_NODE_TYPES.CallExpression) return undefined
  return callee.callee.type === AST_NODE_TYPES.MemberExpression ? getMemberName(callee.callee) : undefined
}

/** The parameter that receives the test context, e.g. `ctx` in `it(name, (ctx) => ...)`. */
function getContextParameter(node: TSESTree.Node): TSESTree.Parameter | undefined {
  const call = isFunctionExpression(node) ? getTestCall(node) : undefined
  if (!call || !isFunctionExpression(node)) return undefined
  const factory = getFactoryName(call)
  // `each` passes only the data of the table, `for` passes the data and then the context
  if (factory === 'each' || call.callee.type === AST_NODE_TYPES.TaggedTemplateExpression) return undefined
  return node.params[factory === 'for' ? 1 : 0]
}

/** Whether the node is the context parameter itself. */
function isContext(node: TSESTree.Node, sourceCode: Readonly<TSESLint.SourceCode>): boolean {
  if (node.type !== AST_NODE_TYPES.Identifier) return false
  const definition = ASTUtils.findVariable(sourceCode.getScope(node), node)?.defs[0]
  return definition !== undefined && getContextParameter(definition.node) === definition.name
}

/** Whether the node is the variable `skip` of a destructured context parameter: `({ skip }) => skip()`. */
function isDestructuredSkip(node: TSESTree.Node, sourceCode: Readonly<TSESLint.SourceCode>): boolean {
  if (node.type !== AST_NODE_TYPES.Identifier) return false
  const definition = ASTUtils.findVariable(sourceCode.getScope(node), node)?.defs[0]
  if (!definition) return false
  const property = definition.name.parent
  if (property?.type !== AST_NODE_TYPES.Property || property.key.type !== AST_NODE_TYPES.Identifier) return false
  return property.key.name === 'skip' && getContextParameter(definition.node) === property.parent
}

/** Whether the call skips the running test through its context: `ctx.skip()`. */
export function isContextSkip({ callee }: TSESTree.CallExpression, sourceCode: Readonly<TSESLint.SourceCode>): boolean {
  if (callee.type !== AST_NODE_TYPES.MemberExpression) return isDestructuredSkip(callee, sourceCode)
  return getMemberName(callee) === 'skip' && isContext(callee.object, sourceCode)
}
