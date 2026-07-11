import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

// The no-build demo, opened over file:// — this exercises the real browser path
// (custom-element upgrade, Shadow DOM, adopted stylesheet), not a simulation.
const DEMO_URL = fileURLToPath(new URL('../demo/index.html', import.meta.url));

const DEMO_ROLES = ['nav', 'hero', 'features'];
const DEVICE_IDS = ['d-mobile', 'd-tablet', 'd-desktop'];

// Shadow-DOM section roles in source order for one <make-anything> by id.
async function sectionRoles(page: import('@playwright/test').Page, id: string): Promise<string[]> {
  return page.evaluate((elId) => {
    const host = document.getElementById(elId);
    const sections = host?.shadowRoot?.querySelectorAll('section') ?? [];
    return [...sections].map((s) => s.getAttribute('data-ma-role') ?? '');
  }, id);
}

test.beforeEach(async ({ page }) => {
  await page.goto(`file://${DEMO_URL}`);
  await page.locator('#d-desktop').locator('section').first().waitFor();
});

test('each device preview renders every doc section in source order', async ({ page }) => {
  const perDevice = await Promise.all(DEVICE_IDS.map((id) => sectionRoles(page, id)));
  for (const roles of perDevice) expect(roles).toEqual(DEMO_ROLES);
});

test('rendered section count and order track the doc when it changes', async ({ page }) => {
  const doc = {
    version: 1,
    title: 'reordered',
    sections: [
      { id: 'foot-x', kind: 'section', role: 'footer', children: [{ id: 'foot-el', kind: 'el' }] },
      { id: 'cta-x', kind: 'section', role: 'cta', children: [{ id: 'cta-el', kind: 'el' }] },
    ],
  };
  await page.locator('#d-mobile').evaluate((node, d) => {
    (node as HTMLElement & { doc: unknown }).doc = d;
  }, doc);

  expect(await sectionRoles(page, 'd-mobile')).toEqual(['footer', 'cta']);
});

test('clicking a node emits ma-node-click with the nearest node id', async ({ page }) => {
  await page.locator('#d-mobile').evaluate((node) => {
    (window as unknown as { clicks: string[] }).clicks = [];
    node.addEventListener('ma-node-click', (e) => {
      (window as unknown as { clicks: string[] }).clicks.push((e as CustomEvent<{ nodeId: string }>).detail.nodeId);
    });
  });
  await page.locator('#d-mobile').locator('.ma-nav-cta button').click();

  const clicks = await page.evaluate(() => (window as unknown as { clicks: string[] }).clicks);
  expect(clicks).toEqual(['nav-cta']);
});
