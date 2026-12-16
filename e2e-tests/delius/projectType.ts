import { PlacementType } from '../fixtures/testOptions'

const projectTypesByPlacementType = {
  individual: 'Individual Placement - ICP (Individual Community Placement)',
  ete: 'ETE - HMPPS Portal',
  induction: 'UPW PoP Induction',
  otherEte: 'ETE- Contracted Provider',
} satisfies Partial<Record<PlacementType, string>>

type PlacementTypeWithProjectType = keyof typeof projectTypesByPlacementType

export default function getProjectType(placementType: PlacementTypeWithProjectType): { projectType: string }
export default function getProjectType(placementType: PlacementType): { projectType?: string }
export default function getProjectType(placementType: PlacementType): { projectType?: string } {
  const widened: Partial<Record<PlacementType, string>> = projectTypesByPlacementType
  return { projectType: widened[placementType] }
}
