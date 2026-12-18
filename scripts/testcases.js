#!/usr/bin/env node
// Checks the test cases in testcases/ and rebuilds testcases.csv and COVERAGE.md from them.
//   npm run testcases            check, then rewrite the CSV and COVERAGE.md
//   npm run testcases -- --check check only; fails if a case is malformed or the generated files are stale
// No dependencies, so it runs before `npm ci`.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'testcases');
const SKIP = new Set(['README.md', 'COVERAGE.md', 'known-issues.md']);
const FOLDER_PREFIX = {
  ui: 'UI',
  functional: 'FN',
  data: 'DATA',
  sync: 'SYNC',
  e2e: 'E2E',
  nonfunctional: 'NFR',
  release: 'REL',
};
const PRIORITIES = ['P1', 'P2', 'P3'];
const TYPES = [
  'Functional', 'Negative', 'Boundary', 'UI', 'Usability', 'Localisation', 'Regression',
  'Data integrity', 'Performance', 'Reliability', 'Security', 'Compatibility',
];
const BUILDS = ['pilot', 'demo', 'firebase'];
const RESULT_COLUMNS = ['Result', 'Executed by', 'Date', 'App version', 'Defect'];
const HEADING = /^### ([A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3}) · (.+)$/;

function listCaseFiles(root = ROOT) {
  const files = [];
  for (const folder of Object.keys(FOLDER_PREFIX)) {
    const dir = path.join(root, folder);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (name.endsWith('.md') && !SKIP.has(name)) files.push(path.join(folder, name));
    }
  }
  return files;
}

function readTraceKeys(root = ROOT) {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const keys = new Set();
  for (const m of readme.matchAll(/^\| `([A-Z0-9-]+)` \|/gm)) keys.add(m[1]);
  return keys;
}

function splitList(cell) {
  return cell.split(',').map((s) => s.trim()).filter(Boolean);
}

function parseFile(rel, text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const cases = [];
  let cur = null;
  let section = null;
  const flush = () => {
    if (cur) cases.push(cur);
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = HEADING.exec(line);
    if (h) {
      flush();
      cur = {
        id: h[1], title: h[2].trim(), file: rel, line: i + 1,
        meta: null, preconditions: '', steps: [], expected: [], notes: '',
      };
      section = null;
      continue;
    }
    if (!cur) continue;
    if (/^#{1,3} /.test(line)) {
      // a heading that is not a case ends the current case
      flush();
      cur = null;
      continue;
    }
    if (!cur.meta && /^\| *Priority *\|/.test(line)) {
      const row = lines[i + 2] || '';
      const cells = row.split('|').slice(1, -1).map((c) => c.trim());
      cur.meta = {
        priority: cells[0] || '', type: cells[1] || '', automation: cells[2] || '',
        trace: splitList(cells[3] || ''), build: cells[4] || '',
      };
      i += 2;
      continue;
    }
    let m;
    if ((m = /^\*\*Preconditions:\*\* *(.*)$/.exec(line))) {
      section = 'preconditions';
      cur.preconditions = m[1].trim();
      continue;
    }
    if (/^\*\*Steps:\*\*/.test(line)) { section = 'steps'; continue; }
    if (/^\*\*Expected:\*\*/.test(line)) { section = 'expected'; continue; }
    if ((m = /^\*\*Notes:\*\* *(.*)$/.exec(line))) {
      section = 'notes';
      cur.notes = m[1].trim();
      continue;
    }
    if (!line.trim()) continue;
    if (section === 'steps') {
      const s = /^\s*\d+\.\s+(.*)$/.exec(line);
      if (s) cur.steps.push(s[1].trim());
      else if (cur.steps.length) cur.steps[cur.steps.length - 1] += ' ' + line.trim();
    } else if (section === 'expected') {
      const s = /^\s*-\s+(.*)$/.exec(line);
      if (s) cur.expected.push(s[1].trim());
      else if (cur.expected.length) cur.expected[cur.expected.length - 1] += ' ' + line.trim();
    } else if (section === 'preconditions') {
      cur.preconditions += ' ' + line.trim();
    } else if (section === 'notes') {
      cur.notes += (cur.notes ? ' ' : '') + line.trim();
    }
  }
  flush();
  return cases;
}

