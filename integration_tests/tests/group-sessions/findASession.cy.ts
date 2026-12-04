//  Feature: find a project session
//    So that I can report on a person's progress on Community Payback
//    As a case admin
//    I want to find a project session
//
//  Scenario: viewing the 'find a group session or induction' page
//      Given I am logged in
//      When I visit the 'find a group session or induction' page
//      Then I see the search form

// Scenario: searching for sessions
//    Given I am logged in
//    When I visit the 'find a group session or induction' page
//    And I complete the search form
//    And I search for sessions
//    Then I see the search results

// Scenario: Changing tabs
//    Given I am on the 'find a group session or induction' page
//    When I complete the search form
//    And I click submit
//    And I click on the inductions tab
//    I see a list of inductions
//    The filters I've selected persist
//    And I click on the ETE outside Community Campus tab
//    I see a list of ETE outside Community Campus sessions
//    The filters I've selected persist
//    And I click back on groups
//    I see a list of group sessions
//    The filters I've selected persist

//  Scenario: navigating through paginated results
//    Given I am on the 'find a group session or induction' page
//    When I complete the search form
//    And I click submit
//    And there are multiple pages of results
//    Then I see pagination controls
//    When I click to the next page of results
//    Then I see the next page of results

//  Scenario: search returns no results
//    Given I am on the find a group session or induction page
//    When I search for sessions
//    And there are no results
//    Then I see a no results message
//
//  Scenario: displaying error summary
//      Given I am logged in
//      When I visit the 'find a group session or induction' page
//      And I only input the start date
//      And I search for sessions
//      Then I see the error summary

// Scenario: returning to search from a session
//    Given I have performed a search
//    And I have visited a session
//    When I return to the search page
//    Then I see the session list

// Scenario: only one provider does not require me to select a provider
//    Given I am on the 'find a group session or induction' page
//    When I complete the search form without selecting a region
//    And I search for sessions
//    Then I see the search results

//  Scenario: Refreshing teams when the session has expired
//    Given I am on the 'find a group session or induction' page
//    And the auth session has expired
//    When I select a region
//    Then I should see the sign in page

//  Scenario: Error page displayed on bad response from teams requests
//    Given I am on the 'find a group session or induction' page
//    When I select a region
//    Then I should see the error page

import sessionFactory from '../../../server/testutils/factories/sessionFactory'
import sessionSummaryFactory from '../../../server/testutils/factories/sessionSummaryFactory'
import providerTeamSummaryFactory from '../../../server/testutils/factories/providerTeamSummaryFactory'
import pagedMetadataFactory from '../../../server/testutils/factories/pagedMetadataFactory'
import FindASessionPage from '../../pages/findASessionPage'
import Page from '../../pages/page'
import ViewSessionPage from '../../pages/viewSessionPage'
import { ProviderSummaryDto, ProviderTeamSummaryDto } from '../../../server/@types/shared'
import providerSummaryFactory from '../../../server/testutils/factories/providerSummaryFactory'
import AuthSignInPage from '../../pages/authSignIn'
import ServerErrorPage from '../../pages/serverErrorPage'
import projectTypeFactory from '../../../server/testutils/factories/projectTypeFactory'
import pagedModelSessionSummaryFactory from '../../../server/testutils/factories/pagedModelSessionSummaryFactory'

