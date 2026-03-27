/**
 * Diagnostic script: step-by-step bitable creation with screenshots at each stage
 */
import { createBrowserContext, isLoginValid, getFeishuBaseUrl } from '../playwright/browser-manager.mjs';
import { findElement, dismissPopups, selectors } from '../playwright/selectors.mjs';

const user = 'default';
const outputDir = 'D:/workspace/code/custom/work-helper/output';

async function diagnose() {
  const { browser, context } = await createBrowserContext({ user });
  const page = await context.newPage();

  try {
    // Step 1: Check login
    console.log('Step 1: Checking login...');
    const loginValid = await isLoginValid(page, user);
    console.log('Login valid:', loginValid);
    if (!loginValid) {
      await page.screenshot({ path: `${outputDir}/diag-login-failed.png` });
      console.log(JSON.stringify({ success: false, error: 'Login expired', screenshot: `${outputDir}/diag-login-failed.png` }));
      return;
    }

    // Step 2: Navigate to drive home
    console.log('Step 2: Navigating to drive home...');
    await page.goto('https://my.feishu.cn/drive/home/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(5000);
    await dismissPopups(page);
    await page.screenshot({ path: `${outputDir}/diag-step2-drive-home.png` });
    console.log('Current URL after drive home:', page.url());

    // Step 3: Look for the "新建文档开始协作" card
    console.log('Step 3: Looking for new doc card...');
    const newCard = page.locator('text=新建文档开始协作').first();
    const cardVisible = await newCard.isVisible().catch(() => false);
    console.log('New doc card visible:', cardVisible);
    await page.screenshot({ path: `${outputDir}/diag-step3-before-click.png` });

    if (!cardVisible) {
      // Try alternative: look for any "新建" button
      console.log('Trying alternative new button selectors...');
      for (const sel of selectors.drive.newButton) {
        const el = await page.$(sel);
        if (el && await el.isVisible()) {
          console.log('Found alternative button with selector:', sel);
          break;
        }
      }
    }

    // Click the new card
    await newCard.click({ timeout: 10000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${outputDir}/diag-step4-after-new-click.png` });
    console.log('Step 4: Clicked new card, looking for menu...');

    // Step 5: Look for bitable option in the menu
    console.log('Step 5: Looking for bitable option...');
    for (const sel of selectors.bitable.newBitableOption) {
      const el = await page.$(sel);
      if (el) {
        const visible = await el.isVisible();
        console.log(`Selector "${sel}" found, visible: ${visible}`);
      } else {
        console.log(`Selector "${sel}" not found`);
      }
    }
    await page.screenshot({ path: `${outputDir}/diag-step5-menu-state.png` });

    // Step 6: Try clicking bitable option and see what happens
    console.log('Step 6: Attempting to click bitable option...');
    const pageCountBefore = context.pages().length;
    console.log('Pages before click:', pageCountBefore);

    try {
      const bitableOption = await findElement(page, selectors.bitable.newBitableOption, { timeout: 5000 });

      // Set up listener for new page BEFORE clicking
      const newPagePromise = context.waitForEvent('page', { timeout: 20000 });
      await bitableOption.click();
      console.log('Clicked bitable option, waiting for new page...');
      await page.waitForTimeout(3000);

      const pageCountAfter = context.pages().length;
      console.log('Pages after click:', pageCountAfter);
      await page.screenshot({ path: `${outputDir}/diag-step6-after-bitable-click.png` });

      // Check if new page opened
      if (pageCountAfter > pageCountBefore) {
        const newPage = await newPagePromise;
        await newPage.waitForLoadState('domcontentloaded');
        await newPage.waitForTimeout(3000);
        console.log('New page URL:', newPage.url());
        await newPage.screenshot({ path: `${outputDir}/diag-step7-new-page.png` });
        console.log(JSON.stringify({ success: true, message: 'New page opened successfully', url: newPage.url() }));
      } else {
        console.log('No new page opened. Current URL:', page.url());
        console.log(JSON.stringify({ success: false, error: 'No new tab opened after clicking bitable option' }));
      }
    } catch (e) {
      console.log('Error during bitable option click:', e.message);
      await page.screenshot({ path: `${outputDir}/diag-step6-error.png` });
      console.log(JSON.stringify({ success: false, error: e.message }));
    }

  } finally {
    await browser.close();
  }
}

diagnose().catch(e => {
  console.error('Fatal:', e.message);
  process.exit(1);
});
