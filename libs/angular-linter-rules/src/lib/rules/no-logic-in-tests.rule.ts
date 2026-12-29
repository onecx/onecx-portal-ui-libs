import { TSESTree } from '@typescript-eslint/utils'
import { createRule } from '../utils/create-rule'
import { isInsideTest, isTestFile } from '../utils/test-file.utils'

type Options = []
type MessageIds = 'conditional' | 'loop'

export const noLogicInTests = createRule<Options, MessageIds>({
  name: 'no-logic-in-tests',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow conditionals and loops inside the callback of a test (`it` / `test`).',
    },
    schema: [],
    messages: {
      conditional:
        'Do not use a conditional in a test: write one test per case, or assert the expected value directly.',
      loop: 'Do not use a loop in a test: use `it.each`, or assert the whole collection at once.',
    },
  },
  defaultOptions: [],
  create(context) {
    if (!isTestFile(context.filename)) return {}

    const reportInsideTest = (messageId: MessageIds) => (node: TSESTree.Node) => {
      if (isInsideTest(node, context.sourceCode)) context.report({ node, messageId })
    }
    const conditional = reportInsideTest('conditional')
    const loop = reportInsideTest('loop')

    return {
      IfStatement: conditional,
      SwitchStatement: conditional,
      ConditionalExpression: conditional,
      ForStatement: loop,
      ForInStatement: loop,
      ForOfStatement: loop,
      WhileStatement: loop,
      DoWhileStatement: loop,
    }
  },
})
