/* eslint max-classes-per-file: "off" -- splitting out these classes would cause an import dependency loop */

import { expect, Locator, Page } from '@playwright/test'
import BasePage from '../basePage'
import AppointmentTableComponent from '../components/appointmentTableComponent'

export default class PersonAppointmentsPage extends BasePage {
  readonly expect: PersonAppointmentsPageAssertions

  readonly appointments: AppointmentTableComponent

  addAppointmentLinkLocator: Locator

  adjustHoursLinkLocator: Locator

  upcomingAppointmentsTabLocator: Locator

  incentivesSchemeDetailsLocator: Locator

  constructor(page: Page, expectedTitle: string) {
    super(page)
    this.expect = new PersonAppointmentsPageAssertions(this, expectedTitle)
    this.appointments = new AppointmentTableComponent(page)
    this.addAppointmentLinkLocator = page.getByRole('button', { name: 'Add an appointment' })
    this.adjustHoursLinkLocator = page.getByRole('button', { name: 'Adjust hours' })
    this.upcomingAppointmentsTabLocator = page.getByRole('link', { name: 'Upcoming appointments' })
    this.incentivesSchemeDetailsLocator = page
      .getByRole('heading', { name: 'Incentives scheme details' })
      .locator('xpath=following-sibling::dl[1]')
  }

  /**
   * Returns the contents of the "Incentives scheme details" summary list, keyed by row label.
   */
  async getIncentivesSchemeDetails(): Promise<Record<string, string>> {
    await expect(this.incentivesSchemeDetailsLocator).toBeVisible()

    const rows = await this.incentivesSchemeDetailsLocator.locator('.govuk-summary-list__row').all()

    return Object.fromEntries(
      await Promise.all(
        rows.map(async row => [
          (await row.locator('.govuk-summary-list__key').innerText()).trim(),
          (await row.locator('.govuk-summary-list__value').innerText()).trim(),
        ]),
      ),
    )
  }

  async clickAddAppointment() {
    await this.addAppointmentLinkLocator.click()
  }

  async clickAdjustHours() {
    await this.adjustHoursLinkLocator.click()
  }
}

class PersonAppointmentsPageAssertions {
  constructor(
    private readonly page: PersonAppointmentsPage,
    private readonly expectedTitle: string,
  ) {}

  async toBeOnThePage() {
    await expect(this.page.headingLocator).toContainText(this.expectedTitle)
    await expect(this.page.upcomingAppointmentsTabLocator).toBeVisible()
  }
}
