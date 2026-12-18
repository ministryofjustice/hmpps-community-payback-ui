import PageWithValidatedData from './pageWithValidatedData'
import { ValidatedDataOrValidationErrors } from '../@types/user-defined'

describe('PageWithValidatedData', () => {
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

  describe('validate', () => {
    describe('when there are errors', () => {
      it('returns hasErrors true with the errors from validateImpl and an error summary', () => {
        const page = new TestPage()

        expect(page.validate({ foo: '' })).toEqual({
          hasErrors: true,
          errorSummary: [
            {
              attributes: {
                'data-cy-error-foo': 'Enter foo',
              },
              href: '#foo',
              text: 'Enter foo',
            },
          ],
          errors: {
            foo: {
              text: 'Enter foo',
            },
          },
        })
      })
    })

    describe('when there are no errors', () => {
      it('returns hasErrors false with the validated data from validateImpl', () => {
        const page = new TestPage()

        expect(page.validate({ foo: 'bar' })).toEqual({
          hasErrors: false,
          data: {
            foo: 'bar',
          },
        })
      })
    })
  })

  describe('validationErrors', () => {
    it('returns the errors from validateImpl', () => {
      const page = new TestPage()

      expect(page.testsOnly_getValidationErrorsResult({ foo: '' })).toEqual({ foo: { text: 'Enter foo' } })
      expect(page.testsOnly_getValidationErrorsResult({ foo: 'bar' })).toEqual({})
    })
  })
})
