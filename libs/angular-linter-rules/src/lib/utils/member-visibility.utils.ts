import * as ts from 'typescript'
import { isTestFile } from './test-file.utils'

function hasModifier(symbol: ts.Symbol, modifiers: ts.ModifierFlags): boolean {
  return (symbol.getDeclarations() ?? []).some(
    (declaration) => (ts.getCombinedModifierFlags(declaration) & modifiers) !== 0
  )
}

function isPrivate(symbol: ts.Symbol): boolean {
  return hasModifier(symbol, ts.ModifierFlags.Private)
}

function isNonPublic(symbol: ts.Symbol): boolean {
  return hasModifier(symbol, ts.ModifierFlags.Private | ts.ModifierFlags.Protected)
}

function isDeclaredInTestFile(symbol: ts.Symbol): boolean {
  return (symbol.getDeclarations() ?? []).every((declaration) => isTestFile(declaration.getSourceFile().fileName))
}

/** The type itself, or the parts of a union or intersection. */
function getParts(checker: ts.TypeChecker, type: ts.Type): ts.Type[] {
  const apparentType = checker.getApparentType(type)
  if (!apparentType.isUnionOrIntersection()) return [apparentType]
  return apparentType.types.flatMap((part) => getParts(checker, part))
}

/** Whether `name` is a private or protected member of the type, or of one part of a union or intersection. */
export function hasNonPublicMember(checker: ts.TypeChecker, type: ts.Type, name: string): boolean {
  return getParts(checker, type).some((part) => {
    const member = checker.getPropertyOfType(part, name)
    return member !== undefined && isNonPublic(member)
  })
}

/** Whether `name` is a private member of a class that is declared outside of the test files, e.g. of the unit under test. */
export function hasForeignPrivateMember(checker: ts.TypeChecker, type: ts.Type, name: string): boolean {
  return getParts(checker, type).some((part) => {
    const member = checker.getPropertyOfType(part, name)
    return member !== undefined && isPrivate(member) && !isDeclaredInTestFile(member)
  })
}

/** The private and protected members of the type. Members declared only in test files belong to a fake, so they are left out. */
export function getHiddenMembers(checker: ts.TypeChecker, type: ts.Type): string[] {
  return getParts(checker, type)
    .flatMap((part) => checker.getPropertiesOfType(part))
    .filter((member) => isNonPublic(member) && !isDeclaredInTestFile(member))
    .map((member) => member.getName())
}

/** Whether the type allows access to `name`, as a public member or through a string index signature. */
export function isAccessible(checker: ts.TypeChecker, type: ts.Type, name: string): boolean {
  return getParts(checker, type).some((part) => {
    const member = checker.getPropertyOfType(part, name)
    if (member) return !isNonPublic(member)
    return checker.getIndexInfoOfType(part, ts.IndexKind.String) !== undefined
  })
}
