import {test,expect} from '@playwright/test';

test('boots the race and responds to throttle input', async ({page}) => {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?test=1');
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#maproad')).not.toHaveAttribute('d', '');
  await expect(page.locator('#combo-multiplier')).toHaveText('SCORE x1.0');
  await page.evaluate(()=>window.__motolineTest.start());
  await page.keyboard.down('w');
  await expect.poll(async()=>Number(await page.locator('#speed').textContent())).toBeGreaterThan(0);
  await page.keyboard.up('w');
  expect(errors).toEqual([]);
});

test('15 coins create a Nitro charge and Shift consumes it', async ({page}) => {
  await page.goto('/?test=1');
  await page.evaluate(()=>window.__motolineTest.start());
  await page.keyboard.down('w');
  await expect.poll(async()=>Number(await page.locator('#speed').textContent())).toBeGreaterThan(20);
  await page.evaluate(()=>window.__motolineTest.grantCoins(15));
  await expect(page.locator('#nitro-cost')).toHaveText('READY x1');
  await expect(page.locator('#mission1')).toHaveClass(/complete/);
  await page.keyboard.down('Shift');
  await expect(page.locator('#nitro-status')).toHaveText('ACTIVE');
  await page.keyboard.up('Shift');
  await page.keyboard.up('w');
});

test('pause, resume and finish result summary work', async ({page}) => {
  await page.goto('/?test=1');
  await page.evaluate(()=>window.__motolineTest.start());
  await page.keyboard.press('p');
  await expect(page.locator('#overlay-title')).toHaveText('RACE PAUSED');
  await page.evaluate(()=>window.__motolineTest.start());
  await page.evaluate(()=>window.__motolineTest.finish());
  await expect(page.locator('#overlay-title')).toHaveText('RACE COMPLETE');
  await expect(page.locator('#overlay-message')).toContainText('Top speed');
  await expect(page.locator('#overlay-message')).toContainText('Checkpoints 0/6');
});

test('time trial mode starts with a sector timer and bike archetype', async ({page}) => {
  await page.goto('/?test=1&mode=timeTrial&bike=sprint');
  await expect(page.locator('#mode')).toHaveText('TIME TRIAL');
  await expect.poll(async()=>await page.evaluate(()=>window.__motolineTest.state())).toMatchObject({mode:'timeTrial',bike:'sprint',timeRemaining:105});
  await page.evaluate(()=>window.__motolineTest.start());
  await page.keyboard.down('w');
  await expect.poll(async()=>Number(await page.locator('#speed').textContent())).toBeGreaterThan(0);
  await page.keyboard.up('w');
});

test('checkpoint produces a sector performance card', async ({page}) => {
  await page.goto('/?test=1');
  await page.evaluate(()=>window.__motolineTest.checkpoint());
  await expect(page.locator('#checkpoint-panel')).toHaveClass(/visible/);
  await expect(page.locator('#checkpoint-number')).toHaveText('01');
  await expect(page.locator('#checkpoint-sector')).toHaveText('ALPINE GATE');
  await expect(page.locator('#checkpoint-grade')).not.toHaveText('');
});

test('priority 2 keeps varied hazards and traffic archetypes in the race model', async ({page}) => {
  await page.goto('/?test=1');
  const state=await page.evaluate(()=>window.__motolineTest.state());
  expect(state.hazards).toEqual(expect.arrayContaining(['roadblock','oil','branch','gravel','cones','movingBarrier','policeBlock']));
  expect(state.trafficTypes).toEqual(expect.arrayContaining(['car','van']));
});

test('development test mode exposes deterministic race controls', async ({page}) => {
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?test=1');
  await page.evaluate(()=>window.__motolineTest.startAtCheckpoint(2));
  await expect.poll(async()=>Number(await page.locator('#distance').textContent())).toBeGreaterThan(1);
  await page.evaluate(()=>window.__motolineTest.forceObstacle('gravel'));
  await page.evaluate(()=>window.__motolineTest.grantCoins(15));
  await expect(page.locator('#nitro-cost')).toHaveText('READY x1');
  await page.evaluate(()=>window.__motolineTest.setDamage(100));
  expect(errors).toEqual([]);
});
