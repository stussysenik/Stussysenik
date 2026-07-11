import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import Database from 'better-sqlite3';
import type { Page } from '@playwright/test';

// The tests share one server and one DB file by design — a continuous session.
test.describe.configure({ mode: 'serial' });

const DB_PATH = resolve('data/e2e.db');

// Count the sections the canvas has actually rendered — direct children of the
// custom element's `.ma-root`, reached through its open shadow root.
async function sectionCount(page: Page): Promise<number> {
  return page.evaluate(() => {
    const host = document.querySelector('make-anything');
    const root = host?.shadowRoot ?? null;
    return root?.querySelector('.ma-root')?.children.length ?? 0;
  });
}

interface NodeRow {
  id: string;
  parent_id: string | null;
  author: string;
  intent_kind: string;
}

async function generate(page: Page, intent: string): Promise<void> {
  await page.getByTestId('prompt-input').fill(intent);
  await page.getByTestId('generate').click();
}

test('generate → edit → rewind → branch, persisted append-only to SQLite', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('history-node')).toHaveCount(0);

  await test.step('generate streams a multi-section skeleton and records one node', async () => {
    await generate(page, 'a SaaS landing page');
    await expect(page.getByTestId('history-node')).toHaveCount(1);
    expect(await sectionCount(page)).toBeGreaterThan(1);
    await expect(page.getByTestId('history-node').first()).toHaveAttribute('data-head', 'true');
  });

  const createdSections = await sectionCount(page);

  await test.step('edit appends a section and marks the untouched ones', async () => {
    // Exercise the ⌘↵ submit path once.
    await page.getByTestId('prompt-input').fill('add a closing call to action');
    await page.getByTestId('prompt-input').press('ControlOrMeta+Enter');
    await expect(page.getByTestId('history-node')).toHaveCount(2);
    expect(await sectionCount(page)).toBe(createdSections + 1);
    await expect(page.getByTestId('diff-mark')).toContainText('kept');
  });

  await test.step('rewind restores the exact pre-edit document and moves HEAD', async () => {
    await page.getByTestId('history-node').first().click();
    await expect(page.getByTestId('history-node').first()).toHaveAttribute('data-head', 'true');
    await expect(page.getByTestId('history-node').nth(1)).toHaveAttribute('data-head', 'false');
    await expect.poll(() => sectionCount(page)).toBe(createdSections);
  });

  await test.step('generating from the rewound node forks a visible branch', async () => {
    await generate(page, 'a bolder hero and a pricing table');
    await expect(page.getByTestId('history-node')).toHaveCount(3);
    await expect(page.getByTestId('fork')).toHaveCount(1); // the second child of the root is a fork
    // The new branch node is HEAD; the earlier edit branch is still present and navigable.
    await expect(page.getByTestId('history-node').last()).toHaveAttribute('data-head', 'true');
    await page.getByTestId('history-node').nth(1).click();
    await expect(page.getByTestId('history-node').nth(1)).toHaveAttribute('data-head', 'true');
  });

  await test.step('the append-only DAG on disk matches the walkthrough', async () => {
    const db = new Database(DB_PATH, { readonly: true });
    const nodes = db.prepare('SELECT id, parent_id, author, intent_kind FROM nodes ORDER BY created_at').all() as NodeRow[];
    const docCount = (db.prepare('SELECT count(*) AS n FROM docs').get() as { n: number }).n;
    db.close();

    expect(nodes).toHaveLength(3);
    const root = nodes.find((n) => n.parent_id === null);
    expect(root).toBeDefined();
    // Two nodes share the root as parent — the fork is real on disk.
    const childrenOfRoot = nodes.filter((n) => n.parent_id === root?.id);
    expect(childrenOfRoot).toHaveLength(2);
    // Only the root is a create; every generation from a node that already holds a
    // document is a full-document edit — including the one that forked the branch.
    expect(nodes.map((n) => n.intent_kind)).toEqual(['generate', 'edit', 'edit']);
    // Content addressing dedupes: the edit and the branch produce identical
    // documents, so three nodes reference only two distinct docs rows.
    expect(docCount).toBe(2);
  });
});

test('reload keeps the full history; device switch and node selection work', async ({ page }) => {
  await page.goto('/'); // fresh context — history comes straight from the SQLite file
  await expect(page.getByTestId('history-node')).toHaveCount(3);

  await test.step('device switch re-renders at the selected device', async () => {
    await page.getByTestId('device-desktop').click();
    await expect.poll(() => page.evaluate(() => document.querySelector('make-anything')?.getAttribute('device'))).toBe('desktop');
  });

  await test.step('clicking a rendered node selects it and shows its breadcrumb', async () => {
    await page.locator('[data-ma-id]').first().click(); // Playwright pierces the open shadow root
    await expect(page.getByTestId('breadcrumb')).toContainText('section.');
  });

  await test.step('FULL-DESIGN mode is gated', async () => {
    await expect(page.getByTestId('mode-full')).toBeDisabled();
    await expect(page.getByTestId('mode-bw')).toHaveAttribute('aria-pressed', 'true');
  });
});
