import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, test } from 'vitest';
import { docJsonSchema } from './index.ts';
import { FIXTURES } from '../fixtures/index.ts';

// A standard JSON-schema validator (dev-dep, tests only) proves the generated
// decoder grammar accepts exactly the documents parseDoc accepts (SPEC §14 M1).
const schema = docJsonSchema();
const ajv = new Ajv2020({ strict: false });
const validate = ajv.compile(schema);

describe('docJsonSchema — round-trip against a standard validator', () => {
  for (const { role, doc } of FIXTURES) {
    test(`fixture "${role}" validates against the generated JSON schema`, () => {
      const ok = validate(doc);
      if (!ok) throw new Error(JSON.stringify(validate.errors, null, 2));
      expect(ok).toBe(true);
    });
  }

  test('the grammar rejects an out-of-vocabulary section role', () => {
    const ok = validate({
      version: 1,
      title: 'X',
      sections: [{ id: 'bad-role', kind: 'section', role: 'nope', children: [] }],
    });
    expect(ok).toBe(false);
  });

  test('the grammar rejects an unknown extra property', () => {
    const ok = validate({
      version: 1,
      title: 'X',
      sections: [
        { id: 'sec-extra', kind: 'section', role: 'hero', children: [], bogus: true },
      ],
    });
    expect(ok).toBe(false);
  });
});
