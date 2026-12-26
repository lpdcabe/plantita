import { test, expect } from './authenticated-fixture.js';
test('garden picker supports keyboard selection', async ({ page }) => {
  await page.goto('/');
  const picker = page.getByLabel('Garden theme', { exact: true });
  await picker.click();
  if (await page.evaluate(() => CSS.supports('appearance', 'base-select'))) {
    await expect(picker.locator('option:checked')).toBeVisible();
    const box = await picker.boundingBox();
    await page.screenshot({ path: '.local/dropdown.png', clip: { x: box.x-40, y: box.y-25, width: 250, height: 220 } });
  }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(picker).toHaveValue('sunset');
});
