/* eslint-disable -- vendored code, kept identical to the original (except where marked "Local modification"); see link below */
import { expect, type Page } from '@playwright/test'
import { faker } from '@faker-js/faker'
import { findOffenderByCRN } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/offender/find-offender'
import {
  fillDate,
  fillTime,
  selectOption,
} from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/utils/inputs'
import { Yesterday } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/utils/date-time'
import {
  Allocation,
  data,
  Optional,
} from '@ministryofjustice/hmpps-probation-integration-e2e-tests/test-data/test-data'
import { waitForJS } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/utils/refresh'

// Copied from https://github.com/ministryofjustice/hmpps-probation-integration-e2e-tests/blob/ee645ed9771713e4d30202ac2e081c4f1a24a91b/steps/delius/event/create-event.ts
// Modified to add the "Second Length" field. TODO: Remove this file and use upstream once https://github.com/ministryofjustice/hmpps-probation-integration-e2e-tests/pull/1239 is merged and released

const autoAddComponent = ['SA2020 Community Order"']
const autoAddCourtReport = ['Adjourned - Pre-Sentence Report']
const requiresAdditionalOutcomeDetails = [
  'SA2020 Community Order',
  'Adult Custody < 12m',
  'CJA - Std Determinate Custody',
]

export interface CreateEvent {
  crn: string
  allocation?: Optional<Allocation>
  event?: {
    appearanceType?: string
    outcome?: string
    length?: string
    // TODO: Local modification, contributed upstream in https://github.com/ministryofjustice/hmpps-probation-integration-e2e-tests/pull/1239
    secondLength?: {
      value: string
      unit: 'Days' | 'Months' | 'Weeks' | 'Years'
    }
    reportType?: string
    mainOffence?: string
    subOffence?: string
    plea?: string
  }
  date?: Date
}

export class CreatedEvent {
  court: string
  outcome: string
  provider: string
}

export async function createEvent(page: Page, { crn, allocation, event, date }: CreateEvent): Promise<CreatedEvent> {
  const createdEvent = new CreatedEvent()
  await findOffenderByCRN(page, crn)
  await page.click('#navigation-include\\:linkNavigation2EventList')
  await expect(page).toHaveTitle(/Events/)
  await page.locator('input', { hasText: 'Add' }).click()
  const _date = date ?? faker.date.recent({ days: 1, refDate: Yesterday.toJSDate() })
  await fillDate(page, '#ReferralDate\\:datePicker', _date)
  await fillDate(page, '#OffenceDate\\:datePicker', _date)
  await fillDate(page, '#ConvictionDate\\:datePicker', _date)
  await waitForJS(page, 1000)
  await selectOption(page, '#MainOffence\\:selectOneMenu', event.mainOffence, option => !option.startsWith('('))
  if (event.subOffence) {
    await selectOption(page, '#SubOffence\\:selectOneMenu', event.subOffence)
  }
  createdEvent.court = await selectOption(page, '#Court\\:selectOneMenu')
  await selectOption(page, '#Area\\:selectOneMenu', allocation?.team?.provider)
  await selectOption(page, '#Team\\:selectOneMenu', allocation?.team?.name)
  if (allocation?.staff?.name) {
    await selectOption(page, '#Staff\\:selectOneMenu', allocation?.staff?.name)
  }
  await selectOption(page, '#AppearanceType\\:selectOneMenu', event.appearanceType)
  await selectOption(page, '#Plea\\:selectOneMenu', event.plea)
  await selectOption(page, '#Outcome\\:selectOneMenu', event.outcome)
  createdEvent.outcome = event.outcome
  if (requiresAdditionalOutcomeDetails.includes(event.outcome)) {
    await selectOption(page, '#OutcomeArea\\:selectOneMenu', allocation?.team?.provider)
    await selectOption(page, '#OutcomeTeam\\:selectOneMenu', allocation?.team?.name)
  }
  if (event.appearanceType === 'Sentence') {
    await selectOption(page, '#jfda\\:selectOneMenu', 'No')
  }
  if (event.length) {
    await page.fill('#Length', event.length)
  }
  // TODO: Local modification, contributed upstream in https://github.com/ministryofjustice/hmpps-probation-integration-e2e-tests/pull/1239
  if (event.secondLength) {
    await page.fill('#Length2', event.secondLength.value)
    await selectOption(page, '#Length2Unit', event.secondLength.unit)
  }
  if (event.reportType) {
    await selectOption(page, '#Report\\:selectOneMenu', event.reportType)
    await selectOption(page, '#Remand\\:selectOneMenu')
    await selectOption(page, '#OutcomeArea\\:selectOneMenu')
  }
  if (autoAddCourtReport.includes(event.outcome)) {
    await fillDate(page, '#NextAppearanceDate\\:datePicker', _date)
    await fillTime(page, '#AppearanceTime\\:timePicker', _date)
    await selectOption(page, '#NextCourt\\:selectOneMenu')
  }
  // focus on something outside of input to activate onblur
  await page.focus('#content')
  await page.locator('input', { hasText: 'Save' }).click()

  try {
    if (autoAddComponent.includes(event.outcome)) {
      await expect(page).toHaveTitle(/Add Components/)
    } else if (autoAddCourtReport.includes(event.outcome)) {
      await expect(page).toHaveTitle(/Add Court Report/)
    } else {
      await expect(page).toHaveTitle(/Event Details/)
    }
  } catch {
    if ((await page.title()) === 'Error Page') {
      const errMsg = await page.locator('[class="text-danger "]').textContent()
      if (errMsg.includes('[SECERR003]')) {
        return createdEvent
      }
      return await createEvent(page, { crn, allocation, event })
    }
  }
  return createdEvent
}

export async function createCommunityEvent(
  page: Page,
  { crn, allocation, event = data.events.community, date }: CreateEvent,
): Promise<CreatedEvent> {
  return createEvent(page, { crn, allocation, event, date })
}
