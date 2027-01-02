import { AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'
import { createRule } from '../utils/create-rule'

type Options = []
type MessageIds = 'assignmentOutside'

function isSubscribeCall(node: TSESTree.CallExpression): boolean {
  return (
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    node.callee.property.type === AST_NODE_TYPES.Identifier &&
    node.callee.property.name === 'subscribe'
  )
}

type CallbackFunction = TSESTree.FunctionExpression | TSESTree.ArrowFunctionExpression

const observerCallbackNames = new Set(['next', 'error', 'complete'])

function isCallbackFunction(node: TSESTree.Node): node is CallbackFunction {
  return node.type === AST_NODE_TYPES.ArrowFunctionExpression || node.type === AST_NODE_TYPES.FunctionExpression
}

function isObserverCallbackName(key: TSESTree.PropertyName): boolean {
  return observerCallbackNames.has(
    key.type === AST_NODE_TYPES.Identifier ? key.name : String((key as TSESTree.Literal).value)
  )
}

function getObserverFunctions(observer: TSESTree.ObjectExpression): CallbackFunction[] {
  return observer.properties.flatMap((property) => {
    if (property.type !== AST_NODE_TYPES.Property || property.computed) return []
    return isObserverCallbackName(property.key) && isCallbackFunction(property.value) ? [property.value] : []
  })
}

function getCallbackFunctions(node: TSESTree.CallExpression): CallbackFunction[] {
  return node.arguments.flatMap((arg) => {
    if (arg.type === AST_NODE_TYPES.ObjectExpression) return getObserverFunctions(arg)
    return isCallbackFunction(arg) ? [arg] : []
  })
}

function isNode(value: unknown): value is TSESTree.Node {
  return typeof value === 'object' && value !== null && 'type' in value
}

type TypeWrapper =
  TSESTree.TSNonNullExpression | TSESTree.TSAsExpression | TSESTree.TSSatisfiesExpression | TSESTree.TSTypeAssertion

const typeWrappers = new Set([
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
])

function isTypeWrapper(node: TSESTree.Node): node is TypeWrapper {
  return typeWrappers.has(node.type)
}

type AssignmentTarget = TSESTree.Identifier | TSESTree.MemberExpression

// the patterns inside a destructuring, or the expression inside a TypeScript wrapper like `value!`.
// Other left sides, like a call, write no variable or property.
function getInnerPatterns(pattern: TSESTree.Node): TSESTree.Node[] {
  if (pattern.type === AST_NODE_TYPES.ArrayPattern) return pattern.elements.filter((element) => element !== null)
  if (pattern.type === AST_NODE_TYPES.ObjectPattern) {
    return pattern.properties.map((p) => (p.type === AST_NODE_TYPES.Property ? p.value : p.argument))
  }
  if (pattern.type === AST_NODE_TYPES.RestElement) return [pattern.argument]
  if (pattern.type === AST_NODE_TYPES.AssignmentPattern) return [pattern.left]
  if (isTypeWrapper(pattern)) return [pattern.expression]
  return []
}

// the variables and properties which are written if the given left side is assigned
function getAssignmentTargets(pattern: TSESTree.Node): AssignmentTarget[] {
  if (pattern.type === AST_NODE_TYPES.Identifier || pattern.type === AST_NODE_TYPES.MemberExpression) return [pattern]
  return getInnerPatterns(pattern).flatMap(getAssignmentTargets)
}

type RuleContext = Readonly<TSESLint.RuleContext<MessageIds, Options>>

// resolves the variable through the scopes, so declarations in nested blocks and functions count as local
function isDeclaredIn(context: RuleContext, callback: CallbackFunction, identifier: TSESTree.Identifier): boolean {
  let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(identifier)
  for (; scope; scope = scope.upper) {
    const variable = scope.set.get(identifier.name)
    if (variable) {
      return variable.defs.some(
        (def) => def.name.range[0] >= callback.range[0] && def.name.range[1] <= callback.range[1]
      )
    }
  }
  return false
}

const rootOf = (node: TSESTree.Expression): TSESTree.Expression => {
  if (node.type === AST_NODE_TYPES.MemberExpression) return rootOf(node.object)
  if (isTypeWrapper(node)) return rootOf(node.expression)
  return node
}

// reports each written target which does not belong to the callback
function checkTargets(context: RuleContext, callback: CallbackFunction, written: TSESTree.Node): void {
  for (const target of getAssignmentTargets(written)) {
    const root = rootOf(target)
    const isThis = root.type === AST_NODE_TYPES.ThisExpression
    // `arguments` is no declared variable, so writing to one of its entries is not reported
    const isOuter =
      root.type === AST_NODE_TYPES.Identifier && root.name !== 'arguments' && !isDeclaredIn(context, callback, root)
    if (isThis || isOuter) context.report({ node: target, messageId: 'assignmentOutside' })
  }
}

function getChildNodes(context: RuleContext, node: TSESTree.Node): TSESTree.Node[] {
  return (context.sourceCode.visitorKeys[node.type] ?? [])
    .flatMap((key): unknown[] => [node[key as keyof TSESTree.Node]].flat())
    .filter(isNode)
}

function checkNode(context: RuleContext, callback: CallbackFunction, node: TSESTree.Node): void {
  if (node.type === AST_NODE_TYPES.AssignmentExpression) {
    checkTargets(context, callback, node.left)
  } else if (node.type === AST_NODE_TYPES.UpdateExpression) {
    checkTargets(context, callback, node.argument)
  } else {
    getChildNodes(context, node).forEach((child) => checkNode(context, callback, child))
  }
}

const defaultAllowedFilePatterns = [/\.spec\.ts$/i, /\.test\.ts$/i, /\/testing\//i, /\/mocks\//i]

function isAllowedTestFile(filename: string): boolean {
  return defaultAllowedFilePatterns.some((re) => re.test(filename))
}

export const noSubscribeAssignment = createRule<Options, MessageIds>({
  name: 'no-subscribe-assignment',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Warn when assigning inside an Observable subscribe callback to variables declared outside the callback (including class members).',
    },
    schema: [],
    messages: {
      assignmentOutside:
        'Avoid assigning to outer-scope variables inside `subscribe`. Prefer `map/tap` + `async` pipe or return the value.',
    },
  },
  defaultOptions: [],
  create(context) {
    if (isAllowedTestFile(context.filename)) return {}

    return {
      CallExpression(node) {
        if (!isSubscribeCall(node)) return

        for (const callback of getCallbackFunctions(node)) {
          checkNode(context, callback, callback.body)
        }
      },
    }
  },
})
