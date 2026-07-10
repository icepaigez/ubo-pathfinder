import { describe, expect, it } from 'vitest';
import { solveEffectiveCompanyStakes } from '../matrix';
import { findUbos } from '../pathfinder';
import type { OwnershipEdge } from '../types';

const target = 'target';
const holdCo = 'holdco';

function edge(
  ownerId: string,
  ownerName: string,
  ownerType: 'person' | 'company',
  ownedId: string,
  ownedName: string,
  equityPct: number,
  votingPct?: number,
): OwnershipEdge {
  return {
    ownerId,
    ownerName,
    ownerType,
    ownedId,
    ownedName,
    equityPct,
    votingPct: votingPct ?? equityPct,
  };
}

describe('solveEffectiveCompanyStakes', () => {
  it('resolves effective target stakes through a company ring', () => {
    const companyA = 'company-a';
    const companyB = 'company-b';
    const edges = [
      edge(companyA, 'Company A', 'company', companyB, 'Company B', 60),
      edge(companyB, 'Company B', 'company', companyA, 'Company A', 20),
      edge(companyA, 'Company A', 'company', target, 'Target Corp', 40),
    ];

    const result = solveEffectiveCompanyStakes(edges, target, 'equity');

    expect(result.warnings).toHaveLength(0);
    expect(result.stakes.get(companyA)).toBeCloseTo(45.4545, 3);
    expect(result.stakes.get(companyB)).toBeCloseTo(9.0909, 3);
    expect(result.circularCompanies.has(companyA)).toBe(true);
    expect(result.circularCompanies.has(companyB)).toBe(true);
  });
});

describe('findUbos', () => {
  it('flags a person at or above the ownership threshold', () => {
    const edges = [edge('alice', 'Alice', 'person', target, 'Target Corp', 30)];

    const result = findUbos(edges, target, { threshold: 25, controlRuleEnabled: true });

    expect(result.ubos).toHaveLength(1);
    expect(result.ubos[0]?.ownerName).toBe('Alice');
    expect(result.ubos[0]?.totalEquity).toBeCloseTo(30);
  });

  it('sums direct and indirect ownership across multiple paths', () => {
    const edges = [
      edge('alice', 'Alice', 'person', target, 'Target Corp', 15),
      edge('alice', 'Alice', 'person', holdCo, 'Holding Co', 50),
      edge(holdCo, 'Holding Co', 'company', target, 'Target Corp', 30),
    ];

    const result = findUbos(edges, target, { threshold: 25, controlRuleEnabled: true });

    expect(result.ubos).toHaveLength(1);
    expect(result.ubos[0]?.totalEquity).toBeCloseTo(30);
    expect(result.ubos[0]?.paths).toHaveLength(2);
  });

  it('applies the 50% control rule for intermediate companies', () => {
    const edges = [
      edge('bob', 'Bob', 'person', holdCo, 'Holding Co', 51),
      edge(holdCo, 'Holding Co', 'company', target, 'Target Corp', 30),
    ];

    const result = findUbos(edges, target, { threshold: 25, controlRuleEnabled: true });

    expect(result.ubos).toHaveLength(1);
    expect(result.ubos[0]?.ownerName).toBe('Bob');
    expect(result.ubos[0]?.totalEquity).toBeCloseTo(30);
    expect(result.ubos[0]?.paths[0]?.ruleNotes).toContain('50% control rule applied');
  });

  it('uses proportional math when the control rule is disabled', () => {
    const edges = [
      edge('bob', 'Bob', 'person', holdCo, 'Holding Co', 51),
      edge(holdCo, 'Holding Co', 'company', target, 'Target Corp', 30),
    ];

    const result = findUbos(edges, target, { threshold: 25, controlRuleEnabled: false });

    expect(result.ubos).toHaveLength(0);
    expect(result.allPersons[0]?.totalEquity).toBeCloseTo(15.3);
  });

  it('tracks voting rights separately from equity', () => {
    const edges = [
      edge('charlie', 'Charlie', 'person', target, 'Target Corp', 10, 60),
    ];

    const result = findUbos(edges, target, { threshold: 25, controlRuleEnabled: true });

    expect(result.ubos).toHaveLength(1);
    expect(result.ubos[0]?.totalEquity).toBeCloseTo(10);
    expect(result.ubos[0]?.totalVoting).toBeCloseTo(60);
  });

  it('resolves circular ownership through the company network', () => {
    const companyA = 'company-a';
    const companyB = 'company-b';
    const edges = [
      edge('alice', 'Alice', 'person', companyA, 'Company A', 100),
      edge(companyA, 'Company A', 'company', companyB, 'Company B', 60),
      edge(companyB, 'Company B', 'company', companyA, 'Company A', 20),
      edge(companyA, 'Company A', 'company', target, 'Target Corp', 40),
    ];

    const result = findUbos(edges, target, { threshold: 25, controlRuleEnabled: true });

    expect(result.ubos).toHaveLength(1);
    expect(result.ubos[0]?.ownerName).toBe('Alice');
    expect(result.ubos[0]?.totalEquity).toBeCloseTo(45.4545, 3);
    expect(result.warnings.some((warning) => warning.includes('Circular ownership resolved'))).toBe(
      true,
    );
    expect(
      result.ubos[0]?.paths.some((path) =>
        path.ruleNotes.some((note) => note.includes('circular network')),
      ),
    ).toBe(true);
  });
});
