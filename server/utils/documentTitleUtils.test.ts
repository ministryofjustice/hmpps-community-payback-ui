import { buildDocumentTitle } from './documentTitleUtils'

describe('buildDocumentTitle', () => {
  const applicationName = 'Service name'

  it('returns the application name when there is no page title', () => {
    expect(buildDocumentTitle({ applicationName })).toEqual('Service name')
  })

  it('returns the page title followed by the application name', () => {
    expect(buildDocumentTitle({ applicationName, pageTitle: 'Search' })).toEqual('Search - Service name')
  })

  it('includes the page number when there are multiple pages', () => {
    expect(
      buildDocumentTitle({ applicationName, pageTitle: 'Search', pagination: { pageNumber: 2, totalPages: 3 } }),
    ).toEqual('Search (Page 2 of 3) - Service name')
  })

  it.each([
    ['there is only one page', { pageNumber: 1, totalPages: 1 }],
    ['the pagination values are not set', { pageNumber: undefined, totalPages: undefined }],
  ])('omits the page number when %s', (_, pagination) => {
    expect(buildDocumentTitle({ applicationName, pageTitle: 'Search', pagination })).toEqual('Search - Service name')
  })

  it('includes both the error prefix and the page number', () => {
    expect(
      buildDocumentTitle({
        applicationName,
        pageTitle: 'Search',
        forceErrorInTitle: true,
        pagination: { pageNumber: 2, totalPages: 3 },
      }),
    ).toEqual('Error: Search (Page 2 of 3) - Service name')
  })

  it.each([
    ['forceErrorInTitle is true', { forceErrorInTitle: true }],
    ['errorSummary is not empty', { errorSummary: [{ text: 'Error', href: '#field' }] }],
    ['errorList is not empty', { errorList: [{ text: 'Error' }] }],
  ])('prefixes the title with "Error: " when %s', (_, errors) => {
    expect(buildDocumentTitle({ applicationName, pageTitle: 'Search', ...errors })).toEqual(
      'Error: Search - Service name',
    )
  })

  it('does not prefix the title with "Error: " when the error lists are empty', () => {
    expect(buildDocumentTitle({ applicationName, pageTitle: 'Search', errorSummary: [], errorList: [] })).toEqual(
      'Search - Service name',
    )
  })
})
