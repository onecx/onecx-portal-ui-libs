import { AST_NODE_TYPES, type TSESLint, type TSESTree } from '@typescript-eslint/utils'

export type ClassNode = TSESTree.ClassDeclaration | TSESTree.ClassExpression

export interface ClassContext {
  readonly outer: ClassContext | undefined
  readonly isComponent: boolean
  readonly isEffect: boolean
  readonly injectedProps: ReadonlySet<string | undefined>
}

interface Dependency {
  readonly name: string
  readonly type: string
}

function propertyDependency(member: TSESTree.ClassElement): Dependency | undefined {
  if (member.type !== AST_NODE_TYPES.PropertyDefinition || member.key.type !== AST_NODE_TYPES.Identifier) return

  const value = member.value
  if (value?.type !== AST_NODE_TYPES.CallExpression) return
  // only a plain identifier has a name, so `di.inject(...)` does not match
  if ((value.callee as TSESTree.Identifier).name !== 'inject') return

  const [token] = value.arguments
  if (token?.type !== AST_NODE_TYPES.Identifier) return
  return { name: member.key.name, type: token.name }
}

function parameterDependency(param: TSESTree.Parameter): Dependency | undefined {
  if (param.type !== AST_NODE_TYPES.TSParameterProperty) return

  // a parameter with a default value has neither a name nor a type annotation here
  const { name, typeAnnotation } = param.parameter as TSESTree.Identifier
  const type = typeAnnotation?.typeAnnotation
  if (type?.type !== AST_NODE_TYPES.TSTypeReference) return

  return { name, type: (type.typeName as TSESTree.Identifier).name }
}

function memberDependencies(member: TSESTree.ClassElement): (Dependency | undefined)[] {
  const method = member as TSESTree.MethodDefinition
  if (method.kind === 'constructor') return method.value.params.map(parameterDependency)
  return [propertyDependency(member)]
}

function isComponentDecorator({ expression }: TSESTree.Decorator): boolean {
  if (expression.type !== AST_NODE_TYPES.CallExpression) return false
  return (expression.callee as TSESTree.Identifier).name === 'Component'
}

/** Keeps the context of the classes around the node which is linted. */
export function createClassTracker(sourceCode: Readonly<TSESLint.SourceCode>, isHttpType: (type: string) => boolean) {
  let current: ClassContext | undefined

  const isHttpDependency = (dependency: Dependency | undefined): dependency is Dependency =>
    !!dependency && isHttpType(dependency.type)

  const enter = (node: ClassNode): void => {
    const dependencies = node.body.body.flatMap(memberDependencies).filter(isHttpDependency)

    current = {
      outer: current,
      isComponent: current?.isComponent || !!node.decorators?.some(isComponentDecorator),
      isEffect: current?.isEffect || /\bcreateEffect\s*\(/.test(sourceCode.getText(node)),
      injectedProps: new Set(dependencies.map(({ name }) => name)),
    }
  }
  const exit = (): void => {
    current = current!.outer
  }

  return { enter, exit, current: (): ClassContext | undefined => current }
}
