import { DEVICE_ORDER } from '@makeanything/dsl';
import { FIXTURES } from '@makeanything/dsl/fixtures';
import { describe, expect, test } from 'vitest';
import { solve } from './index.ts';
import type { ResolvedNode } from './types.ts';

// Golden resolved-tree snapshots — the solver's geometry is frozen here. Any
// change to the layout algorithm must consciously re-bless these (SPEC §14 M2).
function serialize(n: ResolvedNode): unknown {
  return {
    id: n.node.id,
    kind: n.node.kind,
    rect: n.rect,
    children: n.children.map(serialize),
  };
}

describe('golden resolved-tree snapshots', () => {
  for (const device of DEVICE_ORDER) {
    for (const { role, doc } of FIXTURES) {
      test(`${role} @ ${device}`, () => {
        const tree = solve(doc, device);
        expect({
          device: tree.device,
          size: [tree.width, tree.height],
          warnings: tree.warnings,
          sections: tree.sections.map(serialize),
        }).toMatchSnapshot();
      });
    }
  }
});
