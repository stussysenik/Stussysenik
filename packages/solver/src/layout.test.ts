import { parseDoc } from '@makeanything/dsl';
import { DEVICE_ORDER } from '@makeanything/dsl';
import { FIXTURES } from '@makeanything/dsl/fixtures';
import { describe, expect, test } from 'vitest';
import { solve } from './index.ts';
import type { ResolvedNode, ResolvedTree } from './types.ts';

function find(tree: ResolvedTree, id: string): ResolvedNode {
  const stack: ResolvedNode[] = [...tree.sections];
  for (;;) {
    const n = stack.pop();
    if (n === undefined) throw new Error(`node not found: ${id}`);
    if (n.node.id === id) return n;
    stack.push(...n.children);
  }
}

function docWith(children: unknown[]) {
  return parseDoc({
    version: 1,
    title: 'Test',
    sections: [{ id: 'sec-root', kind: 'section', role: 'custom', children }],
  });
}

describe('row width distribution (SPEC §4)', () => {
  test('px is fixed, remaining shares across fill/fillPortion by weight', () => {
    const doc = docWith([
      {
        id: 'row-dist',
        kind: 'row',
        width: { kind: 'fill' },
        children: [
          { id: 'w-px', kind: 'el', width: { kind: 'px', value: 100 }, height: { kind: 'px', value: 20 } },
          { id: 'w-fill', kind: 'el', width: { kind: 'fill' }, height: { kind: 'px', value: 20 } },
          { id: 'w-p3', kind: 'el', width: { kind: 'fillPortion', n: 3 }, height: { kind: 'px', value: 20 } },
        ],
      },
    ]);
    const tree = solve(doc, 'desktop'); // 1440 wide, no padding, gap 0
    expect(find(tree, 'w-px').rect).toMatchObject({ x: 0, w: 100 });
    expect(find(tree, 'w-fill').rect).toMatchObject({ x: 100, w: 335 }); // floor(1340/4)
    expect(find(tree, 'w-p3').rect).toMatchObject({ x: 435, w: 1005 }); // floor(1340*3/4)
    expect(tree.warnings).toHaveLength(0);
  });

  test('remainder from flooring lands on the last fill child', () => {
    const doc = docWith([
      {
        id: 'row-rem',
        kind: 'row',
        width: { kind: 'px', value: 101 },
        children: [
          { id: 'rem-a', kind: 'el', width: { kind: 'fill' }, height: { kind: 'px', value: 10 } },
          { id: 'rem-b', kind: 'el', width: { kind: 'fill' }, height: { kind: 'px', value: 10 } },
        ],
      },
    ]);
    const tree = solve(doc, 'desktop');
    const a = find(tree, 'rem-a').rect.w;
    const b = find(tree, 'rem-b').rect.w;
    expect(a + b).toBe(101); // no pixels lost
    expect(a).toBe(50);
    expect(b).toBe(51); // remainder to last
  });

  test('a shrink child measures content; the fill sibling takes the rest', () => {
    const doc = docWith([
      {
        id: 'row-shr',
        kind: 'row',
        width: { kind: 'px', value: 400 },
        children: [
          { id: 's-txt', kind: 'el', width: { kind: 'shrink' }, content: { kind: 'text', text: 'Hi', level: 'body' } },
          { id: 's-fill', kind: 'el', width: { kind: 'fill' }, height: { kind: 'px', value: 10 } },
        ],
      },
    ]);
    const tree = solve(doc, 'desktop');
    const shrink = find(tree, 's-txt').rect.w;
    const fill = find(tree, 's-fill').rect.w;
    expect(shrink).toBeGreaterThan(0);
    expect(shrink).toBeLessThan(400);
    expect(shrink + fill).toBe(400);
  });
});

