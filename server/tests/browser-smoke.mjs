import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: ['--no-sandbox'],
});
try {
  for (const role of ['Administrator', 'Project Lead', 'Developer']) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base);
    await page
      .getByRole('heading', { name: 'Build Better Software. Together.' })
      .waitFor();
    if (role === 'Administrator') {
      await page.setViewportSize({ width: 768, height: 1024 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page
        .getByRole('button', { name: 'Intelligence', exact: true })
        .click();
      await page
        .getByRole('heading', { name: 'AI intelligence', exact: true })
        .waitFor();
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.getByRole('link', { name: 'Explore Live Demo' }).click();
    await page.getByRole('button', { name: role, exact: true }).click();
    await page
      .getByRole('heading', { name: 'Project health', exact: true })
      .waitFor();
    await page
      .getByRole('link', { name: 'MediSync Cloud', exact: true })
      .waitFor();
    if (role === 'Administrator') {
      await page.getByRole('link', { name: 'Employees', exact: true }).click();
      await page.getByRole('button', { name: 'Arjun Mehta' }).waitFor();
      await page.getByRole('button', { name: 'New employee' }).click();
      await page.getByRole('dialog').getByLabel('Email address').waitFor();
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    }
    if (role === 'Project Lead') {
      await page.getByRole('link', { name: 'Kanban Board' }).click();
      await page
        .getByRole('heading', { name: 'Backlog', exact: true })
        .waitFor();
      const card = page
        .locator('.lane')
        .filter({
          has: page.getByRole('heading', { name: 'To Do', exact: true }),
        })
        .locator('.task-card')
        .first();
      const title = await card.locator('a').innerText();
      await card.dragTo(
        page
          .locator('.lane')
          .filter({
            has: page.getByRole('heading', { name: 'Testing', exact: true }),
          }),
        { sourcePosition: { x: 12, y: 14 }, targetPosition: { x: 55, y: 20 } },
      );
      await page
        .getByRole('status')
        .filter({ hasText: 'Moved to Testing.' })
        .waitFor();
      await page.reload();
      await page
        .locator('.lane')
        .filter({
          has: page.getByRole('heading', { name: 'Testing', exact: true }),
        })
        .getByRole('link', { name: title, exact: true })
        .waitFor();
      await page
        .getByRole('combobox', { name: 'Move ' + title, exact: true })
        .selectOption('To Do');
      await page
        .getByRole('status')
        .filter({ hasText: 'Moved to To Do.' })
        .waitFor();
    }
    if (role === 'Developer') {
      await page.getByRole('link', { name: 'My Tasks' }).click();
      await page
        .getByRole('button', { name: 'Open task', exact: true })
        .first()
        .click();
      await page.getByRole('heading', { name: 'Dependencies' }).waitFor();
      await page.getByRole('button', { name: 'Close dialog' }).click();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole('button', { name: 'Open workspace menu' }).click();
      await page.getByRole('link', { name: 'Bug Reports' }).click();
      await page.getByRole('heading', { name: 'Bug Reports' }).waitFor();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    }
    if (role === 'Developer')
      await page.getByRole('button', { name: 'Open workspace menu' }).click();
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.getByRole('heading', { name: 'Welcome back' }).waitFor();
    assert.deepEqual(errors, []);
    await context.close();
    console.log(role + ' passed');
  }
} finally {
  await browser.close();
}
