import { Factory } from 'fishery'
import { faker } from '@faker-js/faker'
import { AppointmentSummaryDto } from '../../@types/shared'
import offenderFullFactory from './offenderFullFactory'
import { contactOutcomeFactory } from './contactOutcomeFactory'
import adjustmentFactory from './adjustmentFactory'

export default Factory.define<AppointmentSummaryDto>(() => ({
  id: faker.number.int(),
  startTime: '09:00',
  endTime: '17:00',
  contactOutcome: contactOutcomeFactory.build(),
  requirementMinutes: faker.number.int(1000),
  completedMinutes: faker.number.int(1000),
  adjustmentMinutes: faker.number.int(1000),
  minutesCredited: faker.number.int(1000),
  offender: offenderFullFactory.build(),
  date: faker.date.past({ years: 1 }).toISOString().split('T')[0],
  daysOverdue: faker.number.int({ max: 10 }),
  projectCode: faker.string.alpha(8),
  projectName: faker.company.buzzPhrase(),
  projectTypeCode: faker.string.alpha(8),
  projectTypeName: faker.commerce.department(),
  notes: faker.word.words(),
  adjustments: adjustmentFactory.buildList(3),
  lastUpdatedBy: faker.person.fullName(),
}))
