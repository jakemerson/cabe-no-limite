import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function uploadFixture(page: Page, format = 'webp') {
  const base64 = await page.evaluate((type) => {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 520
    const context = canvas.getContext('2d')!
    const pixels = context.createImageData(canvas.width, canvas.height)
    let seed = 1
    for (let index = 0; index < pixels.data.length; index += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      pixels.data[index] = seed & 255
      pixels.data[index + 1] = (seed >>> 8) & 255
      pixels.data[index + 2] = (seed >>> 16) & 255
      pixels.data[index + 3] = (index / 4) % canvas.width >= 100 ? 255 : 0
    }
    context.putImageData(pixels, 0, 0)
    return canvas.toDataURL(type, 0.9).split(',')[1]
  }, `image/${format}`)

  await page.locator('input[type=file]').setInputFiles({
    name: `foto.${format === 'jpeg' ? 'jpg' : format}`,
    mimeType: `image/${format}`,
    buffer: Buffer.from(base64, 'base64'),
  })
  await expect(page.getByRole('img', { name: 'Imagem original' })).toBeVisible()
}

async function downloadResult(page: Page) {
  const pendingDownload = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Baixar imagem' }).click()
  const download = await pendingDownload
  const path = await download.path()
  return { bytes: await readFile(path), name: download.suggestedFilename() }
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('converte WebP transparente em PNG sem teto e preserva as dimensões', async ({ page }) => {
  await uploadFixture(page)
  await page.getByRole('radio', { name: 'PNG' }).check()
  await expect(page.getByRole('textbox', { name: 'Tamanho máximo' })).toBeEmpty()
  await page.getByRole('button', { name: 'Converter imagem' }).click()

  const output = page.getByRole('img', { name: 'Imagem convertida' })
  await expect(output).toBeVisible()
  const stats = await output.evaluate(async (image: HTMLImageElement) => {
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    return [image.naturalWidth, image.naturalHeight, context.getImageData(0, 0, 1, 1).data[3]]
  })
  expect(stats).toEqual([800, 520, 0])

  const { bytes, name } = await downloadResult(page)
  expect(name).toBe('foto-convertida.png')
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
})

test('converte JPG em WebP dentro do limite em MB com vírgula', async ({ page }) => {
  await uploadFixture(page, 'jpeg')
  await page.getByRole('radio', { name: 'WebP' }).check()
  await page.getByRole('textbox', { name: 'Tamanho máximo' }).fill('0,015')
  await page.getByRole('combobox', { name: 'Unidade do limite' }).selectOption('MB')
  await page.getByRole('button', { name: 'Converter imagem' }).click()
  await expect(page.getByText('Dentro do limite')).toBeVisible()

  const { bytes, name } = await downloadResult(page)
  expect(name).toBe('foto-convertida.webp')
  expect(bytes.subarray(8, 12).toString()).toBe('WEBP')
  expect(bytes.length).toBeGreaterThan(0)
  expect(bytes.length).toBeLessThanOrEqual(15_000)
})

test('reduz as dimensões de PNG e entrega o arquivo no teto', async ({ page }) => {
  await uploadFixture(page, 'png')
  await page.getByRole('radio', { name: 'PNG' }).check()
  await page.getByRole('textbox', { name: 'Tamanho máximo' }).fill('10')
  await page.getByRole('button', { name: 'Converter imagem' }).click()

  const output = page.getByRole('img', { name: 'Imagem convertida' })
  await expect(output).toBeVisible()
  const width = await output.evaluate(async (image: HTMLImageElement) => {
    await image.decode()
    return image.naturalWidth
  })
  expect(width).toBeLessThan(800)
  expect((await downloadResult(page)).bytes.length).toBeLessThanOrEqual(10_000)
})

test('recusa um teto impossível e permite reconverter a original em JPG', async ({ page }) => {
  await uploadFixture(page)
  await page.getByRole('radio', { name: 'PNG' }).check()
  const limit = page.getByRole('textbox', { name: 'Tamanho máximo' })
  await limit.fill('0,001')
  await page.getByRole('button', { name: 'Converter imagem' }).click()
  await expect(page.getByRole('alert')).toContainText('Aumente o limite')
  await expect(page.getByRole('link', { name: 'Baixar imagem' })).toHaveCount(0)

  await limit.clear()
  await page.getByRole('radio', { name: 'JPG' }).check()
  await page.getByRole('button', { name: 'Converter imagem' }).click()
  await expect(page.getByRole('img', { name: 'Imagem original' })).toBeVisible()
  const { bytes, name } = await downloadResult(page)
  expect(name).toBe('foto-convertida.jpg')
  expect(bytes.subarray(0, 2).toString('hex')).toBe('ffd8')
})

test('valida arquivos, ativa tema escuro e cabe numa tela estreita', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.getByRole('button', { name: 'Ativar tema escuro' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.locator('input[type=file]').setInputFiles({
    name: 'arquivo.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Não é imagem'),
  })
  await expect(page.getByRole('alert')).toContainText('JPG, PNG ou WebP')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('abre o seletor de imagem pelo teclado e indica a falta da imagem', async ({ page }) => {
  await page.getByRole('button', { name: 'Converter imagem' }).click()
  await expect(page.getByRole('alert')).toContainText('Escolha uma imagem para converter')
  await expect(page.getByRole('button', { name: 'Escolher imagem' })).toBeFocused()
  const pendingChooser = page.waitForEvent('filechooser')
  await page.keyboard.press('Enter')
  await pendingChooser
})
