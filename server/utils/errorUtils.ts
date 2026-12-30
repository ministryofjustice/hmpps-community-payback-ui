import { SanitisedError } from '@ministryofjustice/hmpps-rest-client'
import { HTTPError } from 'superagent'
import type { Request, Response } from 'express'
import { ValidationErrors } from '../@types/user-defined'
import { ApiResponseIssue, ErrorResponse } from '../@types/shared'
import apiIssueMessage from './apiIssueMessages'

export type ErrorSummaryItem = {
  text: string
  href: string
  attributes: { [attr: string]: string }
}

export interface ErrorViewData<T> {
  errors: ValidationErrors<T>
  hasErrors: boolean
  errorSummary: Array<ErrorSummaryItem>
}

export const generateErrorSummary = <T>(validationErrors: ValidationErrors<T>): Array<ErrorSummaryItem> => {
  return Object.entries<{ text: string } | undefined>(validationErrors).flatMap(([k, validationError]) =>
    validationError
      ? [
          {
            text: validationError.text,
            href: `#${k}`,
            attributes: {
              [`data-cy-error-${k}`]: validationError.text,
            },
          },
        ]
      : [],
  )
}

export const generateErrorTextList = (errorMessages?: Array<string> | undefined) =>
  // strictNullChecks-todo -- From initial strictNullChecks audit
  errorMessages?.length > 0 ? errorMessages.map((error: string) => ({ text: error })) : undefined

/*
  The errors we get sometimes have the status in .status but also can the status on .responseStatus.
  As a result we need to handle both in the same way as an "any" type to prevent type errors where
  there's no overlap.
*/
export const getErrorStatus = (error: HTTPError | SanitisedError): number | undefined => {
  if ('status' in error) {
    return error.status
  }

  if ('responseStatus' in error) {
    return error.responseStatus
  }

  return undefined
}

export const errorHasStatus = (error: HTTPError | SanitisedError, status: number): boolean => {
  return getErrorStatus(error) === status
}

export const getApiIssueMessages = (issues: Array<ApiResponseIssue> = []): Array<string> => issues.map(apiIssueMessage)

export const hasConfirmedWarnings = (request: Request): boolean => request.body?.confirmWarnings === 'true'

// Issues the API returns with a successful update because the appointment is saved even though travel time wasn't added
export const postSaveWarningCodes = ['TRAVEL_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME', 'AUTOMATED_TRAVEL_TIME_FAILED']

export const flashPostSaveWarnings = (request: Request, issues: Array<ApiResponseIssue> = []): void => {
  const messages = getApiIssueMessages(issues.filter(issue => postSaveWarningCodes.includes(issue.code)))
  const uniqueMessages = [...new Set(messages)]

  if (uniqueMessages.length) {
    request.flash('warning', uniqueMessages)
  }
}

export const catchApiValidationErrorOrPropagate = (
  request: Request,
  response: Response,
  error: unknown,
  redirectPath: string,
  { warningCodesAsErrors = [] }: { warningCodesAsErrors?: Array<string> } = {},
): void => {
  if (error instanceof SanitisedError && error.responseStatus === 400 && error.data) {
    const { errors = [], warnings = [] } = error.data as ErrorResponse
    const isShownAsError = (warning: ApiResponseIssue) => warningCodesAsErrors.includes(warning.code)

    const errorMessages = getApiIssueMessages([...errors, ...warnings.filter(isShownAsError)])
    const warningMessages = getApiIssueMessages(warnings.filter(warning => !isShownAsError(warning)))

    if (errorMessages.length) {
      request.flash('error', errorMessages)
      return response.redirect(redirectPath)
    }

    if (warningMessages.length) {
      request.flash('warning', warningMessages)
      return response.redirect(redirectPath)
    }
  }

  throw error
}