describe('overflow (SPEC §4)', () => {
  test('emits overflow-x and clamps proportionally, never negative', () => {
    const doc = docWith([
      {
        id: 'row-of',
        kind: 'row',
        width: { kind: 'fill' },
        children: [
          { id: 'of-a', kind: 'el', width: { kind: 'px', value: 300 }, height: { kind: 'px', value: 10 } },
          { id: 'of-b', kind: 'el', width: { kind: 'px', value: 300 }, height: { kind: 'px', value: 10 } },
        ],
      },
    ]);
    const tree = solve(doc, 'mobile'); // 390 wide
    expect(tree.warnings).toContainEqual({ code: 'overflow-x', nodeId: 'row-of' });
    const a = find(tree, 'of-a').rect.w;
    const b = find(tree, 'of-b').rect.w;
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThanOrEqual(0);
    expect(a + b).toBeLessThanOrEqual(390);
  });
});

describe('grid (SPEC §4)', () => {
  test('row height is the tallest cell; the next row starts below it', () => {
    const doc = docWith([
      {
        id: 'grid-h',
        kind: 'grid',
        width: { kind: 'fill' },
        columns: 2,
        children: [
          { id: 'grd-0', kind: 'el', height: { kind: 'px', value: 50 }, content: { kind: 'media', media: 'icon' } },
          { id: 'grd-1', kind: 'el', height: { kind: 'px', value: 80 }, content: { kind: 'media', media: 'icon' } },
          { id: 'grd-2', kind: 'el', height: { kind: 'px', value: 30 }, content: { kind: 'media', media: 'icon' } },
          { id: 'grd-3', kind: 'el', height: { kind: 'px', value: 100 }, content: { kind: 'media', media: 'icon' } },
        ],
      },
    ]);
    const tree = solve(doc, 'desktop');
    expect(find(tree, 'grd-0').rect).toMatchObject({ y: 0, h: 50 });
    expect(find(tree, 'grd-1').rect).toMatchObject({ y: 0, h: 80 });
    expect(find(tree, 'grd-2').rect.y).toBe(80); // second row after tallest cell of row 0
    expect(find(tree, 'grd-3').rect.y).toBe(80);
    expect(find(tree, 'grid-h').rect.h).toBe(180); // 80 + 100, gap 0
  });

  test('columns split the width equally minus gaps', () => {
    const doc = docWith([
      {
        id: 'grid-w',
        kind: 'grid',
        width: { kind: 'fill' },
        columns: 3,
        gap: 16,
        children: [
          { id: 'gwd-0', kind: 'el', height: { kind: 'px', value: 10 }, content: { kind: 'media', media: 'icon' } },
          { id: 'gwd-1', kind: 'el', height: { kind: 'px', value: 10 }, content: { kind: 'media', media: 'icon' } },
          { id: 'gwd-2', kind: 'el', height: { kind: 'px', value: 10 }, content: { kind: 'media', media: 'icon' } },
        ],
      },
    ]);
    const tree = solve(doc, 'desktop'); // 1440, colW = floor((1440 - 32)/3) = 469
    expect(find(tree, 'gwd-0').rect).toMatchObject({ x: 0, w: 469 });
    expect(find(tree, 'gwd-1').rect).toMatchObject({ x: 485, w: 469 }); // 469 + 16
    expect(find(tree, 'gwd-2').rect).toMatchObject({ x: 970, w: 469 });
  });
});

describe('height constraints (SPEC §4)', () => {
  test('height: fill inside an unbounded column warns and degrades to content', () => {
    const doc = docWith([
      {
        id: 'col-fillh',
        kind: 'column',
        children: [{ id: 'ch-fill', kind: 'el', height: { kind: 'fill' }, content: { kind: 'text', text: 'X', level: 'body' } }],
      },
    ]);
    const tree = solve(doc, 'desktop');
    expect(tree.warnings).toContainEqual({ code: 'fill-in-unbounded', nodeId: 'ch-fill' });
  });
});

describe('determinism & reliability', () => {
  test('two solves of the same doc are deep-equal', () => {
    const doc = FIXTURES[0]?.doc;
    if (doc === undefined) throw new Error('no fixtures');
    expect(solve(doc, 'desktop')).toEqual(solve(doc, 'desktop'));
  });

  test('every fixture solves warning-free on all three devices', () => {
    for (const device of DEVICE_ORDER) {
      for (const { role, doc } of FIXTURES) {
        const tree = solve(doc, device);
        expect(
          tree.warnings,
          `${role} @ ${device}: ${JSON.stringify(tree.warnings)}`,
        ).toHaveLength(0);
      }
    }
  });
});
