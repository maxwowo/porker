import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoAxeViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const blocking = results.violations.filter(
    (violation) => violation.impact === "critical" || violation.impact === "serious",
  );
  expect(
    blocking,
    `${label}: ${JSON.stringify(
      blocking.map((violation) => ({
        id: violation.id,
        help: violation.help,
        targets: violation.nodes.map((node) => node.target),
      })),
      null,
      2,
    )}`,
  ).toEqual([]);
}

async function createRoom(page: Page, name: string): Promise<string> {
  await page.goto("/");
  await page.getByLabel("Your name").fill(name);
  const submit = page.getByRole("button", { name: /Deal me in/ });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await submit.click();
    try {
      await page.waitForURL(/\/r\/[2-9A-HJKMNP-Z]{6}$/, { timeout: 10_000 });
      break;
    } catch {
      if (attempt === 2) throw new Error("Room creation never succeeded");
    }
  }
  const code = page.url().match(/\/r\/([2-9A-HJKMNP-Z]{6})$/)?.[1];
  if (!code) throw new Error(`Expected a room URL, got ${page.url()}`);
  await expect(page.getByRole("button", { name: "Vote 5", exact: true })).toBeVisible();
  return code;
}

async function joinRoom(page: Page, code: string, name: string): Promise<void> {
  await page.goto(`/r/${code}`);
  await page.getByLabel("Display name").fill(name);
  await page.getByRole("button", { name: "Join the table" }).click();
  await expect(page.getByRole("button", { name: "Vote 5", exact: true })).toBeVisible();
}

function tile(page: Page, name: string) {
  return page.getByRole("listitem").filter({ hasText: name });
}

test("two players vote privately, reveal, reset, and leave", async ({ browser }) => {
  const aliceContext = await browser.newContext();
  const bobContext = await browser.newContext();
  const alice = await aliceContext.newPage();
  const bob = await bobContext.newPage();

  try {
    const code = await createRoom(alice, "Alice");
    await expectNoAxeViolations(alice, "room (alone, voting)");

    await joinRoom(bob, code, "Bob");
    await expectNoAxeViolations(bob, "join gate / room (voting)");

    await expect(tile(alice, "Bob")).toBeVisible();
    await expect(tile(bob, "Alice")).toBeVisible();

    // Both vote; neither should see the other's card while voting.
    await alice.getByRole("button", { name: "Vote 5", exact: true }).click();
    await bob.getByRole("button", { name: "Vote 8", exact: true }).click();

    await expect(alice.getByText("Everyone is in.")).toBeVisible();
    await expect(tile(alice, "Bob")).toContainText("Card in");
    await expect(tile(alice, "Bob")).not.toContainText("8");
    await expect(tile(bob, "Alice")).not.toContainText("5");

    // Reveal shows both cards and the numbers.
    await alice.getByRole("button", { name: /Reveal 2 cards/ }).click();
    await expect(tile(alice, "Bob")).toContainText("8");
    await expect(tile(bob, "Alice")).toContainText("5");
    await expect(alice.getByText("Average")).toBeVisible();
    await expect(alice.getByText("6.5").first()).toBeVisible();
    await expectNoAxeViolations(alice, "room (revealed)");

    // A new round clears the table.
    await bob.getByRole("button", { name: /New round/ }).click();
    await expect(alice.getByText("Round 2", { exact: true })).toBeVisible();
    await expect(alice.getByRole("button", { name: "Vote 5", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    // Refreshing restores my seat and my vote.
    await alice.getByRole("button", { name: "Vote 5", exact: true }).click();
    await expect(alice.getByRole("button", { name: "Vote 5", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await alice.reload();
    await expect(alice.getByRole("button", { name: "Vote 5", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Leaving removes me from everyone else's table.
    await bob.getByRole("button", { name: "Leave" }).click();
    await expect(bob).toHaveURL(/\/$/);
    await expect(tile(alice, "Bob")).toHaveCount(0);
  } finally {
    await aliceContext.close();
    await bobContext.close();
  }
});

test("home page validation and join errors", async ({ page }) => {
  await page.goto("/");
  await expectNoAxeViolations(page, "home");

  await page.getByLabel("Your name").fill("   ");
  await page.getByRole("button", { name: /Deal me in/ }).click();
  await expect(page.getByText("Use a name between 1 and 32 characters.")).toBeVisible();

  await page.getByLabel("Have a code?").fill("AB");
  await page.getByRole("button", { name: "Join", exact: true }).click();
  await expect(page.getByText(/That code is not valid/)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("joining by code from the home page reaches the join gate", async ({ page }) => {
  const creator = await page.context().browser()?.newContext();
  const codePage = await creator?.newPage();
  if (!codePage) throw new Error("Expected a second page");

  try {
    const code = await createRoom(codePage, "Carol");

    await page.goto("/");
    await page.getByLabel("Have a code?").fill(code.toLowerCase());
    await page.getByRole("button", { name: "Join", exact: true }).click();

    await expect(page.getByText(`Room ${code}`)).toBeVisible();
    await expect(page.getByLabel("Display name")).toBeVisible();
  } finally {
    await creator?.close();
  }
});

test("missing and malformed rooms explain themselves", async ({ page }) => {
  await page.goto("/r/ZZZZZZ");
  await expect(page.getByText("This table has cleared out.")).toBeVisible();

  await page.goto("/r/abc");
  await expect(page.getByText("That room code looks off.")).toBeVisible();
});

test("theme choice persists across reloads", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Switch to (dark|light) mode/ }).click();
  const themeClass = await page.locator("html").getAttribute("class");
  expect(themeClass).toMatch(/dark|light/);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("class", themeClass ?? "");
});
