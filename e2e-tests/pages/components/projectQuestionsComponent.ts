import { Locator, Page } from '@playwright/test'
import { Team } from '../../fixtures/testOptions'

export default class ProjectQuestionsComponent {
  private readonly teamFieldLocator: Locator

  applyTeamButtonLocator: Locator

  private readonly projectFieldLocator: Locator

  constructor(page: Page, chooseProjectLabel = 'Project team') {
    this.teamFieldLocator = page.getByLabel(chooseProjectLabel)
    this.applyTeamButtonLocator = page.getByRole('button', { name: 'Select team' })
    this.projectFieldLocator = page.getByLabel('Choose project', { exact: true })
  }

  async selectTeam(team: Team) {
    await this.teamFieldLocator.selectOption({ label: team.name })
  }

  async selectProject(projectName: string) {
    await this.projectFieldLocator.selectOption({ label: projectName })
  }
}
