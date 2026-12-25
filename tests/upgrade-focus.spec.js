import { test as base, expect } from './authenticated-fixture.js';
import { mkdir } from 'node:fs/promises';

const test = base.extend({
  runtimeErrors: [async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await use(errors);
    expect(errors, 'No uncaught browser exceptions').toEqual([]);
  }, { auto: true }],
});

async function seed(page, students) {
  await page.addInitScript(students => {
    if (!localStorage.getItem('sprout-classroom-v1')) localStorage.setItem('sprout-classroom-v1', JSON.stringify({
      classroom: { id: 'demo', name: 'Our growing classroom', goal: 10000, theme: 'sunshine', decorations: [] },
      students, activities: [],
    }));
  }, students);
  await page.goto('/');
  await expect(page.locator('.plant-spot').first()).toBeEnabled();
}

const snapshot = page => page.evaluate(() => JSON.parse(localStorage.getItem('sprout-classroom-v1')));
const dialog = page => page.locator('.plant-upgrade-dialog');
const growingArt = page => dialog(page).locator('.upgrade-plant svg[data-growth-points]');

test('a saved upgrade zooms into gradual growth, can replay without awarding twice, and stays saved after dismissal', async ({ page }) => {
  let awards = 0;
  page.on('request', request => { if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/awards') awards += 1; });
  await seed(page, [{ id: 'emma', name: 'Emma', plant: 'sunflower', points: 19 }]);
  const tile = page.locator('.plant-spot');
  const originalWidth = (await tile.locator('.plant-art > svg').boundingBox()).width;
  await expect(dialog(page)).toHaveCount(0);
  await tile.click();
  await expect(dialog(page)).toHaveAccessibleName('Emma is growing!');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(dialog(page).locator('.plant-upgrade')).toHaveAttribute('data-state', 'growing');
  await expect(dialog(page).getByRole('button', { name: 'Replay growth', exact: true })).toBeDisabled();

  const frames = await growingArt(page).evaluate(svg => new Promise(resolve => {
    const values = [], start = performance.now();
    function sample() {
      values.push(Number(svg.dataset.growthPoints));
      if (performance.now() - start < 5300) requestAnimationFrame(sample);
      else resolve(values);
    }
    sample();
  }));
  expect(frames.some(points => points > 19 && points < 29)).toBe(true);
  expect(frames.every((points, index) => points >= 19 && points <= 29 && (index === 0 || points >= frames[index - 1]))).toBe(true);
  expect(frames.at(-1)).toBe(29);
  expect((await growingArt(page).boundingBox()).width).toBeGreaterThan(originalWidth * 1.3);
  await expect(dialog(page).locator('.plant-upgrade')).toHaveAttribute('data-state', 'complete');
  await expect(dialog(page)).toContainText('New sprout');
  await dialog(page).getByRole('button', { name: "Say hello to Emma's plant", exact: true }).click();
  await expect(dialog(page).locator('.upgrade-heart')).toBeVisible();
  await mkdir('.local/screenshots', { recursive: true });
  await page.screenshot({ path: '.local/screenshots/upgrade-desktop.png' });

  const saved = await snapshot(page);
  await dialog(page).getByRole('button', { name: 'Replay growth', exact: true }).click();
  await expect(dialog(page).locator('.plant-upgrade')).toHaveAttribute('data-state', 'growing');
  expect(Number(await growingArt(page).getAttribute('data-growth-points'))).toBeLessThan(29);
  await dialog(page).getByRole('button', { name: 'Back to garden', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(tile.locator('.plant-art > svg')).toHaveAttribute('data-growth-points', '29');
  await expect(tile).toBeFocused();
  expect(awards).toBe(1);
  expect(await snapshot(page)).toEqual(saved);
  await page.reload();
  await expect(page.locator('.plant-art > svg')).toHaveAttribute('data-growth-points', '29');
  await expect(dialog(page)).toHaveCount(0);
});

test('initial plants, failed saves, regular watering and play do not open an upgrade celebration', async ({ page }) => {
  await seed(page, [{ id: 'lily', name: 'Lily', plant: 'rose', points: 45 }]);
  let fail = true;
  await page.route('**/api/awards', route => fail ? route.fulfill({ status: 500, json: { error: 'Watering could not be saved. Please try again.' } }) : route.fallback());
  const tile = page.locator('.plant-spot');
  const before = await snapshot(page);
  await expect(dialog(page)).toHaveCount(0);
  await tile.click();
  await expect(page.getByText('Watering could not be saved. Please try again.', { exact: true })).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  await expect(tile.locator('.plant-art > svg')).toHaveAttribute('data-growth-points', '45');
  expect(await snapshot(page)).toEqual(before);

  fail = false;
  await page.getByLabel('Watering points').fill('3');
  await tile.click();
  await expect(tile).toHaveAccessibleName('Lily, Rose, 48 points. Give points.');
  await expect(tile).toBeEnabled();
  await expect(dialog(page)).toHaveCount(0);
  const watered = await snapshot(page);
  await page.getByRole('button', { name: 'Play with plants', exact: true }).click();
  await tile.click();
  await expect(tile).toHaveClass(/is-playing/);
  await expect(dialog(page)).toHaveCount(0);
  expect(await snapshot(page)).toEqual(watered);
});

test('a class award groups stage and reward upgrades and navigation never repeats the award', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, [
    { id: 'sprout', name: 'Ava', plant: 'daisy', points: 19 },
    { id: 'bloom', name: 'Ben', plant: 'bonsai', points: 95 },
    { id: 'reward', name: 'Cleo', plant: 'lavender', points: 295 },
    { id: 'steady', name: 'Drew', plant: 'tulip', points: 62 },
  ]);
  await page.getByRole('button', { name: 'Water everyone', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Ava is growing!');
  await expect(dialog(page)).toContainText('1 of 3 plants');
  await expect(dialog(page).getByRole('button', { name: 'Previous plant', exact: true })).toBeDisabled();
  const saved = await snapshot(page);
  expect(saved.students.map(student => student.points)).toEqual([29, 105, 305, 72]);
  expect(saved.activities).toHaveLength(4);
  await dialog(page).getByRole('button', { name: 'Next plant', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Ben is growing!');
  await expect(dialog(page)).toContainText('2 of 3 plants');
  await expect(growingArt(page)).toHaveAttribute('data-growth-points', '105');
  await dialog(page).getByRole('button', { name: 'Next plant', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Cleo is growing!');
  await expect(dialog(page)).toContainText('Sky-blue pot');
  await expect(dialog(page)).toContainText('3 of 3 plants');
  await expect(dialog(page).getByRole('button', { name: 'Next plant', exact: true })).toBeDisabled();
  await dialog(page).getByRole('button', { name: 'Previous plant', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Ben is growing!');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  expect(await snapshot(page)).toEqual(saved);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
});

test.describe('touch and keyboard access', () => {
test.use({ isMobile: true, hasTouch: true });

test('the upgrade stays usable on narrow touch screens and landscape, respects reduced motion and traps keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const name = 'Alexandria Rosemarie Growing Together';
  await seed(page, [{ id: 'long-name', name, plant: 'hibiscus', points: 95 }]);
  const tile = page.locator('.plant-spot');
  await tile.tap();
  await expect(dialog(page)).toHaveAccessibleName(`${name} is growing!`);
  await expect(dialog(page).locator('.plant-upgrade')).toHaveAttribute('data-state', 'complete');
  await expect(growingArt(page)).toHaveAttribute('data-growth-points', '105');
  await expect(growingArt(page).locator('.plant-foliage')).toHaveCSS('animation-name', 'none');
  for (const viewport of [{ width: 320, height: 640 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => dialog(page).evaluate(element => {
      const box = element.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth + 1 && box.top >= 0 && box.bottom <= innerHeight + 1 && element.scrollWidth <= element.clientWidth + 1;
    })).toBe(true);
    await expect.poll(() => dialog(page).evaluate(element => {
      const scene = element.querySelector('.upgrade-scene').getBoundingClientRect();
      const plant = element.querySelector('.upgrade-plant > svg').getBoundingClientRect();
      return plant.top >= scene.top - 1 && plant.bottom <= scene.bottom + 1 && plant.left >= scene.left - 1 && plant.right <= scene.right + 1;
    })).toBe(true);
    await dialog(page).getByRole('button', { name: 'Back to garden', exact: true }).scrollIntoViewIfNeeded();
    await expect(dialog(page).getByRole('button', { name: 'Back to garden', exact: true })).toBeInViewport();
    expect(await dialog(page).getByRole('button', { name: 'Back to garden', exact: true }).evaluate(button => {
      const box = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
    }), 'The return button must not be covered by the points notification').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await mkdir('.local/screenshots', { recursive: true });
    await page.screenshot({ path: `.local/screenshots/upgrade-${viewport.width}.png` });
  }
  await dialog(page).getByRole('button', { name: 'Close dialog', exact: true }).focus();
  for (const key of ['Shift+Tab', 'Tab', 'Tab', 'Tab', 'Tab']) {
    await page.keyboard.press(key);
    expect(await dialog(page).evaluate(element => element.contains(document.activeElement))).toBe(true);
  }
  await expect(tile).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(tile).toBeFocused();
  expect((await snapshot(page)).students[0].points).toBe(105);
});
});

test('upgrades are visible in native full screen and awards from Students open the same celebration', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, [{ id: 'emma', name: 'Emma', plant: 'marigold', points: 95 }]);
  await page.getByRole('button', { name: 'Open full screen garden', exact: true }).click();
  await page.locator('.plant-spot').click();
  await expect(dialog(page)).toHaveAccessibleName('Emma is growing!');
  expect(await dialog(page).evaluate(element => document.fullscreenElement.contains(element))).toBe(true);
  await dialog(page).getByRole('button', { name: 'Back to garden', exact: true }).click();
  await page.getByRole('button', { name: 'Exit full screen garden', exact: true }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: /^Students/ }).click();
  await page.locator('.student-card').getByRole('button', { name: 'Give points', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Points', { exact: true }).fill('75');
  await page.getByRole('button', { name: 'Give 75 points to Emma', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Emma is growing!');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(growingArt(page)).toHaveAttribute('data-growth-points', '180');
  await expect(dialog(page)).toContainText('Super bloom');
  await dialog(page).getByRole('button', { name: 'Back to garden', exact: true }).click();
  expect((await snapshot(page)).students[0].points).toBe(180);
});
