import { AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

const testFilePattern = /\.(spec|test|harness)\.ts$/i
const testFunctions = new Set(['it', 'test', 'fit', 'xit', 'xtest'])
/** Members that return a test function when they are called (`it.each(table)(name, fn)`). */
const testFactories = new Set(['each', 'for', 'skipIf', 'runIf'])
const testModifiers = new Set(['only', 'skip', 'todo', 'concurrent', 'sequential', 'fails', 'failing'])

/** Whether the file is test code: a spec, or a harness with helpers and fakes for specs. */
export function isTestFile(filename: string): boolean {
  return testFilePattern.test(filename)
}

/** The value of a string literal or a template literal without expressions. */
export function getStaticString(node: TSESTree.Node): string | undefined {
  if (node.type === AST_NODE_TYPES.Literal && typeof node.value === 'string') return node.value
  if (node.type === AST_NODE_TYPES.TemplateLiteral && node.quasis.length === 1) {
    return node.quasis[0].value.cooked ?? undefined
  }
  return undefined
}

/** The name of the accessed member, for `object.name` and `object["name"]`. */
export function getMemberName(node: TSESTree.MemberExpression): string | undefined {
  if (node.computed) return getStaticString(node.property)
  return node.property.type === AST_NODE_TYPES.Identifier ? node.property.name : undefined
}

/** Whether the node is a table or condition call that returns a test function, e.g. `it.each(table)`. */
function isTestFactoryResult(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.CallExpression) return isTestFactory(node.callee)
  return node.type === AST_NODE_TYPES.TaggedTemplateExpression && isTestFactory(node.tag)
}

function isTestFactory(node: TSESTree.Node): boolean {
  if (node.type !== AST_NODE_TYPES.MemberExpression) return false
  return testFactories.has(getMemberName(node) ?? '') && isTestFunction(node.object)
}

/** Whether calling the node registers a test: `it`, `test.only`, `it.concurrent.each(table)`, ... */
function isTestFunction(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) return testFunctions.has(node.name)
  if (node.type === AST_NODE_TYPES.MemberExpression) {
    return testModifiers.has(getMemberName(node) ?? '') && isTestFunction(node.object)
  }
  return isTestFactoryResult(node)
}

export function isFunctionExpression(
  node: TSESTree.Node
): node is TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression {
  return node.type === AST_NODE_TYPES.ArrowFunctionExpression || node.type === AST_NODE_TYPES.FunctionExpression
}

/** The call that registers the test with this callback, directly or wrapped as in `it(name, fakeAsync(callback))`. */
export function getTestCall(node: TSESTree.Node): TSESTree.CallExpression | undefined {
  const call = node.parent
  if (call?.type !== AST_NODE_TYPES.CallExpression || call.callee === node) return undefined
  if (isTestFunction(call.callee)) return call.arguments[0] === node ? undefined : call
  return getTestCall(call)
}

/** Whether the function has a name and is passed to a test by that name: `it(name, callback)`. */
function isNamedTestCallback(node: TSESTree.Node, sourceCode: Readonly<TSESLint.SourceCode>): boolean {
  const owner = isFunctionExpression(node) ? node.parent : node
  return sourceCode
    .getDeclaredVariables(owner)
    .filter((variable) =>
      variable.defs.some(({ type, node: definition }) => definition === owner && type !== 'Parameter')
    )
    .flatMap((variable) => variable.references)
    .some(
      ({ identifier }) =>
        identifier.parent.type === AST_NODE_TYPES.CallExpression && getTestCall(identifier) === identifier.parent
    )
}

function isTestBody(node: TSESTree.Node, sourceCode: Readonly<TSESLint.SourceCode>): boolean {
  if (node.type === AST_NODE_TYPES.FunctionDeclaration) return isNamedTestCallback(node, sourceCode)
  if (!isFunctionExpression(node)) return false
  if (node.parent.type === AST_NODE_TYPES.VariableDeclarator) return isNamedTestCallback(node, sourceCode)
  return getTestCall(node) !== undefined
}

/** Whether the node is inside the callback of a test, including functions nested in that callback. */
export function isInsideTest(node: TSESTree.Node, sourceCode: Readonly<TSESLint.SourceCode>): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (isTestBody(current, sourceCode)) return true
  }
  return false
}
