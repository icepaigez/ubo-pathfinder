import { solveEffectiveCompanyStakes } from './matrix';
import type {
  OwnershipEdge,
  PathContribution,
  PathfinderOptions,
  PathfinderResult,
  PersonOwnership,
} from './types';

function pctToFraction(pct: number): number {
  return pct / 100;
}

function fractionToPct(fraction: number): number {
  return fraction * 100;
}

function personStakeMultiplier(
  ownerStakePct: number,
  controlRuleEnabled: boolean,
  isIntermediateLayer: boolean,
): { multiplier: number; controlApplied: boolean } {
  if (controlRuleEnabled && isIntermediateLayer && ownerStakePct > 50) {
    return { multiplier: 1, controlApplied: true };
  }
  return { multiplier: pctToFraction(ownerStakePct), controlApplied: false };
}

function getIncomingEdges(edges: OwnershipEdge[], ownedId: string): OwnershipEdge[] {
  return edges.filter((edge) => edge.ownedId === ownedId);
}

function collectAcyclicPaths(
  edges: OwnershipEdge[],
  targetId: string,
  targetName: string,
  options: PathfinderOptions,
): Map<string, PathContribution[]> {
  const pathsByPerson = new Map<string, PathContribution[]>();

  function addPath(
    ownerId: string,
    path: string[],
    equityContribution: number,
    votingContribution: number,
    ruleNotes: string[],
  ): void {
    const existing = pathsByPerson.get(ownerId) ?? [];
    existing.push({
      path,
      equityContribution,
      votingContribution,
      ruleNotes,
    });
    pathsByPerson.set(ownerId, existing);
  }

  function traverse(
    currentId: string,
    targetSliceEquity: number,
    targetSliceVoting: number,
    pathNames: string[],
    visitedCompanies: Set<string>,
    isTarget: boolean,
  ): void {
    for (const edge of getIncomingEdges(edges, currentId)) {
      const nextPath = [edge.ownerName, ...pathNames];
      const ruleNotes: string[] = [];
      const isIntermediateLayer = !isTarget;

      if (edge.ownerType === 'person') {
        const equityStake = personStakeMultiplier(
          edge.equityPct,
          options.controlRuleEnabled,
          isIntermediateLayer,
        );
        const votingStake = personStakeMultiplier(
          edge.votingPct,
          options.controlRuleEnabled,
          isIntermediateLayer,
        );

        if (equityStake.controlApplied || votingStake.controlApplied) {
          ruleNotes.push('50% control rule applied');
        }

        addPath(
          edge.ownerId,
          nextPath,
          fractionToPct(targetSliceEquity * equityStake.multiplier),
          fractionToPct(targetSliceVoting * votingStake.multiplier),
          ruleNotes,
        );
        continue;
      }

      if (visitedCompanies.has(edge.ownerId)) {
        continue;
      }

      const nextVisited = new Set(visitedCompanies);
      nextVisited.add(edge.ownerId);

      traverse(
        edge.ownerId,
        targetSliceEquity * pctToFraction(edge.equityPct),
        targetSliceVoting * pctToFraction(edge.votingPct),
        nextPath,
        nextVisited,
        false,
      );
    }
  }

  traverse(targetId, 1, 1, [targetName], new Set(), true);
  return pathsByPerson;
}

function attributeCompanyStakesToPersons(
  edges: OwnershipEdge[],
  targetId: string,
  companyStakes: Map<string, number>,
  stakeType: 'equity' | 'voting',
  options: PathfinderOptions,
): Map<string, { amount: number; notes: string[]; companyName: string }[]> {
  const attributions = new Map<string, { amount: number; notes: string[]; companyName: string }[]>();

  for (const [companyId, stakePct] of companyStakes) {
    if (companyId === targetId || stakePct <= 0) continue;

    for (const edge of getIncomingEdges(edges, companyId)) {
      if (edge.ownerType !== 'person') continue;

      const ownerStakePct = stakeType === 'equity' ? edge.equityPct : edge.votingPct;
      const stake = personStakeMultiplier(ownerStakePct, options.controlRuleEnabled, true);
      const notes: string[] = [];
      if (stake.controlApplied) {
        notes.push('50% control rule applied');
      }

      const amount = stakePct * stake.multiplier;
      const existing = attributions.get(edge.ownerId) ?? [];
      existing.push({
        amount,
        notes,
        companyName: edge.ownedName,
      });
      attributions.set(edge.ownerId, existing);
    }
  }

  return attributions;
}

