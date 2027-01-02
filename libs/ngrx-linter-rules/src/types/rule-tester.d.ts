declare module '@typescript-eslint/rule-tester' {
  export * from '@typescript-eslint/rule-tester/dist/index'
}

// `RuleTesterConfig` extends a type of this subpath export, which `moduleResolution: node10` does not resolve.
declare module '@typescript-eslint/utils/ts-eslint' {
  export * from '@typescript-eslint/utils/dist/ts-eslint'
}
