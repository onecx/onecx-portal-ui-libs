import ts from 'typescript'
import { isTranslateServiceType } from './type-utils'

const LIBRARY = '/repo/node_modules/@ngx-translate/core/index.d.ts'
const WINDOWS_LIBRARY = 'C:\\repo\\node_modules\\@ngx-translate\\core\\index.d.ts'
const APP = '/repo/app.ts'

/** Type checks the files in memory and tells whether the type of their variable `subject` is a TranslateService. */
function checkSubject(files: Record<string, string>, reportedName = (name: string) => name) {
  const host = ts.createCompilerHost({})
  host.getSourceFile = (name, version) =>
    name in files ? ts.createSourceFile(reportedName(name), files[name], version) : undefined
  const names = Object.keys(files)
  const program = ts.createProgram(names, { noLib: true, types: [] }, host)
  const checker = program.getTypeChecker()
  const subjects = program
    .getSourceFiles()
    .flatMap((file) => file.statements.filter(ts.isVariableStatement))
    .flatMap((statement) => [...statement.declarationList.declarations])
    .filter((declaration) => declaration.name.getText() === 'subject')
  return isTranslateServiceType(checker, checker.getTypeAtLocation(subjects[0]))
}

const SERVICE = 'declare class TranslateService { instant(key: string): string }'

describe('isTranslateServiceType', () => {
  it('given the TranslateService of ngx-translate, when checked, then it is one', () => {
    expect(checkSubject({ [LIBRARY]: `${SERVICE}\ndeclare const subject: TranslateService` })).toBe(true)
  })

  it('given the library under a Windows path, when checked, then it is one', () => {
    const files = { [LIBRARY]: `${SERVICE}\ndeclare const subject: TranslateService` }

    expect(checkSubject(files, () => WINDOWS_LIBRARY)).toBe(true)
  })

  it('given a union alias TranslateService of the library, when checked, then it is one', () => {
    const alias = 'type TranslateService = { a: string } | { b: string }'

    expect(checkSubject({ [LIBRARY]: `${alias}\ndeclare const subject: TranslateService` })).toBe(true)
  })

  it('given a TranslateService augmented by the app, when checked, then it is still one', () => {
    const files = {
      [APP]: 'interface TranslateService { extra: string }',
      [LIBRARY]: 'interface TranslateService { instant(key: string): string }\ndeclare const subject: TranslateService',
    }

    expect(checkSubject(files)).toBe(true)
  })

  it('given a TranslateService declared by the app, when checked, then it is not one', () => {
    expect(checkSubject({ [APP]: `${SERVICE}\ndeclare const subject: TranslateService` })).toBe(false)
  })

  it('given another class of the library, when checked, then it is not one', () => {
    expect(checkSubject({ [LIBRARY]: 'declare class TranslateStore {}\ndeclare const subject: TranslateStore' })).toBe(
      false
    )
  })

  it('given a type without a symbol, when checked, then it is not one', () => {
    expect(checkSubject({ [LIBRARY]: 'declare const subject: string | number' })).toBe(false)
  })
})
