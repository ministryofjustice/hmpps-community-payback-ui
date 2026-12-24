export type DocumentTitleParams = {
  applicationName: string
  pageTitle?: string
  forceErrorInTitle?: boolean
  errorSummary?: Array<unknown>
  errorList?: Array<unknown>
  pagination?: { pageNumber?: number; totalPages?: number }
}

function pageNumberSuffix(pagination: DocumentTitleParams['pagination']): string {
  if (pagination?.totalPages === undefined || pagination.totalPages <= 1) {
    return ''
  }

  return ` (Page ${pagination.pageNumber} of ${pagination.totalPages})`
}

/**
 * Builds the document `<title>`.
 *
 * Follows:
 *
 * - the [GOV.UK validation pattern](https://design-system.service.gov.uk/patterns/validation/) e.g. "Error: Page title - Service name"
 * - the [GOV.UK pagination pattern](https://design-system.service.gov.uk/components/pagination/) e.g. "Page title (page 1 of 4) - Service name"
 */
export function buildDocumentTitle({
  applicationName,
  pageTitle,
  forceErrorInTitle,
  errorSummary,
  errorList,
  pagination,
}: DocumentTitleParams): string {
  const title = pageTitle ? `${pageTitle}${pageNumberSuffix(pagination)} - ${applicationName}` : applicationName

  const hasError = Boolean(forceErrorInTitle) || Boolean(errorSummary?.length) || Boolean(errorList?.length)

  return hasError ? `Error: ${title}` : title
}