export function findUbos(
  edges: OwnershipEdge[],
  targetId: string,
  options: PathfinderOptions,
): PathfinderResult {
  const warnings: string[] = [];
  const personMap = new Map<string, PersonOwnership>();

  const targetName =
    edges.find((edge) => edge.ownedId === targetId)?.ownedName ?? targetId;

  const equitySolution = solveEffectiveCompanyStakes(edges, targetId, 'equity');
  const votingSolution = solveEffectiveCompanyStakes(edges, targetId, 'voting');
  warnings.push(...equitySolution.warnings, ...votingSolution.warnings);

  const circularCompanies = new Set([
    ...equitySolution.circularCompanies,
    ...votingSolution.circularCompanies,
  ]);
  if (circularCompanies.size > 0) {
    warnings.push(
      `Circular ownership resolved through ${circularCompanies.size} company node(s) in the network.`,
    );
  }

  function ensurePerson(ownerId: string, ownerName: string): PersonOwnership {
    const existing = personMap.get(ownerId);
    if (existing) return existing;

    const created: PersonOwnership = {
      ownerId,
      ownerName,
      totalEquity: 0,
      totalVoting: 0,
      paths: [],
    };
    personMap.set(ownerId, created);
    return created;
  }

  for (const edge of getIncomingEdges(edges, targetId)) {
    if (edge.ownerType !== 'person') continue;
    const person = ensurePerson(edge.ownerId, edge.ownerName);
    person.totalEquity += edge.equityPct;
    person.totalVoting += edge.votingPct;
    person.paths.push({
      path: [edge.ownerName, targetName],
      equityContribution: edge.equityPct,
      votingContribution: edge.votingPct,
      ruleNotes: [],
    });
  }

  const equityAttributions = attributeCompanyStakesToPersons(
    edges,
    targetId,
    equitySolution.stakes,
    'equity',
    options,
  );
  const votingAttributions = attributeCompanyStakesToPersons(
    edges,
    targetId,
    votingSolution.stakes,
    'voting',
    options,
  );

  const ownerIds = new Set([...equityAttributions.keys(), ...votingAttributions.keys()]);

  for (const ownerId of ownerIds) {
    const ownerName =
      edges.find((edge) => edge.ownerId === ownerId && edge.ownerType === 'person')?.ownerName ??
      ownerId;
    const person = ensurePerson(ownerId, ownerName);

    const equityItems = equityAttributions.get(ownerId) ?? [];
    const votingItems = votingAttributions.get(ownerId) ?? [];
    const equityTotal = equityItems.reduce((sum, item) => sum + item.amount, 0);
    const votingTotal = votingItems.reduce((sum, item) => sum + item.amount, 0);

    person.totalEquity += equityTotal;
    person.totalVoting += votingTotal;

    const companyNames = new Set([
      ...equityItems.map((item) => item.companyName),
      ...votingItems.map((item) => item.companyName),
    ]);

    for (const companyName of companyNames) {
      const equityAmount = equityItems
        .filter((item) => item.companyName === companyName)
        .reduce((sum, item) => sum + item.amount, 0);
      const votingAmount = votingItems
        .filter((item) => item.companyName === companyName)
        .reduce((sum, item) => sum + item.amount, 0);
      const notes = [
        ...new Set(
          [...equityItems, ...votingItems]
            .filter((item) => item.companyName === companyName)
            .flatMap((item) => item.notes),
        ),
      ];

  const companyId =
    edges.find((edge) => edge.ownedName === companyName)?.ownedId ?? companyName;

      const hasCircularCompanyStake = circularCompanies.has(companyId);
      if (hasCircularCompanyStake) {
        notes.push('includes circular network resolution');
      }

      person.paths.push({
        path: [ownerName, companyName, targetName],
        equityContribution: equityAmount,
        votingContribution: votingAmount,
        ruleNotes: notes,
      });
    }
  }

  const acyclicPaths = collectAcyclicPaths(edges, targetId, targetName, options);
  for (const [ownerId, paths] of acyclicPaths) {
    const person = personMap.get(ownerId);
    if (!person) continue;

    const acyclicEquity = paths.reduce((sum, path) => sum + path.equityContribution, 0);
    const acyclicVoting = paths.reduce((sum, path) => sum + path.votingContribution, 0);
    const equityDelta = person.totalEquity - acyclicEquity;
    const votingDelta = person.totalVoting - acyclicVoting;

    if (Math.abs(equityDelta) > 0.01 || Math.abs(votingDelta) > 0.01) {
      person.paths.push({
        path: [person.ownerName, 'circular network', targetName],
        equityContribution: equityDelta,
        votingContribution: votingDelta,
        ruleNotes: ['circular network uplift beyond acyclic paths'],
      });
    }
  }

  const allPersons = [...personMap.values()].sort((a, b) => b.totalEquity - a.totalEquity);
  const ubos = allPersons.filter(
    (person) =>
      person.totalEquity >= options.threshold || person.totalVoting >= options.threshold,
  );

  return { ubos, allPersons, warnings };
}
