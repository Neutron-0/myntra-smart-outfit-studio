import { expect, test } from "@playwright/test";

test.describe("Myntra Studio E2E Storefront Journey", () => {
  test("guest discovery, fit profile, lookbook share, checkout, feedback & insights", async ({
    page,
    context,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /SEASON EDIT & EXACT FIT/i })
    ).toBeVisible();
    await expect(page.getByText(/Showing 24 items/i)).toBeVisible();

    // Filter Men's Edit (12)
    await page.getByRole("button", { name: /Men's Edit \(12\)/i }).click();
    await expect(page.getByText(/Showing 12 items/i)).toBeVisible();

    // Open Product Detail & recalculate Fit Advisor
    await page
      .getByRole("button", { name: /Olive Linen Relaxed Overshirt/i })
      .first()
      .click();
    await expect(
      page.getByRole("heading", { name: /Olive Linen Relaxed Overshirt/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Recalculate Fit/i }).click();
    await expect(page.getByText(/moderate evidence/i)).toBeVisible();

    // Transition to Lookbook
    await page.getByRole("button", { name: /Build Outfit/i }).click();
    await expect(page).toHaveURL(/\/lookbook/);

    // Fill Bottoms + Footwear
    await page.getByRole("button", { name: "Bottoms", exact: true }).first().click();
    await page
      .getByRole("button", { name: /Indigo Tapered Stretch Denim/i })
      .click();
    await page.getByRole("button", { name: "Footwear", exact: true }).first().click();
    await page
      .getByRole("button", { name: /Minimalist White Court Sneakers/i })
      .click();

    await expect(page.getByText(/Compatibility Breakdown/i)).toBeVisible();

    // Save & Share URL reconstruction in fresh page
    await page.getByLabel(/Outfit Name/i).fill("Playwright Judge Look");
    await page.getByRole("button", { name: /Save Locally/i }).click();
    await page.getByRole("button", { name: /Share URL/i }).click();
    const shareText = await page.locator("text=/\\/lookbook\\?top=/").textContent();
    expect(shareText).toBeTruthy();

    const freshPage = await context.newPage();
    await freshPage.goto(
      shareText!.replace(/^Share Link:\s*/i, "").trim()
    );
    await expect(
      freshPage.getByLabel(/Outfit Name/i)
    ).toHaveValue("Playwright Judge Look");
    await freshPage.close();

    // Add Look to Bag & Mock Checkout
    await page.getByRole("button", { name: /Add Look to Bag/i }).click();
    await expect(page.getByText(/Shopping Bag \(3\)/i)).toBeVisible();

    await page.getByLabel(/Recipient Name/i).fill("Judge Tester");
    await page.getByLabel(/Email Address/i).fill("judge@example.com");
    await page
      .getByLabel(/Delivery Address/i)
      .fill("42 Demo Street, Bengaluru 560001");
    await page
      .getByRole("button", { name: /Reserve & Continue to Myntra/i })
      .click();
    await expect(
      page.getByText(/Stock Reserved — Complete Payment on Myntra/i)
    ).toBeVisible();

    // Submit Fit Feedback on /orders
    await page
      .getByRole("button", { name: /Track Order & Fit Feedback/i })
      .click();
    await expect(page).toHaveURL(/\/orders/);
    await page
      .getByRole("button", { name: /Rate Fit \/ Return/i })
      .first()
      .click();
    await page.getByRole("button", { name: "Exchange" }).click();
    await page.getByRole("button", { name: /Submit Feedback/i }).click();
    await expect(page.getByText(/Fit Feedback Submitted/i)).toBeVisible();

    // Verify Store Insights updated & Reset Demo Data
    await page.getByRole("link", { name: /View Store Insights/i }).click();
    await expect(page).toHaveURL(/\/insights/);
    await expect(page.getByText("Playwright Judge Look").first()).toBeVisible();

    await page.getByRole("button", { name: /Reset Demo Data/i }).click();
    await expect(page.getByText(/No outfits saved yet/i).first()).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
