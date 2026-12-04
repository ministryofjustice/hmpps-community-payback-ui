import PageWithValidatedData from './pageWithValidatedData'
import { ValidatedDataOrValidationErrors } from '../@types/user-defined'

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

      testsOnly_getValidationErrorsResult(query: { foo?: string }) {
        return this.getValidationErrors(query)
      }
    }

    it('returns the errors from validateImpl', () => {
      const page = new TestPage()

      expect(page.testsOnly_getValidationErrorsResult({ foo: '' })).toEqual({ foo: { text: 'Enter foo' } })
      expect(page.testsOnly_getValidationErrorsResult({ foo: 'bar' })).toEqual({})
    })
  })
})
