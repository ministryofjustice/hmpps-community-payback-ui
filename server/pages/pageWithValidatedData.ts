import { ValidatedDataOrValidationErrors, ValidationErrors } from '../@types/user-defined'
import { ErrorViewData, generateErrorSummary } from '../utils/errorUtils'
import PageWithValidation from './pageWithValidation'

export type ValidatedDataOrErrorViewData<TBody, TValidated> =
  { hasErrors: false; data: TValidated } | (ErrorViewData<TBody> & { hasErrors: true })

/**
 * A page that, in addition to validating user input data and returning validation errors, returns the validated data
 * itself.
 *
 * This allows the type system to express the invariant of "if validation succeeded, then the fields whose presence it validates are present". This will be needed in order to turn on strictNullChecks. It also provides a logical place to turn user input strings into more domain-friendly types for callers to use (for example, returning a Temporal.PlainDate instead of an ISO date string).
 *
 * This class extends PageWithValidation so that existing pages can be migrated to use it without having to migrate all
 * their callers at the same time. Once all of the callers are calling `validate` instead of `validationErrors`, we
 * can rename this class to PageWithValidation and get rid of the existing class.
 *
 * When writing new pages with validation, extend this class instead of PageWithValidation.
 *
 * Subclasses must implement `validateImpl`.
 */
export default abstract class PageWithValidatedData<TBody, TValidated, TContext = unknown> extends PageWithValidation<
  TBody,
  TContext
> {
  static validateUsing<TBody, TValidated, TContext = unknown>(
    query: TBody,
    validateImpl: (query: TBody, additionalParams?: TContext) => ValidatedDataOrValidationErrors<TBody, TValidated>,
    additionalParams?: TContext,
  ): ValidatedDataOrErrorViewData<TBody, TValidated> {
    const result = validateImpl(query, additionalParams)
    if (result.hasErrors === false) {
      return result
    }
    return { hasErrors: true, errors: result.errors, errorSummary: generateErrorSummary(result.errors) }
  }

  validate(query: TBody, additionalParams?: TContext): ValidatedDataOrErrorViewData<TBody, TValidated> {
    return PageWithValidatedData.validateUsing(query, (q, a) => this.validateImpl(q, a), additionalParams)
  }

  /**
   * Our implementation of the method that PageWithValidation subclasses have to implement, derived from the result of
   * `validate()`.
   */
  protected getValidationErrors(query: TBody, additionalParams?: TContext): ValidationErrors<TBody> {
    const result = this.validateImpl(query, additionalParams)
    return result.hasErrors ? result.errors : {}
  }

  protected abstract validateImpl(
    query: TBody,
    additionalParams?: TContext,
  ): ValidatedDataOrValidationErrors<TBody, TValidated>
}
