import { findUbos } from './engine/pathfinder';
import type { OwnershipEdge, PathfinderResult } from './engine/types';
import { parseCsv, rowsToCsv } from './utils/csv';
import {
  createEmptyEdge,
  edgesFromCsvRows,
  edgesToCsvRows,
  getCompanyOptions,
  loadState,
  saveState,
  syncEdgeIds,
  validateEdges,
  type AppState,
} from './ui/state';

const CSV_HEADERS = [
  'owner_id',
  'owner_name',
  'owner_type',
  'owned_id',
  'owned_name',
  'equity_pct',
  'voting_pct',
];

let state: AppState = loadState() ?? {
  edges: [createEmptyEdge()],
  targetId: '',
  threshold: 25,
  controlRuleEnabled: true,
};

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing #app root');
const appRoot: HTMLDivElement = root;

render();

function render(): void {
  const companies = getCompanyOptions(state.edges);
  if (!state.targetId && companies.length > 0) {
    state.targetId = companies[0]?.id ?? '';
  }

  appRoot.innerHTML = `
    <header class="header">
      <div>
        <h1>UBO Pathfinder</h1>
        <p class="subtitle">Find ultimate beneficial owners from corporate ownership chains. All processing runs in your browser.</p>
      </div>
    </header>

    <section class="panel controls">
      <label>
        Target company
        <select id="target-select">
          ${companies
            .map(
              (company) =>
                `<option value="${escapeAttr(company.id)}" ${company.id === state.targetId ? 'selected' : ''}>${escapeHtml(company.name)}</option>`,
            )
            .join('')}
        </select>
      </label>
      <label>
        UBO threshold (%)
        <input id="threshold-input" type="number" min="0" max="100" step="0.1" value="${state.threshold}" />
      </label>
      <label class="checkbox">
        <input id="control-rule-input" type="checkbox" ${state.controlRuleEnabled ? 'checked' : ''} />
        Apply 50% control rule on intermediate companies
      </label>
      <div class="button-row">
        <button id="calculate-btn" class="primary">Calculate UBOs</button>
        <button id="add-row-btn">Add row</button>
        <button id="load-sample-btn">Load sample</button>
        <button id="clear-btn" class="danger">Clear all</button>
      </div>
    </section>

    <section class="tabs">
      <button class="tab active" data-tab="manual">Manual input</button>
      <button class="tab" data-tab="csv">CSV upload</button>
      <button class="tab" data-tab="json">JSON</button>
    </section>

    <section id="tab-manual" class="panel tab-panel active">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Owner</th>
              <th>Type</th>
              <th>Owns</th>
              <th>Equity %</th>
              <th>Voting %</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="edges-body">
            ${state.edges.map((edge, index) => edgeRowHtml(edge, index)).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section id="tab-csv" class="panel tab-panel">
      <p>Paste or upload a CSV with columns: owner_id, owner_name, owner_type, owned_id, owned_name, equity_pct, voting_pct</p>
      <textarea id="csv-input" rows="8" placeholder="owner_id,owner_name,owner_type,owned_id,owned_name,equity_pct,voting_pct"></textarea>
      <div class="button-row">
        <input id="csv-file-input" type="file" accept=".csv,text/csv" />
        <button id="import-csv-btn">Import CSV</button>
        <button id="export-csv-btn">Export CSV</button>
      </div>
    </section>

    <section id="tab-json" class="panel tab-panel">
      <p>Save or load your full project state as JSON.</p>
      <div class="button-row">
        <button id="export-json-btn">Download JSON</button>
        <input id="json-file-input" type="file" accept="application/json,.json" />
      </div>
    </section>

    <section id="results" class="panel results hidden"></section>
  `;

  bindEvents();
}

function bindEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      document.querySelectorAll('.tab').forEach((el) => el.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((el) => el.classList.remove('active'));
      tab.classList.add('active');
      document.querySelector(`#tab-${tabName}`)?.classList.add('active');
    });
  });

  document.querySelector<HTMLSelectElement>('#target-select')?.addEventListener('change', (event) => {
    state.targetId = (event.target as HTMLSelectElement).value;
    persist();
  });

  document.querySelector<HTMLInputElement>('#threshold-input')?.addEventListener('input', (event) => {
    state.threshold = Number((event.target as HTMLInputElement).value);
    persist();
  });

  document.querySelector<HTMLInputElement>('#control-rule-input')?.addEventListener('change', (event) => {
    state.controlRuleEnabled = (event.target as HTMLInputElement).checked;
    persist();
  });

  document.querySelector<HTMLButtonElement>('#add-row-btn')?.addEventListener('click', () => {
    state.edges.push(createEmptyEdge());
    persist();
    render();
  });

  document.querySelector<HTMLButtonElement>('#load-sample-btn')?.addEventListener('click', () => {
    state.edges = [
      {
        ownerId: 'alice',
        ownerName: 'Alice',
        ownerType: 'person',
        ownedId: 'target',
        ownedName: 'Target Corp',
        equityPct: 15,
        votingPct: 15,
      },
      {
        ownerId: 'alice',
        ownerName: 'Alice',
        ownerType: 'person',
        ownedId: 'holdco',
        ownedName: 'Holding Co',
        equityPct: 50,
        votingPct: 50,
      },
      {
        ownerId: 'holdco',
        ownerName: 'Holding Co',
        ownerType: 'company',
        ownedId: 'target',
        ownedName: 'Target Corp',
        equityPct: 30,
        votingPct: 30,
      },
      {
        ownerId: 'bob',
        ownerName: 'Bob',
        ownerType: 'person',
        ownedId: 'holdco',
        ownedName: 'Holding Co',
        equityPct: 51,
        votingPct: 51,
      },
      {
        ownerId: 'charlie',
        ownerName: 'Charlie',
        ownerType: 'person',
        ownedId: 'target',
        ownedName: 'Target Corp',
        equityPct: 10,
        votingPct: 60,
      },
    ];
    state.targetId = 'target';
    persist();
    render();
    calculate();
  });

  document.querySelector<HTMLButtonElement>('#clear-btn')?.addEventListener('click', () => {
    state = {
      edges: [createEmptyEdge()],
      targetId: '',
      threshold: 25,
      controlRuleEnabled: true,
    };
    persist();
    render();
  });

  document.querySelector<HTMLButtonElement>('#calculate-btn')?.addEventListener('click', calculate);

  document.querySelector<HTMLButtonElement>('#import-csv-btn')?.addEventListener('click', () => {
    const text = document.querySelector<HTMLTextAreaElement>('#csv-input')?.value ?? '';
    importCsvText(text);
  });

  document.querySelector<HTMLInputElement>('#csv-file-input')?.addEventListener('change', async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    importCsvText(await file.text());
  });

  document.querySelector<HTMLButtonElement>('#export-csv-btn')?.addEventListener('click', () => {
    const csv = rowsToCsv(edgesToCsvRows(state.edges.map(syncEdgeIds)), CSV_HEADERS);
    downloadFile('ownership.csv', csv, 'text/csv');
  });

  document.querySelector<HTMLButtonElement>('#export-json-btn')?.addEventListener('click', () => {
    downloadFile('ubo-project.json', JSON.stringify(state, null, 2), 'application/json');
  });

  document.querySelector<HTMLInputElement>('#json-file-input')?.addEventListener('change', async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const loaded = JSON.parse(await file.text()) as AppState;
      state = loaded;
      persist();
      render();
    } catch {
      showResultsPanel(['Invalid JSON file.'], null);
    }
  });

  document.querySelectorAll<HTMLInputElement>('[data-edge-field]').forEach((input) => {
    input.addEventListener('input', handleEdgeInput);
    input.addEventListener('change', handleEdgeInput);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-remove-row]').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.removeRow);
      state.edges.splice(index, 1);
      if (state.edges.length === 0) state.edges.push(createEmptyEdge());
      persist();
      render();
    });
  });
}

function handleEdgeInput(event: Event): void {
  const input = event.target as HTMLInputElement;
  const index = Number(input.dataset.edgeIndex);
  const field = input.dataset.edgeField as keyof AppState['edges'][number];
  const edge = state.edges[index];
  if (!edge || !field) return;

  if (field === 'ownerType') {
    edge.ownerType = input.value as 'person' | 'company';
  } else if (field === 'equityPct' || field === 'votingPct') {
    edge[field] = Number(input.value);
  } else {
    edge[field] = input.value as never;
  }

  if (field === 'ownerName' || field === 'ownedName') {
    if (field === 'ownerName') edge.ownerId = edge.ownerId || slugify(edge.ownerName);
    if (field === 'ownedName') edge.ownedId = edge.ownedId || slugify(edge.ownedName);
  }

  persist();
}

function importCsvText(text: string): void {
  try {
    const rows = parseCsv(text);
    state.edges = edgesFromCsvRows(rows);
    if (state.edges.length === 0) state.edges = [createEmptyEdge()];
    persist();
    render();
    showResultsPanel(['CSV imported. Review rows, pick target company, then calculate.'], null);
  } catch {
    showResultsPanel(['Could not parse CSV. Check column headers and formatting.'], null);
  }
}

