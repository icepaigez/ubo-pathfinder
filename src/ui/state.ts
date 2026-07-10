import type { OwnershipEdge } from '../engine/types';

export interface AppState {
  edges: OwnershipEdge[];
  targetId: string;
  threshold: number;
  controlRuleEnabled: boolean;
}

const STORAGE_KEY = 'ubo-pathfinder-state';

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppState;
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function createEmptyEdge(): OwnershipEdge {
  return {
    ownerId: '',
    ownerName: '',
    ownerType: 'person',
    ownedId: '',
    ownedName: '',
    equityPct: 0,
    votingPct: 0,
  };
}

export function edgesFromCsvRows(rows: Record<string, string>[]): OwnershipEdge[] {
  return rows.map((row) => {
    const equityPct = Number(row.equity_pct ?? row.equity ?? '0');
    const votingRaw = row.voting_pct ?? row.voting ?? '';
    const votingPct = votingRaw === '' ? equityPct : Number(votingRaw);

    return {
      ownerId: row.owner_id ?? slugify(row.owner_name ?? 'owner'),
      ownerName: row.owner_name ?? '',
      ownerType: normalizeOwnerType(row.owner_type ?? 'person'),
      ownedId: row.owned_id ?? slugify(row.owned_name ?? 'owned'),
      ownedName: row.owned_name ?? '',
      equityPct,
      votingPct,
    };
  });
}

export function edgesToCsvRows(edges: OwnershipEdge[]): Record<string, string>[] {
  return edges.map((edge) => ({
    owner_id: edge.ownerId,
    owner_name: edge.ownerName,
    owner_type: edge.ownerType,
    owned_id: edge.ownedId,
    owned_name: edge.ownedName,
    equity_pct: String(edge.equityPct),
    voting_pct: String(edge.votingPct),
  }));
}

export function getCompanyOptions(edges: OwnershipEdge[]): { id: string; name: string }[] {
  const companies = new Map<string, string>();

  for (const edge of edges) {
    if (edge.ownerType === 'company' && edge.ownerId) {
      companies.set(edge.ownerId, edge.ownerName || edge.ownerId);
    }
    if (edge.ownedId) {
      companies.set(edge.ownedId, edge.ownedName || edge.ownedId);
    }
  }

  return [...companies.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function normalizeOwnerType(value: string): 'person' | 'company' {
  const normalized = value.trim().toLowerCase();
  return normalized === 'company' ? 'company' : 'person';
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function syncEdgeIds(edge: OwnershipEdge): OwnershipEdge {
  return {
    ...edge,
    ownerId: edge.ownerId || slugify(edge.ownerName),
    ownedId: edge.ownedId || slugify(edge.ownedName),
    votingPct: edge.votingPct || edge.equityPct,
  };
}

export function validateEdges(edges: OwnershipEdge[], targetId: string): string[] {
  const errors: string[] = [];

  if (!targetId) {
    errors.push('Pick a target company.');
  }

  if (edges.length === 0) {
    errors.push('Add at least one ownership row.');
  }

  edges.forEach((edge, index) => {
    const row = index + 1;
    if (!edge.ownerName.trim()) errors.push(`Row ${row}: owner name is required.`);
    if (!edge.ownedName.trim()) errors.push(`Row ${row}: owned entity name is required.`);
    if (edge.equityPct < 0 || edge.equityPct > 100) {
      errors.push(`Row ${row}: equity % must be between 0 and 100.`);
    }
    if (edge.votingPct < 0 || edge.votingPct > 100) {
      errors.push(`Row ${row}: voting % must be between 0 and 100.`);
    }
    if (edge.ownerId && edge.ownedId && edge.ownerId === edge.ownedId) {
      errors.push(`Row ${row}: owner and owned entity cannot be the same.`);
    }
  });

  return errors;
}
