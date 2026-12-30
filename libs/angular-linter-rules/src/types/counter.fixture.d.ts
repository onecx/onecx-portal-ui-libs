/** The class under test in the specs of the rules: it is declared here because its members must not come from a test file. */
export declare class Counter {
  private static instances: number
  private count: number
  protected step: number
  constructor(start: number)
  value: number
  private reset(): void
}
