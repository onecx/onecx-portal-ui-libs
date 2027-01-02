import { AST_NODE_TYPES, ESLintUtils, type TSESTree } from '@typescript-eslint/utils'
import { createClassTracker, type ClassContext } from '../utils/class-tracker'

const createRule = ESLintUtils.RuleCreator(() => 'https://onecx.github.io/')

type Options = []
type MessageIds = 'httpCallsOnlyInEffects'

// test files may call HTTP clients, and generated clients are the HTTP calls themselves
const ignoredFilePatterns = [/\.spec\.ts$/i, /\.test\.ts$/i, /\/testing\//i, /\/mocks\//i, /\/generated\//i]

const httpClientMethods = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'request'])

// OpenAPI / generated clients often use arbitrary method names like `getUser`.
const httpLikeMethodName = /^(get|post|put|patch|delete)([A-Z_]|$)/

// only HttpClient and generated OpenAPI clients perform HTTP calls; other injected services (Injector, TranslateService, ...) do not
const httpServiceTypeNames = [/HttpClient$/, /(ApiService|ControllerService|Api)$/i]

function isGeneratedImport(statement: TSESTree.ProgramStatement): statement is TSESTree.ImportDeclaration {
  return statement.type === AST_NODE_TYPES.ImportDeclaration && /\/generated\//i.test(statement.source.value)
}

function collectGeneratedImportNames(program: TSESTree.Program): Set<string> {
  const specifiers = program.body.filter(isGeneratedImport).flatMap((statement) => statement.specifiers)
  const named = specifiers.filter((specifier) => specifier.type !== AST_NODE_TYPES.ImportNamespaceSpecifier)
  return new Set(named.map((specifier) => specifier.local.name))
}

function thisPropertyName(node: TSESTree.Expression): string | undefined {
  if (node.type !== AST_NODE_TYPES.MemberExpression) return undefined
  if (node.object.type !== AST_NODE_TYPES.ThisExpression) return undefined
  return node.property.type === AST_NODE_TYPES.Identifier ? node.property.name : undefined
}

interface MethodCall {
  readonly receiver: TSESTree.Expression
  /** Undefined for a computed call like `client['get']()`. */
  readonly method: string | undefined
}

function isHttpCall(
  { receiver, method }: MethodCall,
  { injectedProps }: ClassContext,
  generatedImportNames: ReadonlySet<string>
): boolean {
  const thisProperty = thisPropertyName(receiver)
  const isHttpClientProperty = /^http$|HttpClient$/i.test(String(thisProperty))
  if (isHttpClientProperty && httpClientMethods.has(String(method))) return true

  const name = receiver.type === AST_NODE_TYPES.Identifier ? receiver.name : thisProperty
  if (!injectedProps.has(name)) return false

  if (generatedImportNames.has(String(name))) return true

  return !!method && (httpLikeMethodName.test(method) || /ApiService$/i.test(String(name)))
}

export const httpCallsOnlyInEffects = createRule<Options, MessageIds>({
  name: 'http-calls-only-in-effects',
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce that HTTP calls are performed in NgRx effects and not in Angular components.',
    },
    schema: [],
    messages: {
      httpCallsOnlyInEffects: 'Perform HTTP calls in NgRx effects (classes using createEffect), not in components.',
    },
  },
  defaultOptions: [],
  create(context) {
    if (ignoredFilePatterns.some((pattern) => pattern.test(context.filename))) return {}

    const generatedImportNames = collectGeneratedImportNames(context.sourceCode.ast)
    const classes = createClassTracker(
      context.sourceCode,
      (type) => httpServiceTypeNames.some((pattern) => pattern.test(type)) || generatedImportNames.has(type)
    )

    return {
      ClassDeclaration: classes.enter,
      'ClassDeclaration:exit': classes.exit,
      ClassExpression: classes.enter,
      'ClassExpression:exit': classes.exit,
      CallExpression(node) {
        const current = classes.current()
        if (!current?.isComponent || current.isEffect) return

        const { callee } = node
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return

        const method = callee.property.type === AST_NODE_TYPES.Identifier ? callee.property.name : undefined
        const call = { receiver: callee.object, method }
        if (isHttpCall(call, current, generatedImportNames)) {
          context.report({ node, messageId: 'httpCallsOnlyInEffects' })
        }
      },
    }
  },
})
