import 'cypress-axe'
import AccessibilityViolationsLogger from '../utils/accessibilityViolations'

export type PageElement = Cypress.Chainable<JQuery>

export default abstract class Page {
  static verifyOnPage<T extends Page>(constructor: new (...args: Array<unknown>) => T, ...args: Array<unknown>): T {
    const page = new constructor(...args)
    page.checkOnPage()
    return page
  }

  protected static visitAndCheck<T extends Page, A extends Array<unknown>>(
    this: new (...args: A) => T,
    path: string,
    ...args: A
  ): T {
    cy.visit(path)
    return Page.verifyOnPage(this, ...args)
  }

  protected constructor(private readonly title: string) {}

  // Ignoring rule `no-empty-function`
  // This is designed to be empty to provide an optional page verification override at the class implementation level
  protected customCheckOnPage(): void {} // eslint-disable-line no-empty-function

  checkOnPage(): void {
    cy.get('h1').contains(this.title)
    cy.injectAxe()
    cy.configureAxe({
      rules: [
        // Ignore the "All page content should be contained by landmarks", which conflicts with GOV.UK guidance (https://design-system.service.gov.uk/components/back-link/#how-it-works)
        { id: 'region', reviewOnFail: true, selector: '.govuk-back-link' },
        // Exclude the GOV.UK file upload button, which labels itself with the field label plus its own text (https://design-system.service.gov.uk/components/file-upload/)
        { id: 'label-content-name-mismatch', selector: ':not(.govuk-file-upload-button)' },
      ],
    })
    cy.checkA11y(undefined, undefined, AccessibilityViolationsLogger.log)
    this.shouldNotHavePopNameInDocumentTitle()
    this.customCheckOnPage()
  }

  shouldShowPageNumberInDocumentTitle(pageNumber: number, totalPages: number): void {
    cy.title().should('contain', `(Page ${pageNumber} of ${totalPages})`)
  }

  shouldNotHavePopNameInDocumentTitle(): void {
    const containsWord = (text: string, word: string) =>
      new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)

    cy.task<Array<string>>('getStubbedPopNameParts').then(nameParts => {
      cy.title().then(title => {
        nameParts.forEach(namePart => {
          expect(containsWord(title, namePart), `document title "${title}" contains the name "${namePart}"`).to.equal(
            false,
          )
        })
      })
    })
  }

  clickBack = () => {
    cy.get('a').contains('Back').click()
  }

  clickSubmit(text = 'Continue'): void {
    cy.get('button').contains(text).click()
  }

  getTextInputById(id: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`#${id}`)
  }

  getTextInputByIdAndEnterDetails(id: string, details: string): void {
    cy.get(`#${id}`).type(details)
  }

  shouldShowErrorSummary(field: string, errorMessage: string) {
    cy.get(`[data-cy-error-${field}]`).should('contain', errorMessage)
    this.shouldHaveErrorPageTitle()
  }

  private static readonly errorPageTitlePattern = /^Error: /

  shouldHaveErrorPageTitle() {
    cy.title().should('match', Page.errorPageTitlePattern)
  }

  shouldNotHaveErrorPageTitle() {
    cy.title().should('not.match', Page.errorPageTitlePattern)
  }

  shouldShowWarnings(messages: Array<string>): void {
    cy.get('[data-testid="warning-alert"]').should('have.length', messages.length)
    messages.forEach((message, index) => {
      cy.get('[data-testid="warning-alert"]').eq(index).should('contain', message)
    })
  }

  shouldShowSuccessMessage(message: string): void {
    cy.get('.govuk-notification-banner').within(() => {
      cy.get('h2').contains('Success')
      cy.get('div').contains(message)
    })
  }

  shouldShowTagWith(content: string): void {
    cy.get('.govuk-tag').contains(content)
  }

  signOut = (): PageElement => cy.get('[data-qa=signOut]')
}
