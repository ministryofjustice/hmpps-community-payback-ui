//  Feature: Find a person with a community payback requirement
//    As a case administrator
//    I want to search for a person on probation
//    So that I can view and manage their community payback requirement

//  Scenario: Searching with a search term
//    Given I am on the find a person page
//    When I search for a person
//    Then I see the search results

import probationSearchResponseFactory from '../../../server/testutils/factories/probationSearchResponseFactory'
import probationSearchResultFactory from '../../../server/testutils/factories/probationSearchResultFactory'
import FindAPersonPage from '../../pages/findAPersonPage'

context('Find a person', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.signIn()
  })

  // Scenario: Searching with a search term
  it('shows search results when searching with a search term', () => {
    const crn = 'X11111'
    cy.task(
      'stubSearchPerson',
      probationSearchResponseFactory.build({ content: [probationSearchResultFactory.build({ otherIds: { crn } })] }),
    )

    // Given I am on the find a person page
    const page = FindAPersonPage.visit()

    // When I search for a person
    page.personSearchComponent.enterSearchTerm(crn)
    page.personSearchComponent.submitSearch()

    // Then I see the search results
    page.personSearchComponent.shouldShowResult(crn)
  })
})
