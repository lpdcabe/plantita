import { test, expect } from './authenticated-fixture.js';

test('roll, stack and clear garden snow without awarding points', async ({ page }) => {
  await page.goto('/');
  const plant = page.getByRole('button', { name: /^Emma, .*, 145 points/ });
  await expect(plant).toBeEnabled();
  const bank = page.locator('.snow-bank');
  await bank.scrollIntoViewIfNeeded();
  const { x, y, width } = await bank.boundingBox();
  const surface = bank.locator('canvas');
  for (let i = 0; i < 4; i++) {
    const start = x + width * i / 4 + 4;
    await page.mouse.move(start, y + 12);
    await page.mouse.down();
    await page.mouse.move(start + width / 4 - 10, y + 12, { steps: 12 });
    await page.mouse.move(x + width / 2, y - 150, { steps: 8 });
    await page.mouse.up();
    await expect(surface).toHaveAttribute('data-stack', String((i + 1) % 4));
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  const toggle = page.getByRole('button', { name: 'Snowfall' });
  await toggle.click();
  await expect(bank).toHaveCount(0);
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(bank).toBeVisible();
  await plant.click();
  await expect(page.getByRole('button', { name: /^Emma, .*, 155 points/ })).toBeVisible();
});

test('open garden responds without watering the selected student', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search garden').fill('Emma');
  const scene = page.locator('.garden-scene');
  await scene.scrollIntoViewIfNeeded();
  const { width, height } = await scene.boundingBox();
  await scene.click({ position: { x: width * .74, y: 85 } });
  await expect(scene.locator('.sky-sparks')).toBeAttached();
  await expect(scene.locator('.scenery-clouds')).toHaveAttribute('style', /translate/);
  await scene.click({ position: { x: width * .74, y: height - 60 } });
  await expect(scene.locator('.wildflower')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Emma, .*, 145 points/ })).toBeEnabled();
});
