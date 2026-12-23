export type DocumentTitleParams = {
  applicationName: string
  pageTitle?: string
  forceErrorInTitle?: boolean
  errorSummary?: Array<unknown>
  errorList?: Array<unknown>
}

/**
 * Builds the document `<title>`.
 *
 * Follows the [GOV.UK validation pattern](https://design-system.service.gov.uk/patterns/validation/) e.g. "Error: Page title - Service name".
 */
export function buildDocumentTitle({
  applicationName,
  pageTitle,
  forceErrorInTitle,
  errorSummary,
  errorList,
}: DocumentTitleParams): string {
  const title = pageTitle ? `${pageTitle} - ${applicationName}` : applicationName

  const hasError = Boolean(forceErrorInTitle) || Boolean(errorSummary?.length) || Boolean(errorList?.length)

  return hasError ? `Error: ${title}` : title
}
