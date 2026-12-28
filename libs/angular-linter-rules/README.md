# @onecx/angular-linter-rules

`@onecx/angular-linter-rules` is an ESLint plugin that provides opinionated Angular rules to ensure code quality and consistency across Angular projects within the OneCX ecosystem.
More information about the library can be found [here](https://onecx.github.io/docs/documentation/current/onecx-portal-ui-libs/libraries/angular-linter-rules.html)

## Installation

```bash
npm install @onecx/angular-linter-rules
```

## Rules

The config `recommended` enables these rules as warnings:

- `no-subscribe-assignment` - reports assignments inside a `subscribe` callback to variables declared outside of it (including class members). Test files are skipped.
- `no-translate-instant` - reports `TranslateService.instant(...)` outside of tests.
- `prefer-translate-params` - reports translated strings that are concatenated instead of using translation parameters. Test files are skipped.

The config `testing` enables these rules as errors. They only check test files (`*.spec.ts`, `*.test.ts`), work with the Jest and Vitest globals, and are not part of `recommended`:

- `no-focused-or-skipped-tests` - reports `only`, `skip` and `todo` on `it`, `test`, `describe` and `suite`, and calls of `fit`, `xit`, `xtest`, `fdescribe` and `xdescribe`. Conditional skipping (`skipIf`, `runIf`) is allowed.
- `no-logic-in-tests` - reports `if`, `switch`, loop statements and conditional expressions inside the callback of a test, including functions nested in it. `it.each`, `describe` bodies, hooks and helper functions outside of the test are allowed. Array methods such as `forEach` are not reported.
- `no-non-public-access-in-tests` - reports `as any`, bracket access to a private or protected member (`service['cache']`), and a cast through `unknown` to a type that makes such a member accessible. Bracket access to records, dictionaries and `process.env['X']`, and casts such as `stub as unknown as Service`, are allowed. This rule needs type information (`parserOptions.projectService`) and fails without it.

## Additional Commands

- `npx nx run angular-linter-rules:build` - Builds the library and outputs the result to the `dist` folder.
- `npx nx run angular-linter-rules:test` - Runs the unit tests for the library.
- `npx nx run angular-linter-rules:lint` - Lints the library's codebase.
- `npx nx run angular-linter-rules:release` - Releases a new version of the library to npm, following semantic versioning guidelines.