context('Home', () => {
  const date = '2025-09-07'
  let providers: Array<ProviderSummaryDto>
  let provider: ProviderSummaryDto
  let teams: Array<ProviderTeamSummaryDto>
  beforeEach(() => {
    providers = providerSummaryFactory.buildList(2)
    provider = providers[0] // eslint-disable-line prefer-destructuring
    teams = providerTeamSummaryFactory.buildList(2)
    cy.task('reset')
    cy.task('stubSignIn')
    cy.task('stubGetProviders', { providers: { providers } })
    cy.task('stubGetTeams', { teams: { providers: teams }, providerCode: provider.code })
  })

  //  Scenario: viewing the 'find a group session or induction' page
  it('shows the find a group session or induction search form', () => {
    // Given I am logged in
    cy.signIn()

    //  When I visit the 'find a group session or induction' page
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    //  Then I see the search form
    page.shouldShowSearchForm()
  })

  // Scenario: searching for sessions
  it('searches for sessions and displays results', () => {
    const [team] = teams

    // Given I am logged in
    cy.signIn()

    //  When I visit the 'find a group session or induction' page
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    // And I complete the search form
    page.selectRegion(provider)
    page.selectTeam(teams[0])
    page.enterDate()
    page.selectTeam(team)

    const sessionSummary = sessionSummaryFactory.build({ date })

    // And I search for sessions
    cy.task('stubGetSessions', {
      request: {
        providerCode: provider.code,
        teamCode: team.code,
        startDate: '2025-09-18',
        endDate: '2025-09-18',
        username: 'some-name',
      },
      sessions: pagedModelSessionSummaryFactory.build({ content: [sessionSummary] }),
    })

    const projectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })
    page.submitForm()

    //  Then I see the search results
    page.shouldShowSearchResults(sessionSummary)
    page.shouldShowPopulatedDate()
  })

  // Scenario: Changing tabs
  it('shows group, induction and other ETE tabs and allows swapping between the lists', function test() {
    const [team] = teams

    cy.signIn()

    // Given I am on the 'find a session' page
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    // I see the tabs
    page.shouldShowTabs()

    // When I complete the search form
    page.selectRegion(provider)
    page.selectTeam(teams[0])
    page.enterDate()
    page.selectTeam(team)

    const groupSessionSummary = sessionSummaryFactory.build({ date })
    const inductionSessionSummary = sessionSummaryFactory.build({ date })
    const otherEteSessionSummary = sessionSummaryFactory.build({ date })

    const groupProjectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [groupProjectType] }, request: { group: 'GROUP' } })

    // And I search for sessions
    cy.task('stubGetSessions', {
      request: {
        providerCode: provider.code,
        teamCode: team.code,
        startDate: '2025-09-18',
        endDate: '2025-09-18',
        username: 'some-name',
        projectType: [groupProjectType.code],
      },
      sessions: pagedModelSessionSummaryFactory.build({ content: [groupSessionSummary] }),
    })

    const inductionProjectType = projectTypeFactory.build({
      group: 'INDUCTION',
    })
    cy.task('stubGetProjectTypes', {
      projectTypes: { projectTypes: [inductionProjectType] },
      request: { group: 'INDUCTION' },
    })

    cy.task('stubGetSessions', {
      request: {
        providerCode: provider.code,
        teamCode: team.code,
        startDate: '2025-09-18',
        endDate: '2025-09-18',
        username: 'some-name',
        projectType: [inductionProjectType.code],
      },
      sessions: pagedModelSessionSummaryFactory.build({ content: [inductionSessionSummary] }),
    })

    const otherEteProjectType = projectTypeFactory.build({
      group: 'OTHER_ETE',
    })
    cy.task('stubGetProjectTypes', {
      projectTypes: { projectTypes: [otherEteProjectType] },
      request: { group: 'OTHER_ETE' },
    })

    cy.task('stubGetSessions', {
      request: {
        providerCode: provider.code,
        teamCode: team.code,
        startDate: '2025-09-18',
        endDate: '2025-09-18',
        username: 'some-name',
        projectType: [otherEteProjectType.code],
      },
      sessions: pagedModelSessionSummaryFactory.build({ content: [otherEteSessionSummary] }),
    })

    // And I click submit
    page.submitForm()

    // Then I see the search results
    page.shouldShowSearchResults(groupSessionSummary)
    page.shouldShowPopulatedDate()

    // I see the tabs
    page.shouldShowTabs()

    // And I click on the inductions tab
    page.clickInductionsTab()

    // I see a list of inductions
    page.shouldShowSearchResults(inductionSessionSummary)

    // The filters I've selected persist
    page.shouldShowSelectedRegion(provider.code)
    page.shouldShowSelectedTeam(team.code)

    // And I click on the ETE outside Community Campus tab
    page.clickOtherEteTab()

    // I see a list of ETE outside Community Campus sessions
    page.shouldShowSearchResults(otherEteSessionSummary)

    // The filters I've selected persist
    page.shouldShowSelectedRegion(provider.code)
    page.shouldShowSelectedTeam(team.code)

    // And I click back on groups
    page.clickGroupsTab()
    // I see a list of group sessions
    page.shouldShowSearchResults(groupSessionSummary)

    // The filters I've selected persist
    page.shouldShowSelectedRegion(provider.code)
    page.shouldShowSelectedTeam(team.code)
  })

  // Scenario: navigating through paginated results
  it('shows pagination controls and allows navigating to next page of results', function test() {
    const [team] = teams

    cy.signIn()

    // Given I am on the 'find a group session or induction' page
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    // When I complete the search form
    page.selectRegion(provider)
    page.selectTeam(teams[0])
    page.enterDate()
    page.selectTeam(team)

    let summaries = sessionSummaryFactory.buildList(20)
    const sessionSummary = sessionSummaryFactory.build({ date })
    summaries = [...summaries, sessionSummary]

    const request = {
      providerCode: provider.code,
      teamCode: team.code,
      startDate: '2025-09-18',
      endDate: '2025-09-18',
      username: 'some-name',
    }

    cy.task('stubGetSessions', {
      request,
      sessions: {
        content: summaries,
        page: pagedMetadataFactory.build({
          size: 20,
          number: 0,
          totalElements: 21,
          totalPages: 2,
        }),
      },
    })
    const projectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })
    // And I click submit
    page.submitForm()

    // And there are multiple pages of results
    cy.task('stubGetSessions', {
      request,
      sessions: {
        content: [sessionSummary],
        page: pagedMetadataFactory.build({
          size: 20,
          number: 1,
          totalElements: 21,
          totalPages: 2,
        }),
      },
    })

    // Then I see pagination controls
    page.shouldShowPaginationControls()

    // When I click to the next page of results
    page.clickNextPage()

    // Then I see the next page of results
    page.shouldShowSearchResults(sessionSummary)
    page.shouldShowPopulatedDate()
  })

  // Scenario: search returns no results
  it('shows a message if the search returned no results', () => {
    const [team] = teams
    //  Given I am on the find a group session or induction page
    cy.signIn()
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    // When I search for sessions
    page.selectRegion(provider)
    page.selectTeam(team)

    page.enterDate()

    // And there are no results
    cy.task('stubGetSessions', {
      request: {
        providerCode: provider.code,
        teamCode: team.code,
        startDate: '2025-09-18',
        endDate: '2025-09-18',
        username: 'some-name',
      },
      sessions: pagedModelSessionSummaryFactory.build({ content: [] }),
    })
    const projectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })
    page.submitForm()

    //  Then I see a no results message
    page.shouldShowNoResultsMessage()
  })

  //  Scenario: viewing a session
  it('lets me view a session from the dashboard', () => {
    const [team] = teams

    const providerCode = provider.code
    const teamCode = team.code
    const projectCode = 'prj'

    const session = sessionFactory.build({ date, projectCode })
    const sessionSummary = sessionSummaryFactory.build({
      date,
      projectName: 'project-name',
      projectCode,
      numberOfOffendersAllocated: 5,
      numberOfOffendersWithOutcomes: 3,
      numberOfOffendersWithEA: 1,
    })

    // Given I am logged in and on the sessions page
    cy.signIn()
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)
    page.selectRegion(provider)
    page.selectTeam(team)
    page.enterDate()

    //  When I search for a session
    cy.task('stubGetSessions', {
      request: { providerCode, teamCode, startDate: '2025-09-18', endDate: '2025-09-18', username: 'some-name' },
      sessions: pagedModelSessionSummaryFactory.build({ content: [sessionSummary] }),
    })
    const projectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })
    page.submitForm()

    // And I click on a session in the results
    cy.task('stubFindSession', { session })
    page.clickOnASession()

    //  Then I see the session details page
    const sessionDetailsPage = Page.verifyOnPage(ViewSessionPage, session)
    sessionDetailsPage.shouldShowAppointmentsList()
    sessionDetailsPage.shouldShowSessionDetails(session)
  })

  //  Scenario: displaying error summary
  it('displays an error summary when form submission fails', () => {
    // Given I am logged in
    cy.signIn()

    //  When I visit the 'find a group session or induction' page
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    // And I only input the start date
    page.selectRegion(provider)
    page.enterDate()

    const projectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })

    // And I search for sessions
    page.submitForm()

    // Then I see the error summary
    page.shouldShowErrorSummary()
    page.shouldShowPopulatedDate()
  })

  // Scenario: returning to search from a session
  it('shows populated search form and session list when clicking back from a session', () => {
    const [team] = teams

    const providerCode = provider.code
    const teamCode = team.code
    const projectCode = 'prj'

    const session = sessionFactory.build({ date, projectCode })
    const sessionSummary = sessionSummaryFactory.build({
      date,
      projectName: 'project-name',
      projectCode,
      numberOfOffendersAllocated: 5,
      numberOfOffendersWithOutcomes: 3,
      numberOfOffendersWithEA: 1,
    })

    // Given I have performed a search
    cy.signIn()
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)
    page.selectRegion(provider)
    page.selectTeam(team)
    page.enterDate()

    cy.task('stubGetSessions', {
      request: { providerCode, teamCode, startDate: '2025-09-18', endDate: '2025-09-18', username: 'some-name' },
      sessions: pagedModelSessionSummaryFactory.build({ content: [sessionSummary] }),
    })
    const projectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })
    page.submitForm()

    // And I have visited a session
    cy.task('stubFindSession', { session })
    page.clickOnASession()

    // When I return to the search page
    const sessionDetailsPage = Page.verifyOnPage(ViewSessionPage, session)
    sessionDetailsPage.clickBack()

    // Then I see the session list
    page.shouldShowPopulatedDate()
    page.shouldShowSearchResults(sessionSummary)
  })

  // Scenario: only one provider does not require me to select a provider
  it('does not show region selection if only one provider', () => {
    const [team] = teams
    // Given I am on the 'find a group session or induction' page
    cy.signIn()
    cy.task('stubGetProviders', { providers: { providers: [provider] } })

    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    // When I complete the search form without selecting a region
    page.shouldShowRegion(provider.name)
    page.selectTeam(team)

    page.enterDate()

    const sessionSummary = sessionSummaryFactory.build({ date })

    // And I search for sessions
    cy.task('stubGetSessions', {
      request: {
        providerCode: provider.code,
        teamCode: team.code,
        startDate: '2025-09-18',
        endDate: '2025-09-18',
        username: 'some-name',
      },
      sessions: pagedModelSessionSummaryFactory.build({ content: [sessionSummary] }),
    })
    const projectType = projectTypeFactory.build({
      group: 'GROUP',
    })
    cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })
    page.submitForm()

    //  Then I see the search results
    page.shouldShowRegion(provider.name)
    page.shouldShowSearchResults(sessionSummary)
    page.shouldShowPopulatedDate()
  })

  // Scenario: Refreshing teams when the session has expired
  it('redirects to sign in when selecting a provider if session has expired', () => {
    // Given I am on the 'find a group session or induction' page
    cy.signIn()
    FindASessionPage.visit()
    const page = Page.verifyOnPage(FindASessionPage)

    // And the auth session has expired
    cy.task('stubVerifyToken', false)

    // When I select a region
    page.selectRegion(provider)

    // Then I should see the sign in page
    Page.verifyOnPage(AuthSignInPage)
  })

  // Scenario: Error page displayed on bad response from teams requests
  const badResponseCodes = [404, 500, 302]
  badResponseCodes.forEach(responseCode => {
    it(`Shows an error when receiving a not ok response for teams with code ${responseCode}`, () => {
      // Given I am on the 'find a group session or induction' page
      cy.signIn()
      cy.task('stubGetTeamsBadResponse', { providerCode: provider.code, responseCode })

      FindASessionPage.visit()
      const page = Page.verifyOnPage(FindASessionPage)

      // When I select a region
      page.selectRegion(provider)

      // Then I should see the error page
      Page.verifyOnPage(ServerErrorPage)
    })
  })
})
