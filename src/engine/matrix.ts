import type { OwnershipEdge } from './types';

export interface CompanyStakeSolution {
  stakes: Map<string, number>;
  circularCompanies: Set<string>;
  warnings: string[];
}

function pctToFraction(pct: number): number {
  return pct / 100;
}

function collectCompanyIds(edges: OwnershipEdge[], targetId: string): string[] {
  const companyIds = new Set<string>([targetId]);

  for (const edge of edges) {
    if (edge.ownerType === 'company') {
      companyIds.add(edge.ownerId);
    }
    if (edge.ownerType === 'company' || edge.ownedId === targetId) {
      companyIds.add(edge.ownedId);
    }
  }

  return [...companyIds];
}

function getStakePct(edge: OwnershipEdge, stakeType: 'equity' | 'voting'): number {
  return stakeType === 'equity' ? edge.equityPct : edge.votingPct;
}

function createMatrix(size: number, fill = 0): number[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => fill));
}

function multiplyMatrixVector(matrix: number[][], vector: number[]): number[] {
  return matrix.map((row) => row.reduce((sum, value, index) => sum + value * (vector[index] ?? 0), 0));
}

function invertMatrix(matrix: number[][]): number[][] | null {
  const size = matrix.length;
  const augmented = matrix.map((row, rowIndex) => {
    const identityRow = Array.from({ length: size }, (_, columnIndex) =>
      columnIndex === rowIndex ? 1 : 0,
    );
    return [...row, ...identityRow];
  });

  for (let pivotIndex = 0; pivotIndex < size; pivotIndex += 1) {
    let pivotRow = pivotIndex;
    for (let rowIndex = pivotIndex + 1; rowIndex < size; rowIndex += 1) {
      if (Math.abs(augmented[rowIndex]?.[pivotIndex] ?? 0) > Math.abs(augmented[pivotRow]?.[pivotIndex] ?? 0)) {
        pivotRow = rowIndex;
      }
    }

    const pivotValue = augmented[pivotRow]?.[pivotIndex] ?? 0;
    if (Math.abs(pivotValue) < 1e-10) {
      return null;
    }

    if (pivotRow !== pivotIndex) {
      [augmented[pivotIndex], augmented[pivotRow]] = [augmented[pivotRow]!, augmented[pivotIndex]!];
    }

    const normalizedPivotRow = augmented[pivotIndex]!.map((value) => value / pivotValue);
    augmented[pivotIndex] = normalizedPivotRow;

    for (let rowIndex = 0; rowIndex < size; rowIndex += 1) {
      if (rowIndex === pivotIndex) continue;
      const factor = augmented[rowIndex]?.[pivotIndex] ?? 0;
      if (Math.abs(factor) < 1e-12) continue;
      augmented[rowIndex] = augmented[rowIndex]!.map(
        (value, columnIndex) => value - factor * (normalizedPivotRow[columnIndex] ?? 0),
      );
    }
  }

  return augmented.map((row) => row.slice(size));
}

function findCyclicCompanies(companyIds: string[], ownershipMatrix: number[][]): Set<string> {
  const cyclicCompanies = new Set<string>();
  const visited = new Set<number>();
  const stack = new Set<number>();

  function dfs(nodeIndex: number): void {
    visited.add(nodeIndex);
    stack.add(nodeIndex);

    for (let nextIndex = 0; nextIndex < companyIds.length; nextIndex += 1) {
      const weight = ownershipMatrix[nodeIndex]?.[nextIndex] ?? 0;
      if (weight <= 0) continue;

      if (stack.has(nextIndex)) {
        cyclicCompanies.add(companyIds[nodeIndex] ?? '');
        cyclicCompanies.add(companyIds[nextIndex] ?? '');
        continue;
      }

      if (!visited.has(nextIndex)) {
        dfs(nextIndex);
      }
    }

    stack.delete(nodeIndex);
  }

  for (let index = 0; index < companyIds.length; index += 1) {
    if (!visited.has(index)) {
      dfs(index);
    }
  }

  return cyclicCompanies;
}

export function solveEffectiveCompanyStakes(
  edges: OwnershipEdge[],
  targetId: string,
  stakeType: 'equity' | 'voting',
): CompanyStakeSolution {
  const companyIds = collectCompanyIds(edges, targetId);
  const indexById = new Map(companyIds.map((id, index) => [id, index]));
  const size = companyIds.length;
  const direct = Array.from({ length: size }, () => 0);
  const ownershipMatrix = createMatrix(size);

  for (const edge of edges) {
    const stakePct = getStakePct(edge, stakeType);
    if (stakePct <= 0) continue;

    if (edge.ownedId === targetId && edge.ownerType === 'company') {
      const ownerIndex = indexById.get(edge.ownerId);
      if (ownerIndex !== undefined) {
        direct[ownerIndex] = (direct[ownerIndex] ?? 0) + pctToFraction(stakePct);
      }
    }

    if (edge.ownerType !== 'company') continue;

    const ownerIndex = indexById.get(edge.ownerId);
    const ownedIndex = indexById.get(edge.ownedId);
    if (ownerIndex === undefined || ownedIndex === undefined) continue;
    if (edge.ownedId === targetId) continue;

    ownershipMatrix[ownerIndex]![ownedIndex] =
      (ownershipMatrix[ownerIndex]![ownedIndex] ?? 0) + pctToFraction(stakePct);
  }

  const identityMinusOwnership = createMatrix(size);
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      identityMinusOwnership[row]![column] =
        (row === column ? 1 : 0) - (ownershipMatrix[row]?.[column] ?? 0);
    }
  }

  const inverse = invertMatrix(identityMinusOwnership);
  if (!inverse) {
    return {
      stakes: new Map(),
      circularCompanies: new Set(),
      warnings: [
        'Circular ownership could not be resolved because the company network is singular.',
      ],
    };
  }

  const solved = multiplyMatrixVector(inverse, direct);
  const stakes = new Map<string, number>();
  companyIds.forEach((companyId, index) => {
    stakes.set(companyId, (solved[index] ?? 0) * 100);
  });

  return {
    stakes,
    circularCompanies: findCyclicCompanies(companyIds, ownershipMatrix),
    warnings: [],
  };
}
