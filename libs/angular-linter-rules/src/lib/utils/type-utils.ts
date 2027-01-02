import type ts from 'typescript'

export function isTranslateServiceType(typeChecker: ts.TypeChecker, type: ts.Type): boolean {
  const symbol = type.getSymbol() ?? type.aliasSymbol
  if (!symbol) return false

  const name = symbol.getName()
  if (name !== 'TranslateService') return false

  return Boolean(symbol.getDeclarations()?.some(isDeclaredInNgxTranslate))
}

function isDeclaredInNgxTranslate(declaration: ts.Declaration): boolean {
  const sourceFileName = declaration.getSourceFile().fileName
  return sourceFileName.includes('/@ngx-translate/core/') || sourceFileName.includes('\\@ngx-translate\\core\\')
}
