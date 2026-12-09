import { expect, test } from '@playwright/test'

test('task lifecycle, persistence and virtualization', async ({ page }) => {
  await page.goto('/')
  const rows = page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')

  // add
  await page.getByLabel('New task').fill('Buy milk')
  await page.getByRole('button', { name: 'Add' }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Buy milk')

  // edit
  await page.getByRole('button', { name: 'Edit "Buy milk"' }).click()
  const editor = page.getByLabel('Task title')
  await editor.fill('Buy oat milk')
  await editor.press('Enter')
  await expect(rows.first()).toContainText('Buy oat milk')

  // complete
  await rows.first().getByRole('checkbox').check()
  await expect(rows.first()).toHaveClass(/task-row--done/)
  await expect(page.getByText('0 left')).toBeVisible()

  // filter
  await page.getByLabel('Active', { exact: true }).check()
  await expect(rows).toHaveCount(0)
  await page.getByLabel('Done', { exact: true }).check()
  await expect(rows).toHaveCount(1)
  await page.getByLabel('All', { exact: true }).check()
  await expect(rows).toHaveCount(1)

  // delete + undo
  await page.getByRole('button', { name: 'Delete "Buy oat milk"' }).click()
  await expect(rows).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Buy oat milk')

  // persistence (saves are debounced; wait for the write, no fixed sleep)
  await page.waitForFunction(() =>
    Object.keys(localStorage).some((k) => (localStorage.getItem(k) ?? '').includes('Buy oat milk')),
  )
  await page.reload()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Buy oat milk')
  await expect(rows.first().getByRole('checkbox')).toBeChecked()

  // virtualization with 10,000 seeded tasks
  await page.getByRole('button', { name: /Load 10,000 sample tasks/ }).click()
  await expect(rows.first()).toContainText('1. ')
  await expect(page.getByText('8000 left')).toBeVisible()
  expect(await rows.count()).toBeLessThan(100)
  expect(await rows.count()).toBeGreaterThan(0)

  // scroll to the end
  const scroller = page.getByTestId('task-list-scroller')
  await scroller.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await expect(page.getByText('10000. ')).toBeVisible()
  expect(await rows.count()).toBeLessThan(100)
})
