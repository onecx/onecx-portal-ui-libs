/** A fake in a harness file, for the specs of the rules. Its private member has the name of a public member of `URL`. */
export class FakeUrl {
  private readonly href = '/'

  read(): string {
    return this.href
  }
}
