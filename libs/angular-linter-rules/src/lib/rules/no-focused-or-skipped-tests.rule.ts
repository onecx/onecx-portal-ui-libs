import { AST_NODE_TYPES, TSESTree } from '@typescript-eslint/utils'
import { createRule } from '../utils/create-rule'
import { getMemberName, isTestFile } from '../utils/test-file.utils'

type Options = []
type MessageIds = 'focusedOrSkipped'

const testGlobals = new Set(['it', 'test', 'describe', 'suite'])
const forbiddenModifiers = new Set(['only', 'skip', 'todo'])
const forbiddenAliases = new Set(['fit', 'xit', 'xtest', 'fdescribe', 'xdescribe'])

/** Whether the node is a test global or one of its members: `it`, `it.concurrent`, `describe.each(table)`, ... */
function isTestGlobalChain(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) return testGlobals.has(node.name)
  if (node.type === AST_NODE_TYPES.MemberExpression) return isTestGlobalChain(node.object)
  return node.type === AST_NODE_TYPES.CallExpression && isTestGlobalChain(node.callee)
}

/** Whether the identifier is called, directly or as a table test: `fit(...)`, `fit.each(table)(...)`. */
function isCalled(node: TSESTree.Identifier): boolean {
  const parent = node.parent
  if (parent.type === AST_NODE_TYPES.CallExpression) return parent.callee === node
  return parent.type === AST_NODE_TYPES.MemberExpression && parent.object === node && getMemberName(parent) === 'each'
}

export const noFocusedOrSkippedTests = createRule<Options, MessageIds>({
  name: 'no-focused-or-skipped-tests',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow focused, skipped and todo tests (`only`, `skip`, `todo`, `fit`, `xit`, `fdescribe`, ...).',
    },
    schema: [],
    messages: {
      focusedOrSkipped:
        'Do not commit `{{name}}`: it keeps tests from running. Run every test, and remove a test that is not needed.',
    },
  },
  defaultOptions: [],
  create(context) {
    if (!isTestFile(context.filename)) return {}

    return {
      MemberExpression(node) {
        const name = getMemberName(node)
        if (!name || !forbiddenModifiers.has(name) || !isTestGlobalChain(node.object)) return
        context.report({ node: node.property, messageId: 'focusedOrSkipped', data: { name } })
      },
      Identifier(node) {
        if (!forbiddenAliases.has(node.name) || !isCalled(node)) return
        context.report({ node, messageId: 'focusedOrSkipped', data: { name: node.name } })
      },
    }
  },
})
