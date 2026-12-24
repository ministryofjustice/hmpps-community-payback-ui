//  Feature: show all individual placements for a given team
//    So that I can report on a person's progress on Community Payback
//    As a case admin
//    I want to see all individual placements for a team
//
//    Scenario: viewing the 'Find an individual placement' page
//      Given I am logged in
//      When I visit the 'find an individual placement' page
//      Then I see the filter form
//
//    Scenario: searching for individual placements
//      Given I am logged in
//      When I visit the 'Find an individual placement' page
//      And I select a team
//      And I submit the form
//      Then I should see a list of individual placement projects sorted with the most amount of missing outcomes first
//
//    Scenario: navigating through paginated results
//      Given I am on the 'Find an individual placement' page
//      When I complete the search form
//      And I click submit
//      And there are multiple pages of results
//      Then I see pagination controls
//      When I click to the next page of results
//      Then I see the next page of results
//
//    Scenario: showing empty results for individual placements
//      Given I am logged in
//      When I visit the 'Find an individual placement' page
//      And I select a team
//      And I submit the form
//      Then I should see a no results message
//
//    Scenario: displaying error summary
//      Given I am on the 'find an individual placement' page
//      When I only select the region
//      And I search for projects
//      Then I see the error summary
//
//    Scenario: navigating to a single individual placement
//      Given I am logged in
//      When I visit the 'Find an individual placement' page
//      And I select a team
//      And I submit the form
//      And I see a list of individual placement projects sorted with the most amount of missing outcomes first
//      When I click on an individual placement
//      Then I should see the individual placement page
//
//    Scenario: navigating back to populated search results from an individual placement
//      Given I have performed a search
//      And I have visited an individual placement page
//      When I return to the search page
//      Then I should see a list of individual placement projects
//
//    Scenario: navigating back to the home page
//      Given I am logged in
//      When I visit the 'Find an individual placement' page
//      And I click the back button
//      Then I should see the home page
//
//    Scenario: navigating back to the home page after showing results
//      Given I am logged in
//      When I visit the 'Find an individual placement' page
//      And I select a team
//      And I submit the form
//      And I click the back button
//      Then I should see the home page
//
//    Scenario: clearing search results
//      Given I am logged in
//      When I visit the 'Find an individual placement' page
//      And I select a team
//      And I submit the form
//      Then I should see a list of individual placement projects sorted with the most amount of missing outcomes first
//      And I click clear
//      Then I should not see the results

import pagedMetadataFactory from '../../../server/testutils/factories/pagedMetadataFactory'
import pagedModelAppointmentSummaryFactory from '../../../server/testutils/factories/pagedModelAppointmentSummaryFactory'
import pagedModelProjectOutcomeSummaryFactory from '../../../server/testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import projectFactory from '../../../server/testutils/factories/projectFactory'
import projectOutcomeSummaryFactory from '../../../server/testutils/factories/projectOutcomeSummaryFactory'
import providerSummaryFactory from '../../../server/testutils/factories/providerSummaryFactory'
import providerTeamSummaryFactory from '../../../server/testutils/factories/providerTeamSummaryFactory'
import { baseProjectAppointmentRequest } from '../../mockApis/projects'
import HomePage from '../../pages/homePage'
import Page from '../../pages/page'
import FindIndividualPlacementPage from '../../pages/projects/findIndividualPlacementPage'
import ProjectPage from '../../pages/projects/projectPage'

