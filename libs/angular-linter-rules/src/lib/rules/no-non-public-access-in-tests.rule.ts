import { AST_NODE_TYPES, ESLintUtils, TSESTree } from '@typescript-eslint/utils'
import { createRule } from '../utils/create-rule'
import { findExposedMember, hasNonPublicMember } from '../utils/member-visibility.utils'
import { getStaticString, isTestFile } from '../utils/test-file.utils'

type Options = []
type MessageIds = 'anyCast' | 'nonPublicMember' | 'exposingCast'
type Cast = TSESTree.TSAsExpression | TSESTree.TSTypeAssertion

function isCast(node: TSESTree.Node): node is Cast {
  return node.type === AST_NODE_TYPES.TSAsExpression || node.type === AST_NODE_TYPES.TSTypeAssertion
}

/** The expression `value` of a cast like `value as unknown as Type`. */
function getExpressionCastToUnknown({ expression }: Cast): TSESTree.Expression | undefined {
  if (!isCast(expression) || expression.typeAnnotation.type !== AST_NODE_TYPES.TSUnknownKeyword) return undefined
  return expression.expression
}

/** The member name of an access like `object['name']`; `this['name']` stays inside the class, so it is ignored. */
function getBracketName(node: TSESTree.MemberExpression): string | undefined {
  if (!node.computed || node.object.type === AST_NODE_TYPES.ThisExpression) return undefined
  return getStaticString(node.property)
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
    },
  },
  defaultOptions: [],
  create(context) {
    if (!isTestFile(context.filename)) return {}

    // throws when the file is linted without type information, so a wrong setup cannot pass unnoticed
    const services = ESLintUtils.getParserServices(context)
    const checker = services.program.getTypeChecker()

    const checkCast = (node: Cast) => {
      if (node.typeAnnotation.type === AST_NODE_TYPES.TSAnyKeyword) {
        context.report({ node, messageId: 'anyCast' })
        return
      }
      const original = getExpressionCastToUnknown(node)
      if (!original) return

      const source = services.getTypeAtLocation(original)
      const name = findExposedMember(checker, source, services.getTypeAtLocation(node))
      if (name) context.report({ node, messageId: 'exposingCast', data: { name } })
    }

    return {
      TSAsExpression: checkCast,
      TSTypeAssertion: checkCast,
      MemberExpression(node) {
        const name = getBracketName(node)
        if (name === undefined || !hasNonPublicMember(checker, services.getTypeAtLocation(node.object), name)) return
        context.report({ node: node.property, messageId: 'nonPublicMember', data: { name } })
      },
    }
  },
})
