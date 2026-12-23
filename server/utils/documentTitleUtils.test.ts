import { buildDocumentTitle } from './documentTitleUtils'

describe('buildDocumentTitle', () => {
  const applicationName = 'Service name'

  it('returns the application name when there is no page title', () => {
    expect(buildDocumentTitle({ applicationName })).toEqual('Service name')
  })

  it('returns the page title followed by the application name', () => {
    expect(buildDocumentTitle({ applicationName, pageTitle: 'Search' })).toEqual('Search - Service name')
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
