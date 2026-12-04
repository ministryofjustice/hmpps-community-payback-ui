import { ValidationErrors } from '../@types/user-defined'
import { ErrorViewData, generateErrorSummary } from '../utils/errorUtils'

export default abstract class PageWithValidation<TBody, TContext = unknown> {
  static validate<TBody, TContext = unknown>(
    query: TBody,
    getValidationErrors: (query: TBody, additionalParams?: TContext) => ValidationErrors<TBody>,
    additionalParams?: TContext,
  ): ErrorViewData<TBody> {
    const errors = getValidationErrors(query, additionalParams)

    // strictNullChecks-todo -- From initial strictNullChecks audit
    const errorSummary = generateErrorSummary(errors)

    return { errors, hasErrors: Object.keys(errors).length > 0, errorSummary }
  }

  validationErrors(query: TBody, additionalParams?: TContext): ErrorViewData<TBody> {
    return PageWithValidation.validate(query, (q, a) => this.getValidationErrors(q, a), additionalParams)
  }

  protected abstract getValidationErrors(query: TBody, additionalParams?: TContext): ValidationErrors<TBody>
}
