# @onecx/angular-linter-rules

`@onecx/angular-linter-rules` is an ESLint plugin that provides opinionated Angular rules to ensure code quality and consistency across Angular projects within the OneCX ecosystem.
More information about the library can be found [here](https://onecx.github.io/docs/documentation/current/onecx-portal-ui-libs/libraries/angular-linter-rules.html)

## Installation

```bash
npm install @onecx/angular-linter-rules
```

## Rules

The config `recommended` enables these rules as warnings:

- `no-subscribe-assignment` - reports assignments inside a `subscribe` callback to variables, or properties of objects, declared outside of it (including class members). Test files are skipped.
- `no-translate-instant` - reports `TranslateService.instant(...)` outside of tests.
- `prefer-translate-params` - reports translated strings that are concatenated instead of using translation parameters. Test files are skipped.

The config `testing` enables these rules as errors. They only check test files (`*.spec.ts`, `*.test.ts` and, for test helpers, `*.harness.ts`), work with the Jest and Vitest globals, and are not part of `recommended`:

- `no-focused-or-skipped-tests` - reports tests that are focused, always skipped or expected to fail:
  - `only`, `skip`, `todo`, `fails` and `failing` on `it`, `test`, `describe` and `suite`, also as an option (`it(name, { skip: true }, fn)`)
  - calls of the test runner functions `fit`, `xit`, `xtest`, `fdescribe` and `xdescribe`
  - `it.skipIf(true)`, `it.runIf(false)` and `ctx.skip()`; a real condition, such as `it.skipIf(isWindows)`, is allowed
- `no-logic-in-tests` - reports `if`, `switch`, loop statements and conditional expressions inside the callback of a test, including functions nested in it and a named function of the same file that is passed directly as the callback (`it(name, body)`, but not `it(name, fakeAsync(body))`). `it.each`, `describe` bodies, hooks and helper functions outside of the test are allowed.
- `no-non-public-access-in-tests` - needs type information (`parserOptions.projectService`) and fails without it. It reports:
  - `as any`
  - bracket access to a private or protected member (`service['cache']`), also with a constant as the key
  - `this['cache']` in a subclass, if `cache` is a private member of a base class that is declared outside of the test files
  - a cast that makes such a member accessible (`service as unknown as { cache: Cache }`, `service as unknown as Record<string, unknown>`, `service as never`)

  Bracket access to records, dictionaries and `process.env['X']` is allowed, and so are casts of stubs and of fake classes that are declared in a test file (`fake as unknown as Service`).

### What the rules for test files do not find

A test without findings can still break the rules. These cases are not reported:

- `no-focused-or-skipped-tests` and `no-logic-in-tests` recognize the test functions by name. They do not follow other names: `import { it as spec }`, `const spec = it`, `const spec = it.extend(...)`, `import * as vitest`.
- `no-focused-or-skipped-tests` does not report `ctx.skip()` in hooks.
- `no-logic-in-tests` does not report array methods such as `forEach`, the operators `&&`, `||` and `??`, `try`/`catch`, or logic in a helper function that the test calls.
- `no-non-public-access-in-tests` does not report access through a variable of type `any` or `unknown` (`const s: any = service`), because the original type is no longer known there.
- `no-non-public-access-in-tests` does not report a subclass in a test file that uses or publishes protected members of its base class (`override step = 5`).
- Indirect routes are not found in general, for example `Reflect.get`, access through the prototype, an alias of `any`, a generic helper function, or a skip option or condition that is kept in a variable.

One case is reported although it is harmless: a fake class with private members that is declared in another kind of file, when it is cast to a type with public members of the same names. Declare the fake in a test file (a `*.harness.ts` file for a shared fake), or give it no private members.

## Additional Commands

- `npx nx run angular-linter-rules:build` - Builds the library and outputs the result to the `dist` folder.
- `npx nx run angular-linter-rules:test` - Runs the unit tests for the library.
- `npx nx run angular-linter-rules:lint` - Lints the library's codebase.
- `npx nx run angular-linter-rules:release` - Releases a new version of the library to npm, following semantic versioning guidelines.
