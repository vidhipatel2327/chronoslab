import { test, expect } from '@playwright/test'

test.describe('Production performance', () => {
  test.skip(
    process.env.CHRONOSLAB_E2E_PRODUCTION !== '1',
    'Requires a production build',
  )

  test('overview defers heavy analytical libraries', async ({
    page,
  }) => {
    const scripts = new Set<string>()

    page.on('request', (request) => {
      if (request.resourceType() === 'script') {
        scripts.add(request.url())
      }
    })

    await page.goto('/')

    await expect(
      page.getByRole('heading', {
        name: 'Intelligence overview',
        exact: true,
      }),
    ).toBeVisible()

    await page.waitForLoadState('load')

    const loaded = [...scripts]

    expect(
      loaded.some((url) =>
        /\/assets\/dist-[^/]+\.js/.test(url),
      ),
    ).toBe(false)

    expect(
      loaded.some((url) =>
        /jspdf|html2canvas|autotable/i.test(url),
      ),
    ).toBe(false)

    expect(
      loaded.some((url) =>
        /ForecastStudio-|BacktestingLab-|ExplainableAI-/.test(url),
      ),
    ).toBe(false)
  })

  test('forecasting workspace loads on demand', async ({
    page,
  }) => {
    const scripts = new Set<string>()

    page.on('request', (request) => {
      if (request.resourceType() === 'script') {
        scripts.add(request.url())
      }
    })

    await page.goto('/')

    await expect(
      page.getByRole('heading', {
        name: 'Intelligence overview',
      }),
    ).toBeVisible()

    expect(
      [...scripts].some((url) =>
        url.includes('ForecastStudio-'),
      ),
    ).toBe(false)

    await page.getByRole('navigation', {
      name: 'Main navigation',
    }).getByRole('link', {
      name: 'Forecast Studio',
    }).click()

    await expect(
      page.getByRole('heading', {
        name: 'Forecast Studio',
        level: 1,
        exact: true,
      }),
    ).toBeVisible()

    expect(
      [...scripts].some((url) =>
        url.includes('ForecastStudio-'),
      ),
    ).toBe(true)
  })
})
