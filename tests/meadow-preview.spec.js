import { test, expect } from './authenticated-fixture.js';

test('butterflies fly independently without hovering', async ({ page }) => {
  await page.goto('/');
  await page.mouse.move(0, 0);
  const group = page.locator('.garden-scene .scenery-butterflies');
  const wings = group.locator(':scope > g');
  await expect(wings).toHaveCount(3);
  const positions = () => wings.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).translate));
  const start = await positions();
  await expect.poll(async () => (await positions()).every((value, i) => value !== start[i])).toBe(true);
  await group.locator('path').first().hover({ force: true });
  await expect(group).toHaveCSS('translate', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(positions).toEqual(['none', 'none', 'none']);
});

test('garden keeps plants on the lawn without hover cards', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('.garden-scene');
  const plant = scene.locator('.plant-spot').first();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 950 });
    await scene.scrollIntoViewIfNeeded();
    await plant.hover();
    await expect(plant).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(plant).toHaveCSS('box-shadow', 'none');
    await expect(plant.locator('.plant-hover')).toHaveCSS('opacity', '0');
    await expect.poll(() => scene.evaluate(el => {
      const points = el.querySelector('.plant-points').getBoundingClientRect();
      const mill = el.querySelector('.meadow-sails').getBoundingClientRect();
      return points.top > mill.bottom && el.scrollWidth <= el.clientWidth;
    })).toBe(true);
  }
});
