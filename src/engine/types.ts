export type OwnerType = 'person' | 'company';

export interface OwnershipEdge {
  ownerId: string;
  ownerName: string;
  ownerType: OwnerType;
  ownedId: string;
  ownedName: string;
  equityPct: number;
  votingPct: number;
}

export interface PathContribution {
  path: string[];
  equityContribution: number;
  votingContribution: number;
  ruleNotes: string[];
}

export interface PersonOwnership {
  ownerId: string;
  ownerName: string;
  totalEquity: number;
  totalVoting: number;
  paths: PathContribution[];
}

export interface PathfinderOptions {
  threshold: number;
  controlRuleEnabled: boolean;
}

export interface PathfinderResult {
  ubos: PersonOwnership[];
  allPersons: PersonOwnership[];
  warnings: string[];
}
