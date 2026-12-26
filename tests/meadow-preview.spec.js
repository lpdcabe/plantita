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

test('garden daylight changes smoothly and respects reduced motion', async ({ page }) => {
  await page.goto('/');
  const theme = page.getByLabel('Garden theme', { exact: true });
  const scene = page.locator('.garden-scene');
  const sun = scene.locator('.sky-orbit').first();
  const moon = scene.locator('.sky-orbit').last();
  const moving = element => element.getAnimations().some(a => a.effect.getKeyframes()[0].translate);
  const risesFromLeft = element => element.getAnimations().some(animation => {
    const frames = animation.effect.getKeyframes();
    const [x, y] = frames[0].translate.split(' ').map(parseFloat);
    const [endX, endY] = frames.at(-1).translate.split(' ').map(parseFloat);
    return x < endX * .1 && y > endY && parseFloat(frames[20].translate.split(' ')[1]) < endY;
  });
  await theme.selectOption('sunset');
  await expect.poll(() => sun.evaluate(moving)).toBe(true);
  await expect.poll(() => sun.evaluate(moving)).toBe(false);
  await theme.selectOption('sunshine');
  await expect.poll(() => sun.evaluate(element => element.getAnimations().some(animation => {
    const frames = animation.effect.getKeyframes();
    const [x, y] = frames[0].translate.split(' ').map(parseFloat);
    const [endX, endY] = frames.at(-1).translate.split(' ').map(parseFloat);
    return x === endX && endY < y;
  }))).toBe(true);
  await expect.poll(() => sun.evaluate(moving)).toBe(false);
  await theme.selectOption('sunset');
  await expect.poll(() => sun.evaluate(moving)).toBe(true);
  await expect.poll(() => sun.evaluate(moving)).toBe(false);
  await theme.selectOption('moonlight');
  await expect.poll(() => moon.evaluate(risesFromLeft)).toBe(true);
  await expect(moon).toHaveCSS('opacity', '1');
  await expect(scene.locator('.scenery-butterflies')).toHaveCSS('opacity', '0');
  await theme.selectOption('sunshine');
  await expect.poll(() => sun.evaluate(risesFromLeft)).toBe(true);
  await expect.poll(() => sun.evaluate(moving)).toBe(false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await theme.selectOption('moonlight');
  await expect(moon).toHaveCSS('opacity', '1');
  expect(await sun.evaluate(moving)).toBe(false);
});

test('header filters fit at every size and follow fullscreen', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('.topbar');
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const add = page.getByRole('button', { name: 'Add student', exact: true });
    const theme = page.getByLabel('Garden theme', { exact: true });
    const buttonBox = await add.boundingBox();
    const themeBox = await theme.boundingBox();
    expect(buttonBox.x + buttonBox.width).toBeLessThan(themeBox.x);
    expect(themeBox.y).toBeGreaterThanOrEqual(buttonBox.y);
    expect(themeBox.y).toBeLessThan(buttonBox.y + buttonBox.height);
    await expect(header.getByLabel('Search garden')).toBeVisible();
    const tabs = page.locator('.garden-controls .garden-filter-tabs');
    await expect(tabs).toBeVisible();
    const tabBox = await tabs.boundingBox();
    if (width === 1440) expect(tabBox.x + tabBox.width).toBeLessThan(buttonBox.x);
    if (width <= 390) expect(tabBox.y + tabBox.height).toBeLessThan(buttonBox.y);
    expect(await tabs.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await header.screenshot({path: '.local/topbar-'+width+'.png'});
    expect(await header.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  }
  await header.getByLabel('Search garden').fill('Emma');
  await page.getByLabel('Open full screen garden').click();
  await expect(page.locator('.garden-panel').getByLabel('Search garden')).toHaveValue('Emma');
  await page.getByLabel('Exit full screen garden').click();
  await expect(header.getByLabel('Search garden')).toHaveValue('Emma');
});
