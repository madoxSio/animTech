import { type Page, type WebSocketRoute, test as base, expect } from '@playwright/test';

export const ACCOUNTS = {
  direction: { email: 'direction@animtech.test', password: 'Direction123!' },
  lea: { email: 'lea@animtech.test', password: 'Animateur123!' },
  karim: { email: 'karim@animtech.test', password: 'Animateur123!' },
} as const;

type Account = { email: string; password: string };

export async function login(page: Page, account: Account): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Mot de passe').fill(account.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/activities$/);
}

export { expect };

export const test = base.extend<{ openAs: (account: Account) => Promise<Page> }>({
  openAs: async ({ browser }, use) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await use(async (account) => {
      const context = await browser.newContext();
      contexts.push(context);
      const page = await context.newPage();
      await login(page, account);
      return page;
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
});

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function joinRoom(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: new RegExp(escapeRegExp(title)) }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

export const members = (page: Page) => page.getByLabel('Membres en ligne');
export const messages = (page: Page) => page.getByRole('list', { name: 'Messages', exact: true });

export async function say(page: Page, text: string): Promise<void> {
  await page.getByLabel('Message', { exact: true }).fill(text);
  await page.getByRole('button', { name: 'Envoyer', exact: true }).click();
}

export const enrolled = (page: Page) => page.getByLabel('Jeunes inscrits');
export const places = (page: Page) => page.getByLabel('Places restantes');
export const panel = (page: Page) => page.getByLabel('Inscriptions');
export const refusal = (page: Page) => panel(page).getByRole('alert');
export const confirmation = (page: Page) => panel(page).getByRole('status');

export const enrollButton = (page: Page, firstName: string) =>
  page.getByRole('button', { name: new RegExp(`^Inscrire ${firstName} `) });

export async function chooseChild(page: Page, firstName: string): Promise<void> {
  await page.getByLabel('Jeune à inscrire').fill(firstName);
  await expect(enrollButton(page, firstName)).toBeVisible();
}

export async function enroll(page: Page, firstName: string): Promise<void> {
  await chooseChild(page, firstName);
  await enrollButton(page, firstName).click();
}

export async function openFromMenu(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('link', { name, exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

export async function unenroll(page: Page, firstName: string): Promise<void> {
  await page.getByRole('button', { name: `Désinscrire ${firstName}` }).click();
  await expect(enrolled(page)).not.toContainText(firstName);
}

export async function cuttableSocket(page: Page) {
  let down = false;
  const open = new Set<WebSocketRoute>();
  await page.routeWebSocket(/\/api\/socket\.io\//, (ws) => {
    if (down) return void ws.close();
    ws.connectToServer();
    open.add(ws);
  });
  await page.reload();
  return {
    cut: async () => {
      down = true;
      await Promise.all([...open].map((ws) => ws.close()));
      open.clear();
    },
    restore: () => {
      down = false;
    },
  };
}
