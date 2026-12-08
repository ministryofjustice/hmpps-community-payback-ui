import { Factory } from 'fishery'
import { faker } from '@faker-js/faker'
import { AppointmentDto } from '../../@types/shared'
import offenderFullFactory from './offenderFullFactory'
import attendanceDataFactory from './attendanceDataFactory'
import enforcementDataFactory from './enforcementDataFactory'
import projectTypeFactory from './projectTypeFactory'
import pickupDataFactory from './pickupDataFactory'
import adjustmentFactory from './adjustmentFactory'

export default Factory.define<AppointmentDto>(() => ({
  id: faker.number.int(),
  communityPaybackId: faker.string.uuid(),
  version: faker.string.uuid(),
  deliusEventNumber: faker.number.int(),
  projectName: faker.company.catchPhrase(),
  projectCode: faker.string.alpha(10),
  projectTypeName: faker.company.buzzPhrase(),
  projectTypeCode: faker.string.alpha(10),
  projectType: projectTypeFactory.build(),
  offender: offenderFullFactory.build(),
  supervisingTeam: faker.location.county(),
  supervisingTeamCode: faker.string.alpha(10),
  providerCode: faker.string.alpha(10),
  date: faker.date.recent().toISOString().split('T')[0],
  startTime: '09:00:00',
  endTime: '17:00:00',
  contactOutcomeCode: faker.string.alpha(8),
  attendanceData: attendanceDataFactory.build(),
  enforcementData: enforcementDataFactory.build(),
  supervisorOfficerCode: faker.string.alpha(10),
  supervisorOfficerName: faker.person.fullName(),
  notes: faker.string.alpha(30),
  sensitive: faker.datatype.boolean(),
  alertActive: faker.datatype.boolean(),
  pickUpData: pickupDataFactory.build(),
  adjustments: adjustmentFactory.buildList(3),
  lastUpdatedBy: faker.person.fullName(),
}))
