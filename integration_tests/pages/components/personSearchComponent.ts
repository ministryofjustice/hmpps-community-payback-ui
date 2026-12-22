export default class PersonSearchComponent {
  enterSearchTerm(searchTerm: string) {
    cy.get('#search').type(searchTerm)
  }

  submitSearch() {
    cy.get('button').click()
  }

  shouldShowResult(crn: string) {
    cy.contains('td', crn).should('exist')
  }

  clickPerson(crn: string) {
    cy.contains('td', crn).closest('tr').find('a.govuk-link').click()
  }
}
