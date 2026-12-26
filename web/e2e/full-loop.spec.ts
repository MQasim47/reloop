import { expect, test, type Page } from "@playwright/test";

/**
 * The whole loop, with each role in its own tab of one browser (the demo keeps data in
 * localStorage, shared by tabs, and the signed-in role in sessionStorage, one per tab):
 * household books → collector accepts and weighs → household confirms → collector batches
 * → recycler receives → household sees DELIVERED and collects points.
 */

async function signIn(page: Page, role: "household" | "collector" | "recycler") {
  await page.goto("/sign-in");
  await page.locator(`[data-testid=demo-${role}]:not([disabled])`).click();
  await page.waitForURL(new RegExp(`/${role}`));
}

test("household → collector → recycler closes the loop", async ({ context }) => {
  // Fresh demo data.
  const household = await context.newPage();
  await household.goto("/sign-in");
  await household.evaluate(() => localStorage.clear());
  await signIn(household, "household");

  // 1. Household books a plastic pickup for tomorrow morning.
  await household.goto("/household/book");
  await household.getByTestId("cat-plastic").click();
  await household.getByTestId("wizard-next").click();
  await household.getByTestId("day-1").click();
  await household.getByTestId("window-morning").click();
  await household.getByTestId("wizard-next").click();
  await household.getByTestId("book-submit").click();
  await expect(household.getByTestId("booked")).toBeVisible();
  const code = (await household.getByTestId("booked-code").innerText()).trim();
  expect(code).toMatch(/^RL-\d+$/);
  await household.getByTestId("track-pickup").click();
  await household.waitForURL(/\/household\/pickups\/.+/);
  const pickupUrl = household.url();

  // 2. Collector (online in the demo) sees it nearby, accepts and weighs it.
  const collector = await context.newPage();
  await signIn(collector, "collector");
  const card = collector.locator(`[data-testid=request-card][data-code="${code}"]`);
  await expect(card).toBeVisible();
  await card.getByTestId("accept-request").click();
  // The repository simulates network latency; navigating before it resolves drops the write.
  await expect(card).toBeHidden();
  await collector.goto("/collector/active");
  const weigh = collector.locator(`[data-testid=weigh-card][data-code="${code}"]`);
  await weigh.getByTestId("weigh-plastic").click();
  for (const key of ["4", ".", "5"]) await collector.locator(`[data-key="${key}"]`).click();
  await expect(collector.getByTestId("numpad-display")).toHaveText("4.5");
  await collector.getByTestId("numpad-set").click();
  await expect(weigh.getByTestId("total-kg")).toContainText("4.5");
  await weigh.getByTestId("save-weights").click();
  await expect(collector.locator(`[data-testid=waiting-card][data-code="${code}"]`)).toBeVisible();

  // 3. Household confirms the weight.
  await household.goto(pickupUrl);
  await expect(household.getByTestId("confirm-panel")).toBeVisible();
  await household.getByTestId("confirm-weight").click();
  await expect(household.getByTestId("confirm-panel")).toBeHidden();

  // 4. Collector batches the plastic for a recycler.
  await collector.goto("/collector/batches");
  await collector.getByTestId("create-batch-plastic").click();
  await collector.waitForURL(/\/collector\/batches\/.+/);
  const batchCode = (await collector.getByTestId("batch-code").innerText()).trim();
  const totalKg = await collector.getByTestId("batch-total").getAttribute("data-kg");
  expect(batchCode).toMatch(/^[A-Z0-9]{6}$/);
  expect(Number(totalKg)).toBeGreaterThan(0);

  // 5. Recycler receives it by code with a matching weight.
  const recycler = await context.newPage();
  await signIn(recycler, "recycler");
  await recycler.goto("/recycler/receive");
  await recycler.getByTestId("receive-code").fill(batchCode);
  await recycler.getByTestId("find-batch").click();
  await recycler.getByTestId("received-kg").fill(String(totalKg));
  await recycler.getByTestId("submit-received").click();
  await expect(recycler.getByTestId("receive-result")).toHaveAttribute("data-flagged", "false");

  // 6. Household sees the loop closed and collects the points.
  await household.goto(pickupUrl);
  await expect(household.getByTestId("loop-closed")).toBeVisible();
  await household.getByTestId("collect-points").click();
  await expect(household.getByTestId("points-awarded")).toBeVisible();
  const awarded = Number((await household.getByTestId("points-awarded").innerText()).replace(/[^\d]/g, ""));
  // 4.5 kg plastic × 10 pts/kg + 25 loop bonus.
  expect(awarded).toBe(70);
});
