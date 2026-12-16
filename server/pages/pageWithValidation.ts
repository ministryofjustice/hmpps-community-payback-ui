import { ValidationErrors } from '../@types/user-defined'
import { ErrorViewData, generateErrorSummary } from '../utils/errorUtils'

/**
 * A page that validates its contents.
 *
 * @remarks **If writing new pages with validation, subclass PageWithValidatedData instead.**
 */
export default abstract class PageWithValidation<TBody, TContext = unknown> {
  static validate<TBody, TContext = unknown>(
    query: TBody,
    getValidationErrors: (query: TBody, additionalParams?: TContext) => ValidationErrors<TBody>,
    additionalParams?: TContext,
  ): ErrorViewData<TBody> {
    const errors = getValidationErrors(query, additionalParams)

    const errorSummary = generateErrorSummary(errors)

    return { errors, hasErrors: Object.keys(errors).length > 0, errorSummary }
  }

  validationErrors(query: TBody, additionalParams?: TContext): ErrorViewData<TBody> {
    return PageWithValidation.validate(query, (q, a) => this.getValidationErrors(q, a), additionalParams)
  }

  protected abstract getValidationErrors(query: TBody, additionalParams?: TContext): ValidationErrors<TBody>
}