context('Individual placements', () => {
  const providers = providerSummaryFactory.buildList(2)
  const [provider] = providers
  const teams = providerTeamSummaryFactory.buildList(2)
  const [team] = teams
  const projects = pagedModelProjectOutcomeSummaryFactory.build()
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.task('stubGetProviders', { providers: { providers } })
    cy.task('stubGetTeams', { teams: { providers: teams }, providerCode: provider.code })
    cy.task('stubGetProjects', { teamCode: team.code, providerCode: provider.code, projects })
  })

  // Scenario: viewing the 'Find an individual placement' page
  it('shows the find an individual placement page', () => {
    // Given I am logged in
    cy.signIn()

    // When I visit the 'Find an individual placement' page
    FindIndividualPlacementPage.visit()
    const page = Page.verifyOnPage(FindIndividualPlacementPage)

    // Then I see the search form
    page.shouldShowSearchForm()
  })

  // Scenario: searching for individual placements
  it('searches for individual placements and displays results', () => {
    // Given I am logged in
    cy.signIn()

    // When I visit the 'Find an individual placement' page
    FindIndividualPlacementPage.visit(projects.content)
    const page = Page.verifyOnPage(FindIndividualPlacementPage, projects.content)

    // And I select a team
    page.selectRegion(provider)
    page.selectTeam(team)

    // And I submit the form
    page.clickFilter()

    // Then I should see a list of individual placement projects sorted with the most amount of missing outcomes first
    page.shouldShowIndividualPlacements()
  })

  // Scenario: navigating through paginated results
  it('shows pagination controls and allows navigating to next page of results', function test() {
    cy.signIn()

    let manyProjects = projectOutcomeSummaryFactory.buildList(20)
    const project = projectOutcomeSummaryFactory.build()
    manyProjects = [...manyProjects, project]

    // Given I am on the 'find a group session or induction' page
    FindIndividualPlacementPage.visit(manyProjects)
    const page = Page.verifyOnPage(FindIndividualPlacementPage, manyProjects)

    // When I complete the search form
    page.selectRegion(provider)
    page.selectTeam(team)

    cy.task('stubGetProjects', {
      teamCode: team.code,
      providerCode: provider.code,
      projects: {
        content: manyProjects,
        page: pagedMetadataFactory.build({
          size: 20,
          number: 0,
          totalElements: 21,
          totalPages: 2,
        }),
      },
    })

    // And I click submit
    page.clickFilter()

    // And there are multiple pages of results
    cy.task('stubGetProjects', {
      teamCode: team.code,
      providerCode: provider.code,
      projects: {
        content: [project],
        page: pagedMetadataFactory.build({
          size: 20,
          number: 1,
          totalElements: 21,
          totalPages: 2,
        }),
      },
    })

    // Then I see pagination controls
    page.individualPlacementsTable.shouldShowPaginationControls()
    page.shouldShowPageNumberInDocumentTitle(1, 2)

    // When I click to the next page of results
    page.clickNextPage()

    // Then I see the next page of results
    page.shouldShowIndividualPlacements([project])
    page.shouldShowPageNumberInDocumentTitle(2, 2)
  })

  // Scenario: showing empty results for individual placements
  it('shows empty results for individual placements', () => {
    // Given I am logged in
    cy.signIn()

    // When I visit the 'Find an individual placement' page
    FindIndividualPlacementPage.visit()
    const page = Page.verifyOnPage(FindIndividualPlacementPage)

    // And I select a team
    page.selectRegion(provider)
    page.selectTeam(team)

    // And I submit the form
    const emptyProjects = pagedModelProjectOutcomeSummaryFactory.build({
      content: [],
    })

    cy.task('stubGetProjects', { teamCode: team.code, providerCode: provider.code, projects: emptyProjects })
    page.clickFilter()

    // Then I should see a no results message
    page.shouldShowEmptyResults()
  })

  //  Scenario: displaying error summary
  it('displays an error summary when form submission fails', () => {
    // Given I am on the 'find an individual placement' page
    cy.signIn()
    const page = FindIndividualPlacementPage.visit()

    // When I only select the region
    page.selectRegion(provider)

    // And I search for projects
    page.clickFilter()

    // Then I see the error summary
    page.shouldShowTeamError()
    page.regionSelect.shouldHaveValue(provider.code)
  })

  // Scenario: navigating to a single individual placement
  it('navigates to a single individual placement', () => {
    // Given I am logged in
    cy.signIn()

    // When I visit the 'Find an individual placement' page
    FindIndividualPlacementPage.visit(projects.content)
    const page = Page.verifyOnPage(FindIndividualPlacementPage, projects.content)

    // And I select a team
    page.selectRegion(provider)
    page.selectTeam(team)

    // And I submit the form
    page.clickFilter()

    // And I see a list of individual placement projects sorted with the most amount of missing outcomes first
    page.shouldShowIndividualPlacements()

    // When I click on an individual placement
    const projectStub = projectFactory.build({
      projectCode: page.getFirstIndividualPlacement().projectCode,
      projectName: page.getFirstIndividualPlacement().projectName,
    })
    cy.task('stubFindProject', { project: projectStub })

    const request = { ...baseProjectAppointmentRequest(), projectCodes: [projectStub.projectCode] }
    cy.task('stubGetAppointments', { request, pagedAppointments: pagedModelAppointmentSummaryFactory.build() })

    page.clickFirstIndividualPlacement()

    // Then I should see the individual placement page
    Page.verifyOnPage(ProjectPage, projectStub)
  })

  // Scenario: navigating back to search results from an individual placement
  it('navigates back to populated search results from an individual placemenet', () => {
    // Given I have performed a search
    cy.signIn()
    FindIndividualPlacementPage.visit(projects.content)
    const page = Page.verifyOnPage(FindIndividualPlacementPage, projects.content)

    page.selectRegion(provider)
    page.selectTeam(team)
    page.clickFilter()

    // And I have visited an individual placement page
    const projectStub = projectFactory.build({
      projectCode: page.getFirstIndividualPlacement().projectCode,
      projectName: page.getFirstIndividualPlacement().projectName,
    })
    cy.task('stubFindProject', { project: projectStub })

    const request = { ...baseProjectAppointmentRequest(), projectCodes: [projectStub.projectCode] }
    cy.task('stubGetAppointments', { request, pagedAppointments: pagedModelAppointmentSummaryFactory.build() })

    page.clickFirstIndividualPlacement()

    // When I return to the search page
    const projectPage = Page.verifyOnPage(ProjectPage, projectStub)
    projectPage.clickBack()

    // Then I should see a list of individual placement projects
    page.shouldShowIndividualPlacements()
  })

  // Scenario: navigating back to the home page
  it('navigates back to the home page', () => {
    // Given I am logged in
    cy.signIn()

    // When I visit the 'Find an individual placement' page
    FindIndividualPlacementPage.visit()
    const page = Page.verifyOnPage(FindIndividualPlacementPage)

    // And I click the back button
    page.clickBack()

    // Then I should see the home page
    Page.verifyOnPage(HomePage)
  })

  // Scenario: navigating back to the home page after showing results
  it('navigates back to the home page after showing results', () => {
    // Given I am logged in
    cy.signIn()

    // When I visit the 'Find an individual placement' page
    FindIndividualPlacementPage.visit()
    const page = Page.verifyOnPage(FindIndividualPlacementPage)

    // And I select a team
    page.selectRegion(provider)
    page.selectTeam(team)

    // And I submit the form
    page.clickFilter()

    // And I click the back button
    page.clickBack()

    // Then I should see the home page
    Page.verifyOnPage(HomePage)
  })

  // Scenario: clearing search results
  it('clears the search results', () => {
    // Given I am logged in
    cy.signIn()

    // When I visit the 'Find an individual placement' page

    FindIndividualPlacementPage.visit(projects.content)
    const page = Page.verifyOnPage(FindIndividualPlacementPage, projects.content)

    // And I select a team
    page.selectRegion(provider)
    page.selectTeam(team)

    // And I submit the form
    page.clickFilter()

    // Then I should see a list of individual placement projects sorted with the most amount of missing outcomes first
    page.shouldShowIndividualPlacements()

    // And I click clear
    page.clickClear()

    // Then I should not see the results
    page.shouldNotShowResults()
  })
})
