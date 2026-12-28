import { ASTUtils, AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'
import { getConstantTruthiness } from '../utils/constant.utils'
import { createRule } from '../utils/create-rule'
import { isContextSkip } from '../utils/test-context.utils'
import { getMemberName, getStaticString, isTestFile } from '../utils/test-file.utils'

type Options = []
type MessageIds = 'focusedOrSkipped' | 'expectedFailure'
type SourceCode = Readonly<TSESLint.SourceCode>

const testGlobals = new Set(['it', 'test', 'describe', 'suite'])
const forbiddenAliases = new Set(['fit', 'xit', 'xtest', 'fdescribe', 'xdescribe'])
const testRunners = new Set<unknown>(['vitest', '@jest/globals'])
/** The modifiers and options that must not be committed, with the message for each of them. */
const forbiddenModifiers = new Map<string | undefined, MessageIds>([
  ['only', 'focusedOrSkipped'],
  ['skip', 'focusedOrSkipped'],
  ['todo', 'focusedOrSkipped'],
  ['fails', 'expectedFailure'],
  ['failing', 'expectedFailure'],
])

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

/** Whether the name comes from the test runner: as a global, or imported from it. */
function isFromTestRunner(node: TSESTree.Identifier, sourceCode: SourceCode): boolean {
  const definition = ASTUtils.findVariable(sourceCode.getScope(node), node)?.defs[0]
  if (!definition) return true
  return definition.parent?.type === AST_NODE_TYPES.ImportDeclaration && testRunners.has(definition.parent.source.value)
}

/** The conditional modifier of a call whose constant condition always skips: `it.skipIf(true)`, `it.runIf(false)`. */
function findConstantSkip({ callee, arguments: [condition] }: TSESTree.CallExpression): string | undefined {
  if (callee.type !== AST_NODE_TYPES.MemberExpression || !condition || !isTestGlobalChain(callee.object))
    return undefined
  const name = getMemberName(callee)
  const truthiness = getConstantTruthiness(condition)
  return (name === 'skipIf' && truthiness === true) || (name === 'runIf' && truthiness === false) ? name : undefined
}

/** The option that is switched on by a constant: `skip: true`. */
function getEnabledOption(node: TSESTree.ObjectLiteralElement): string | undefined {
  if (node.type !== AST_NODE_TYPES.Property || !getConstantTruthiness(node.value)) return undefined
  return !node.computed && node.key.type === AST_NODE_TYPES.Identifier ? node.key.name : getStaticString(node.key)
}

/** The switched on options of a test: `it(name, { skip: true }, callback)`. */
function getEnabledOptions({ callee, arguments: [, ...options] }: TSESTree.CallExpression) {
  if (!isTestGlobalChain(callee)) return []
  return options
    .filter((argument) => argument.type === AST_NODE_TYPES.ObjectExpression)
    .flatMap((argument) => argument.properties)
    .map((node) => ({ node, name: getEnabledOption(node) }))
}

/** Whether the call always skips the running test: `ctx.skip()`, but not `ctx.skip(condition)`. */
function isUnconditionalContextSkip(node: TSESTree.CallExpression, sourceCode: SourceCode): boolean {
  const [condition] = node.arguments
  return isContextSkip(node, sourceCode) && (!condition || getConstantTruthiness(condition) === true)
}

export const noFocusedOrSkippedTests = createRule<Options, MessageIds>({
  name: 'no-focused-or-skipped-tests',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow focused and skipped tests, and tests that are expected to fail (`only`, `skip`, `todo`, `fit`, `xit`, `fails`, ...).',
    },
    schema: [],
    messages: {
      focusedOrSkipped:
        'Do not commit `{{name}}`: it keeps tests from running. Run every test, and remove a test that is not needed.',
      expectedFailure:
        'Do not commit `{{name}}`: the test passes because the code is wrong. Fix the code, or keep the test failing.',
    },
  },
  defaultOptions: [],
  create(context) {
    if (!isTestFile(context.filename)) return {}

    const { sourceCode } = context
    const report = (node: TSESTree.Node, name: string | undefined) => {
      const messageId = forbiddenModifiers.get(name)
      if (name && messageId) context.report({ node, messageId, data: { name } })
    }

    return {
      MemberExpression(node) {
        if (isTestGlobalChain(node.object)) report(node.property, getMemberName(node))
      },
      Identifier(node) {
        if (!forbiddenAliases.has(node.name) || !isCalled(node) || !isFromTestRunner(node, sourceCode)) return
        context.report({ node, messageId: 'focusedOrSkipped', data: { name: node.name } })
      },
      CallExpression(node) {
        getEnabledOptions(node).forEach((option) => report(option.node, option.name))
        if (isUnconditionalContextSkip(node, sourceCode)) report(node.callee, 'skip')
        const name = findConstantSkip(node)
        if (name) context.report({ node: node.callee, messageId: 'focusedOrSkipped', data: { name } })
      },
    }
  },
})
