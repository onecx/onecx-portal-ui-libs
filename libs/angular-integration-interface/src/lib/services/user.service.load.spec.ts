// No static import of the service: loading its module is the action under test.
describe('UserService module', () => {
  it('given the library, when the service module is loaded, then loading succeeds', async () => {
    await expect(import('./user.service')).resolves.toHaveProperty('UserService')
  })
})