function calculate(): void {
  const normalizedEdges = state.edges.map(syncEdgeIds);
  const errors = validateEdges(normalizedEdges, state.targetId);

  if (errors.length > 0) {
    showResultsPanel(errors, null);
    return;
  }

  const result = findUbos(normalizedEdges, state.targetId, {
    threshold: state.threshold,
    controlRuleEnabled: state.controlRuleEnabled,
  });

  showResultsPanel(result.warnings, result);
}

function showResultsPanel(messages: string[], result: PathfinderResult | null): void {
  const panel = document.querySelector<HTMLDivElement>('#results');
  if (!panel) return;

  panel.classList.remove('hidden');

  if (!result) {
    panel.innerHTML = `
      <h2>Messages</h2>
      <ul>${messages.map((message) => `<li>${escapeHtml(message)}</li>`).join('')}</ul>
    `;
    return;
  }

  const uboRows = result.ubos
    .map(
      (person) => `
        <tr>
          <td>${escapeHtml(person.ownerName)}</td>
          <td>${formatPct(person.totalEquity)}</td>
          <td>${formatPct(person.totalVoting)}</td>
          <td>${person.paths.length}</td>
        </tr>
      `,
    )
    .join('');

  const pathDetails = result.ubos
    .map((person) => {
      const paths = person.paths
        .map(
          (path) => `
            <li>
              <strong>${escapeHtml(path.path.join(' → '))}</strong>
              — equity ${formatPct(path.equityContribution)}, voting ${formatPct(path.votingContribution)}
              ${path.ruleNotes.length ? `<em>(${escapeHtml(path.ruleNotes.join(', '))})</em>` : ''}
            </li>
          `,
        )
        .join('');

      return `
        <details>
          <summary>${escapeHtml(person.ownerName)} (${formatPct(person.totalEquity)} equity / ${formatPct(person.totalVoting)} voting)</summary>
          <ul>${paths}</ul>
        </details>
      `;
    })
    .join('');

  const nonUboSection =
    result.allPersons.length > result.ubos.length
      ? `
        <h3>Below threshold</h3>
        <ul>
          ${result.allPersons
            .filter((person) => !result.ubos.includes(person))
            .map(
              (person) =>
                `<li>${escapeHtml(person.ownerName)} — ${formatPct(person.totalEquity)}% equity, ${formatPct(person.totalVoting)}% voting</li>`,
            )
            .join('')}
        </ul>
      `
      : '';

  panel.innerHTML = `
    <h2>Results</h2>
    ${messages.length ? `<ul class="warnings">${messages.map((message) => `<li>${escapeHtml(message)}</li>`).join('')}</ul>` : ''}
    ${
      result.ubos.length
        ? `
          <p class="success">${result.ubos.length} ultimate beneficial owner(s) found at ≥ ${state.threshold}% threshold.</p>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Person</th><th>Total equity %</th><th>Total voting %</th><th>Paths</th></tr>
              </thead>
              <tbody>${uboRows}</tbody>
            </table>
          </div>
          <h3>Path breakdown</h3>
          ${pathDetails}
        `
        : '<p class="warning">No ultimate beneficial owners met the threshold.</p>'
    }
    ${nonUboSection}
  `;
}

function edgeRowHtml(edge: OwnershipEdge, index: number): string {
  return `
    <tr>
      <td><input data-edge-index="${index}" data-edge-field="ownerName" value="${escapeAttr(edge.ownerName)}" placeholder="Alice" /></td>
      <td>
        <select data-edge-index="${index}" data-edge-field="ownerType">
          <option value="person" ${edge.ownerType === 'person' ? 'selected' : ''}>Person</option>
          <option value="company" ${edge.ownerType === 'company' ? 'selected' : ''}>Company</option>
        </select>
      </td>
      <td><input data-edge-index="${index}" data-edge-field="ownedName" value="${escapeAttr(edge.ownedName)}" placeholder="Target Corp" /></td>
      <td><input data-edge-index="${index}" data-edge-field="equityPct" type="number" min="0" max="100" step="0.1" value="${edge.equityPct}" /></td>
      <td><input data-edge-index="${index}" data-edge-field="votingPct" type="number" min="0" max="100" step="0.1" value="${edge.votingPct}" placeholder="same as equity" /></td>
      <td><button data-remove-row="${index}" class="danger" type="button">Remove</button></td>
    </tr>
  `;
}

function persist(): void {
  saveState(state);
}

function formatPct(value: number): string {
  return `${value.toFixed(2)}%`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
