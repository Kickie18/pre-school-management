import { Page, Locator } from '@playwright/test';

export const SUPER_ADMIN = {
  email: 'superadmin@preschool.local',
  password: 'Admin@123',
};

/** Opens a Material `<mat-select>` and picks the option whose text matches. */
export async function selectMatOption(page: Page, select: Locator, optionText: string): Promise<void> {
  await select.click();
  await page.getByRole('option', { name: optionText }).click();
}

export async function login(page: Page, email = SUPER_ADMIN.email, password = SUPER_ADMIN.password): Promise<void> {
  await page.goto('/auth/login');
  await page.locator('input[formcontrolname="email"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL('**/dashboard');
}

export async function fillAddress(page: Page, prefix = ''): Promise<void> {
  await page.locator('input[formcontrolname="addressLine1"]').fill(`${prefix}12 Sunrise Blvd`);
  await page.locator('input[formcontrolname="city"]').fill('Chennai');
  await page.locator('input[formcontrolname="state"]').fill('Tamil Nadu');
  await page.locator('input[formcontrolname="postalCode"]').fill('600001');
  await page.locator('input[formcontrolname="country"]').fill('India');
}
