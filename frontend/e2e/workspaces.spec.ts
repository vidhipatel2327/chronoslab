import { test, expect } from '@playwright/test'

const workspaces = [
  ['/', 'Overview'],
  ['/datasets', 'Data Explorer'],
  ['/forecasting', 'Forecast Studio'],
  ['/anomalies', 'Anomaly Intelligence'],
  ['/backtesting', 'Backtesting Lab'],
  ['/explainability', 'Explainable AI'],
  ['/scenarios', 'Scenario Simulator'],
  ['/experiments', 'Experiment History'],
  ['/registry', 'Model Registry'],
]

for (const [route, title] of workspaces) {
  test(`${title} workspace loads`, async ({ page }) => {
    await page.goto(route)

    await expect(page).toHaveTitle(
      `${title} | ChronosLab`,
    )

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: title === 'Overview'
          ? 'Intelligence overview'
          : title,
        exact: true,
      }),
    ).toBeVisible()

    await expect(
      page.locator('.workspace-loading'),
    ).toHaveCount(0)


    await expect(
      page.getByRole('navigation', {
        name: 'Main navigation',
      }),
    ).toBeVisible()

    await expect(
      page.getByRole('button', {
        name: 'Open Help Center',
      }),
    ).toBeVisible()

    await expect(
      page.locator('.recovery-screen'),
    ).toHaveCount(0)
  })
}

test('Help Center search and keyboard dismissal', async ({
  page,
}) => {
  await page.goto('/forecasting')

  await page.getByRole('button', {
    name: 'Open Help Center',
  }).click()

  const dialog = page.getByRole('dialog')

  await expect(dialog).toBeVisible()

  await dialog.getByRole('textbox', {
    name: 'Search help topics',
  }).fill('RMSE')

  await expect(
    dialog.getByText('RMSE', { exact: true }),
  ).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(dialog).not.toBeVisible()
})

test('unknown routes provide recovery navigation', async ({
  page,
}) => {
  await page.goto('/missing-workspace')

  await expect(
    page.getByRole('heading', {
      name: 'Workspace not found',
    }),
  ).toBeVisible()

  await page.getByRole('link', {
    name: 'Return to overview',
  }).click()

  await expect(page).toHaveURL(/\/$/)
})

test('sidebar compacts on smaller screens', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 850,
    height: 900,
  })

  await page.goto('/')

  const sidebar = page.locator('.sidebar')
  const bounds = await sidebar.boundingBox()

  expect(bounds).not.toBeNull()
  expect(bounds!.width).toBeLessThanOrEqual(70)

  await expect(
    sidebar.getByRole('link', {
      name: 'Forecast Studio',
    }),
  ).toBeVisible()
})

test('desktop sidebar restores full width', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 1440,
    height: 900,
  })

  await page.goto('/')

  const bounds = await page.locator(
    '.sidebar',
  ).boundingBox()

  expect(bounds).not.toBeNull()
  expect(bounds!.width).toBeGreaterThan(200)
})

test('unsupported uploads show helpful feedback', async ({
  page,
}) => {
  await page.goto('/datasets')

  await page.locator(
    '.dataset-upload-guide input[type="file"]',
  ).setInputFiles({
    name: 'unsupported.exe',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('test'),
  })

  await expect(
    page.locator('.dataset-upload-guide').getByRole('alert'),
  ).toContainText('Unsupported file format')
})
