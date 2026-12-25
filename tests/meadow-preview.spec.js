import { test, expect } from './authenticated-fixture.js';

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
