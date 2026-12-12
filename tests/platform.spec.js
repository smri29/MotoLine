import {test,expect} from '@playwright/test';

test('platform boot stays within the browser performance budget', async ({page}) => {
  await page.goto('/?test=1');
  await expect(page.locator('#game')).toBeVisible();
  const navigation=await page.evaluate(()=>performance.getEntriesByType('navigation')[0]);
  expect(navigation.domContentLoadedEventEnd).toBeLessThan(12_000);
});

test('interactive controls have accessible names and consent is explicit', async ({page}) => {
  await page.goto('/?test=1');
  const unnamed=await page.locator('button').evaluateAll(buttons=>buttons.filter(button=>!(button.getAttribute('aria-label')||button.textContent?.trim()||button.getAttribute('title')||button.querySelector('img[alt]')?.getAttribute('alt'))).map(button=>button.outerHTML));
  expect(unnamed).toEqual([]);
  await expect(page.locator('#consent-banner')).toBeVisible();
  await page.locator('[data-consent="essential"]').click();
  await expect(page.locator('#consent-banner')).toBeHidden();
});
