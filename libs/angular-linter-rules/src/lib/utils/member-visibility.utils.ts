import * as ts from 'typescript'

const nonPublic = ts.ModifierFlags.Private | ts.ModifierFlags.Protected

function isNonPublic(symbol: ts.Symbol): boolean {
  return (symbol.getDeclarations() ?? []).some(
    (declaration) => (ts.getCombinedModifierFlags(declaration) & nonPublic) !== 0
  )
}

/** Whether `name` is a private or protected member of the type, or of one part of a union or intersection. */
export function hasNonPublicMember(checker: ts.TypeChecker, type: ts.Type, name: string): boolean {
  const apparentType = checker.getApparentType(type)
  if (apparentType.isUnionOrIntersection()) {
    return apparentType.types.some((part) => hasNonPublicMember(checker, part, name))
  }
  const member = checker.getPropertyOfType(apparentType, name)
  return member !== undefined && isNonPublic(member)
}

/** The first public member of `target` that is private or protected in `source`. */
export function findExposedMember(checker: ts.TypeChecker, source: ts.Type, target: ts.Type): string | undefined {
  return checker
    .getPropertiesOfType(target)
    .filter((member) => !isNonPublic(member))
    .map((member) => member.getName())
    .find((name) => hasNonPublicMember(checker, source, name))
}
