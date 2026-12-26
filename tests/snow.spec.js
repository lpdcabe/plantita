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
    if (i === 1 || i === 2) {
      // Check actual canvas pixels so a blank stack can't pass as a snowman.
      const features = () => surface.evaluate(canvas => {
        const { width, height } = canvas;
        const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
        const colors = new Set();
        let noseX = 0, count = 0;
        for (let k = 0; k < pixels.length; k += 4) {
          const color = (pixels[k] << 16) | (pixels[k+1] << 8) | pixels[k+2];
          colors.add(color);
          if (pixels[k] >= 231 && pixels[k+1] >= 116 && pixels[k+1] <= 145 && pixels[k+2] < 100) {
            noseX += (k/4) % width;
            count++;
          }
        }
        return { eyes: colors.has(0x363636), arms: colors.has(0x67493b),
          scarf: colors.has(0xdd7042), looking: !count ? null : noseX/count < width/2 ? 'left' : 'right' };
      });
      for (const direction of ['left', 'right']) {
        await page.mouse.move(x + width * (direction === 'left' ? .2 : .8), y - 55);
        await expect.poll(features).toEqual({ eyes: true, arms: true, scarf: i === 2, looking: direction });
      }
    }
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