function loadCases(root = ROOT) {
  const all = [];
  const errors = [];
  for (const rel of listCaseFiles(root)) {
    const text = fs.readFileSync(path.join(root, rel), 'utf8');
    const cases = parseFile(rel, text);
    if (!cases.length) errors.push(`${rel}: no test cases found`);
    // a "### " line that looks like a case but does not match the heading format
    text.split('\n').forEach((l, i) => {
      if (/^### [A-Z]+-/.test(l) && !HEADING.test(l)) {
        errors.push(`${rel}:${i + 1}: heading must be "### <ID> · <title>" with a 3-digit number`);
      }
    });
    all.push(...cases);
  }
  return { cases: all, errors };
}

function validate(cases, traceKeys) {
  const errors = [];
  const seen = new Map();
  for (const c of cases) {
    const where = `${c.file}:${c.line} ${c.id}`;
    const folder = c.file.split(path.sep)[0].split('/')[0];
    const want = FOLDER_PREFIX[folder];
    if (c.id.split('-')[0] !== want) errors.push(`${where}: IDs in ${folder}/ start with ${want}-`);
    if (seen.has(c.id)) errors.push(`${where}: duplicate ID, also at ${seen.get(c.id)}`);
    else seen.set(c.id, `${c.file}:${c.line}`);
    if (!c.meta) {
      errors.push(`${where}: missing the Priority | Type | Automation | Trace | Build table`);
    } else {
      const m = c.meta;
      if (!PRIORITIES.includes(m.priority)) errors.push(`${where}: priority "${m.priority}" is not P1, P2 or P3`);
      if (!TYPES.includes(m.type)) errors.push(`${where}: type "${m.type}" is not one of: ${TYPES.join(', ')}`);
      if (!/^(Manual|Unit: \S+|Manual \+ Unit: \S+)/.test(m.automation)) {
        errors.push(`${where}: automation "${m.automation}" must be Manual, Unit: <file> or Manual + Unit: <file>`);
      }
      const unit = /Unit: (\S+)/.exec(m.automation);
      // demo and firebase tests live on their own branches until merged
      if (unit && m.build === 'pilot' && !fs.existsSync(path.join(ROOT, '..', unit[1]))) {
        errors.push(`${where}: automation names ${unit[1]}, which does not exist on this branch`);
      }
      if (!m.trace.length) errors.push(`${where}: no trace key`);
      for (const t of m.trace) {
        if (!traceKeys.has(t)) errors.push(`${where}: trace key ${t} is not in the README trace table`);
      }
      if (!BUILDS.includes(m.build)) errors.push(`${where}: build "${m.build}" is not pilot, demo or firebase`);
    }
    if (!c.preconditions) errors.push(`${where}: no preconditions`);
    if (!c.steps.length) errors.push(`${where}: no numbered steps`);
    if (!c.expected.length) errors.push(`${where}: no expected results`);
  }
  return errors;
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function area(id) {
  return id.replace(/-\d{3}$/, '');
}

function toCsv(cases) {
  const head = [
    'ID', 'Area', 'File', 'Title', 'Priority', 'Type', 'Automation', 'Trace', 'Build',
    'Preconditions', 'Steps', 'Expected', 'Notes', ...RESULT_COLUMNS,
  ];
  const rows = [head];
  for (const c of cases) {
    const m = c.meta || { priority: '', type: '', automation: '', trace: [], build: '' };
    rows.push([
      c.id, area(c.id), c.file.split(path.sep).join('/'), c.title, m.priority, m.type, m.automation,
      m.trace.join(', '), m.build, c.preconditions,
      c.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
      c.expected.map((s) => `- ${s}`).join('\n'),
      c.notes, '', '', '', '', '',
    ]);
  }
  // BOM so Excel opens the ₹ and Tamil text as UTF-8
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function toCoverage(cases, traceKeys) {
  const out = [];
  out.push('# Test case coverage');
  out.push('');
  out.push('Generated by `npm run testcases` from the case files. Do not edit by hand.');
  out.push('');
  const total = cases.length;
  const byP = (list, p) => list.filter((c) => c.meta && c.meta.priority === p).length;
  out.push(`**${total} cases**: ${PRIORITIES.map((p) => `${byP(cases, p)} ${p}`).join(', ')}. ` +
    `Automated in part or full: ${cases.filter((c) => c.meta && /Unit:/.test(c.meta.automation)).length}.`);
  out.push('');
  out.push('## By area');
  out.push('');
  out.push('| Area | File | Cases | P1 | P2 | P3 | Builds |');
  out.push('|---|---|---|---|---|---|---|');
  const areas = [];
  for (const c of cases) if (!areas.includes(area(c.id))) areas.push(area(c.id));
  for (const a of areas) {
    const list = cases.filter((c) => area(c.id) === a);
    const files = [...new Set(list.map((c) => c.file.split(path.sep).join('/')))];
    const builds = [...new Set(list.map((c) => c.meta && c.meta.build))].filter(Boolean).join(', ');
    out.push(`| \`${a}\` | ${files.map((f) => `[${f}](${f})`).join(', ')} | ${list.length} | ` +
      `${byP(list, 'P1')} | ${byP(list, 'P2')} | ${byP(list, 'P3')} | ${builds} |`);
  }
  out.push('');
  out.push('## By requirement');
  out.push('');
  out.push('Keys are defined in the README. A key with no cases is a gap.');
  out.push('');
  out.push('| Key | Cases | IDs |');
  out.push('|---|---|---|');
  for (const k of traceKeys) {
    const ids = cases.filter((c) => c.meta && c.meta.trace.includes(k)).map((c) => c.id);
    out.push(`| \`${k}\` | ${ids.length || '**0 (gap)**'} | ${ids.join(', ')} |`);
  }
  out.push('');
  return out.join('\n');
}

function run(argv = process.argv.slice(2), root = ROOT) {
  const check = argv.includes('--check');
  const traceKeys = readTraceKeys(root);
  const { cases, errors: parseErrors } = loadCases(root);
  const errors = [...parseErrors, ...validate(cases, traceKeys)];
  const csv = toCsv(cases);
  const coverage = toCoverage(cases, traceKeys);
  const csvPath = path.join(root, 'testcases.csv');
  const covPath = path.join(root, 'COVERAGE.md');
  if (check) {
    // line endings are ignored so a Windows checkout with autocrlf still passes
    const lf = (t) => t.replace(/\r\n/g, '\n');
    const read = (p) => (fs.existsSync(p) ? lf(fs.readFileSync(p, 'utf8')) : null);
    if (read(csvPath) !== lf(csv)) errors.push('testcases.csv is out of date: run npm run testcases');
    if (read(covPath) !== lf(coverage)) errors.push('COVERAGE.md is out of date: run npm run testcases');
  }
  return { cases, errors, csv, coverage, csvPath, covPath, check };
}

if (require.main === module) {
  const r = run();
  if (r.errors.length) {
    console.error(r.errors.join('\n'));
    console.error(`\n${r.errors.length} problem(s) in testcases/`);
    process.exit(1);
  }
  if (!r.check) {
    fs.writeFileSync(r.csvPath, r.csv);
    fs.writeFileSync(r.covPath, r.coverage);
  }
  console.log(`${r.cases.length} test cases OK${r.check ? '' : '; wrote testcases.csv and COVERAGE.md'}`);
}

module.exports = { parseFile, loadCases, validate, toCsv, toCoverage, readTraceKeys, run };
