import { Factory } from 'fishery'
import { IncentivesSchemeDetails } from '../../@types/shared'

export default Factory.define<IncentivesSchemeDetails>(() => ({
  currentDiscount: 'PT5H30M',
  maximumDiscount: 'PT25H',
  projectedDiscount: 'PT25H',
  qualifyingThreshold: 'PT25H',
  qualifyingTimeWorked: 'PT36H',
  status: 'QUALIFYING',
  totalRequirement: 'PT100H',
  totalTimeWorked: 'PT36H',
}))
