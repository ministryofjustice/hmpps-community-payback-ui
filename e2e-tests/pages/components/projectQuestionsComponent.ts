import { Locator, Page, expect } from '@playwright/test'
import { Team } from '../../fixtures/testOptions'

export default class ProjectQuestionsComponent {
  private readonly teamFieldLocator: Locator

  private readonly applyTeamButtonLocator: Locator

  private readonly projectFieldLocator: Locator

  constructor(
    page: Page,
    private readonly selectionMode: 'static' | 'dynamic',
    chooseProjectLabel = 'Project team',
  ) {
    this.teamFieldLocator = page.getByLabel(chooseProjectLabel)
    this.applyTeamButtonLocator = page.getByRole('button', { name: 'Select team' })
    this.projectFieldLocator = page.getByLabel('Choose project', { exact: true })
  }

  async selectProject(team: Team, projectName: string) {
    await this.teamFieldLocator.selectOption({ label: team.name })

    if (this.selectionMode === 'dynamic') {
      await expect(this.applyTeamButtonLocator).toHaveCount(0)
    }
    if (this.selectionMode === 'static') {
      await this.applyTeamButtonLocator.click()
    }

    await this.projectFieldLocator.selectOption({ label: projectName })
  }
}
