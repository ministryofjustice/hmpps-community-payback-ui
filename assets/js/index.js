import * as govukFrontend from 'govuk-frontend'
import * as mojFrontend from '@ministryofjustice/frontend'
import initTeamFilter from './teamFilter'
import initPduFilter from './pduFilter'
import initFileSizeLimit from './fileSizeLimit'
import initProjectsFilter from './projectFilter'
import initSupervisorSelect from './supervisorSelect'

govukFrontend.initAll()
mojFrontend.initAll()
initTeamFilter()
initPduFilter()
initFileSizeLimit()
initProjectsFilter()
initSupervisorSelect()
