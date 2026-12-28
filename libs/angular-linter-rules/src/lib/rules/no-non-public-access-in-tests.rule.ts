import { AST_NODE_TYPES, ESLintUtils, ParserServicesWithTypeInformation, TSESTree } from '@typescript-eslint/utils'
import * as ts from 'typescript'
import { createRule } from '../utils/create-rule'
import {
  getHiddenMembers,
  hasForeignPrivateMember,
  hasNonPublicMember,
  isAccessible,
} from '../utils/member-visibility.utils'
import { isTestFile } from '../utils/test-file.utils'

type Options = []
type MessageIds = 'anyCast' | 'nonPublicMember' | 'exposingCast' | 'neverCast'
type Cast = TSESTree.TSAsExpression | TSESTree.TSTypeAssertion

function isCast(node: TSESTree.Node): node is Cast {
  return node.type === AST_NODE_TYPES.TSAsExpression || node.type === AST_NODE_TYPES.TSTypeAssertion
}

/** The expression `value` of a chain of casts like `value as unknown as Type`. */
function getOriginal({ expression }: Cast): TSESTree.Expression {
  return isCast(expression) ? getOriginal(expression) : expression
}

/** The problem of a cast: it makes a private or protected member of the original value accessible. */
function findCastProblem(services: ParserServicesWithTypeInformation, node: Cast) {
  const checker = services.program.getTypeChecker()
  const hidden = getHiddenMembers(checker, services.getTypeAtLocation(getOriginal(node)))
  const target = services.getTypeAtLocation(node)
  if (hidden.length && target.flags & ts.TypeFlags.Never) return { messageId: 'neverCast' as const }

  const name = hidden.find((member) => isAccessible(checker, target, member))
  return name === undefined ? undefined : { messageId: 'exposingCast' as const, data: { name } }
}

/** The names a key like `'name'`, or a constant with that type, can have. */
function getKeyNames(services: ParserServicesWithTypeInformation, key: TSESTree.Node): string[] {
  const type = services.getTypeAtLocation(key)
  const parts = type.isUnion() ? type.types : [type]
  return parts.filter((part) => part.isStringLiteral()).map((part) => part.value)
}

/** The private or protected member of an access like `object['name']`. */
function findBracketMember(
  services: ParserServicesWithTypeInformation,
  node: TSESTree.MemberExpression
): string | undefined {
  if (!node.computed) return undefined
  // a class may use its own members and inherited protected members, but not the private members of its base class
  const isForbidden = node.object.type === AST_NODE_TYPES.ThisExpression ? hasForeignPrivateMember : hasNonPublicMember
  const type = services.getTypeAtLocation(node.object)
  const checker = services.program.getTypeChecker()
  return getKeyNames(services, node.property).find((name) => isForbidden(checker, type, name))
}

export const noNonPublicAccessInTests = createRule<Options, MessageIds>({
  name: 'no-non-public-access-in-tests',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow `as any` and access to private or protected members in tests. Needs type information.',
    },
    schema: [],
    messages: {
      anyCast: 'Do not use `as any` in a test: use only the public API, and give test data its real type.',
      nonPublicMember: '`{{name}}` is private or protected: test it through the public API.',
      exposingCast:
        'This cast makes the private or protected member `{{name}}` accessible: test it through the public API.',
      neverCast:
        'Do not cast an object with private or protected members to `never`: it makes them accessible. Test it through the public API.',
    },
  },
  defaultOptions: [],
  create(context) {
    if (!isTestFile(context.filename)) return {}

    // throws when the file is linted without type information, so a wrong setup cannot pass unnoticed
    const services = ESLintUtils.getParserServices(context)

    const checkCast = (node: Cast) => {
      if (node.typeAnnotation.type === AST_NODE_TYPES.TSAnyKeyword) {
        context.report({ node, messageId: 'anyCast' })
        return
      }
      if (isCast(node.parent)) return // the outermost cast of a chain decides what is accessible
      const problem = findCastProblem(services, node)
      if (problem) context.report({ node, ...problem })
    }

    return {
      TSAsExpression: checkCast,
      TSTypeAssertion: checkCast,
      MemberExpression(node) {
        const name = findBracketMember(services, node)
        if (name === undefined) return
        context.report({ node: node.property, messageId: 'nonPublicMember', data: { name } })
      },
    }
  },
})
