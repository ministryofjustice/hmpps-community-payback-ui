/* eslint max-classes-per-file: "off" -- splitting out these classes would cause an import dependency loop */

import { expect, Locator, Page } from '@playwright/test'
import BasePage from '../basePage'
import { CourseCompletionPage } from '../../../server/pages/courseCompletions/process/pathMap'
import HoursMinutesInputComponent from '../components/hoursMinutesInputComponent'
import DateInputComponent from '../components/dateInputComponent'
import DateTimeFormats from '../../../server/utils/dateTimeUtils'
import ProjectQuestionsComponent from '../components/projectQuestionsComponent'
import SearchPersonComponent from '../components/searchPersonComponent'
import PersonTableComponent from '../components/personTableComponent'

export default class CourseCompletionFormPage extends BasePage {
  readonly expect: CourseCompletionFormPageAssertions

  readonly search: SearchPersonComponent

  readonly people: PersonTableComponent

  private readonly requirementRadioGroupLocator: Locator

  private readonly hoursMinutesInput: HoursMinutesInputComponent

  private readonly dateInput: DateInputComponent

  private readonly continueButtonLocator: Locator

  private readonly submitButtonLocator: Locator

  readonly createNewAppointmentButton: Locator

  private readonly existingAppointmentsRadioGroupLocator: Locator

  private readonly unableToCreditTimeNotes: Locator

  private readonly unableToCreditTimeLink: Locator

  readonly projectQuestions: ProjectQuestionsComponent

  private readonly alertPractitionerQuestionLocator: Locator

  constructor(
    page: Page,
    readonly hasExistingAppointments: boolean = false,
  ) {
    super(page)
    this.expect = new CourseCompletionFormPageAssertions(this)
    this.hoursMinutesInput = new HoursMinutesInputComponent(page)
    this.dateInput = new DateInputComponent(page)
    this.continueButtonLocator = page.getByRole('button', { name: 'Continue' })
    this.search = new SearchPersonComponent(page)
    this.people = new PersonTableComponent(page)
    this.requirementRadioGroupLocator = page.getByRole('group', { name: 'Existing requirements' })
    this.projectQuestions = new ProjectQuestionsComponent(page, 'static')
    this.existingAppointmentsRadioGroupLocator = page.getByRole('group', { name: 'Existing appointments' })
    this.submitButtonLocator = page.getByRole('button', { name: 'Submit' })
    this.createNewAppointmentButton = page.getByRole('button', { name: 'Create an appointment' })
    this.unableToCreditTimeNotes = page.getByLabel('Add reason')
    this.unableToCreditTimeLink = page.getByRole('link', { name: 'Unable to credit hours' })
    this.alertPractitionerQuestionLocator = page.getByRole('group', {
      name: /Would you (?:also )?like to share this outcome with the probation practitioner?/,
    })
  }

  async continue() {
    await this.continueButtonLocator.click()
  }

  async selectRequirement() {
    await this.requirementRadioGroupLocator.getByRole('radio').nth(0).check()
  }

  async selectAppointment(appointment: { date: Date }) {
    await this.existingAppointmentsRadioGroupLocator
      .getByRole('radio', {
        name: DateTimeFormats.dateObjtoUIDate(appointment.date),
      })
      .check()
  }

  async completeOutcomeForm(
    timeCredited: { hours: string; minutes: string } = { hours: '1', minutes: '10' },
    date: Date = new Date(),
  ) {
    await this.hoursMinutesInput.enterHours(timeCredited.hours, timeCredited.minutes)
    await this.dateInput.enterDate(date)
  }

  async completeUnableToCreditTimeForm() {
    await this.unableToCreditTimeNotes.fill('Why time cannot be credited.')
  }

  async submit() {
    await this.submitButtonLocator.click()
  }

  async clickUnableToCreditTimeLink() {
    await this.unableToCreditTimeLink.click()
  }

  async selectAlertPractitioner() {
    await this.alertPractitionerQuestionLocator.getByLabel('Yes').check()
  }
}

class CourseCompletionFormPageAssertions {
  private readonly expectedTitle: Record<CourseCompletionPage, string>

  constructor(private readonly page: CourseCompletionFormPage) {
    this.expectedTitle = this.buildExpectedTitles()
  }

  async toBeOnThePage(formStep: CourseCompletionPage) {
    await expect(this.page.headingLocator).toContainText(this.expectedTitle[formStep])
  }

  private buildExpectedTitles = (): Record<CourseCompletionPage, string> => {
    return {
      crn: 'Match with CRN',
      person: 'Confirm CRN match',
      requirement: 'Choose an unpaid work requirement',
      history: 'Check course history',
      project: 'Match with a project',
      appointments: this.page.hasExistingAppointments ? 'Choose an appointment' : 'Create an appointment',
      outcome: 'Record an outcome',
      confirm: 'Confirm details',
      unableToCreditTime: 'Unable to credit hours',
    }
  }
}
