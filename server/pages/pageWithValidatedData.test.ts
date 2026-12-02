import PageWithValidatedData, { ValidatedDataOrValidationErrors } from './pageWithValidatedData'

describe('PageWithValidatedData', () => {
  describe('validationErrors', () => {
    class TestPage extends PageWithValidatedData<{ foo?: string }, { foo: string }> {
      protected validateImpl(query: {
        foo?: string
      }): ValidatedDataOrValidationErrors<{ foo?: string }, { foo: string }> {
        return query.foo
          ? { hasErrors: false, data: { foo: query.foo } }
          : { hasErrors: true, errors: { foo: { text: 'Enter foo' } } }
      }
    }

    it('returns the errors from validateImpl', () => {
      const page = new TestPage()

      expect(page.validationErrors({ foo: '' }).errors).toEqual({ foo: { text: 'Enter foo' } })
      expect(page.validationErrors({ foo: 'bar' }).errors).toEqual({})
    })
  })
})
