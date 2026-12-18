import { expect, test } from '@jest/globals';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { run } = require('../scripts/testcases.js');

test('test cases in testcases/ are well formed and the CSV and coverage are current', () => {
  const result = run(['--check']);
  expect(result.errors).toEqual([]);
  expect(result.cases.length).toBeGreaterThan(0);
});
