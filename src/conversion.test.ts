import { describe, expect, it } from 'vitest'
import { fitImage, parseLimit } from './conversion'
import type { Encoder } from './conversion'

describe('parseLimit', () => {
  it('deixa o tamanho livre quando o campo está vazio', () => {
    expect(parseLimit('  ', 'KB')).toBeNull()
  })

  it('interpreta vírgula e ponto na base decimal', () => {
    expect(parseLimit('500', 'KB')).toBe(500_000)
    expect(parseLimit('1,25', 'MB')).toBe(1_250_000)
    expect(parseLimit('0.015', 'MB')).toBe(15_000)
    expect(parseLimit('0.0019', 'KB')).toBe(1)
  })

  it('converte decimais para bytes sem arredondamento binário', () => {
    expect(parseLimit('1.001', 'KB')).toBe(1_001)
    expect(parseLimit('1,000001', 'MB')).toBe(1_000_001)
  })

  it.each(['0', '-1', 'um', '1e3', '1,2.3', '1 000', '0.0001', '999999999999999999'])(
    'rejeita o limite inválido %s',
    (value) => expect(() => parseLimit(value, 'KB')).toThrow(),
  )
})

describe('fitImage', () => {
  const dimensions = { width: 800, height: 400 }

  function createEncoder(type: string, size: (width: number, quality?: number) => number) {
    const calls: { width: number; height: number; quality?: number }[] = []
    const encode: Encoder = async (width, height, quality) => {
      calls.push({ width, height, quality })
      return new Blob([new Uint8Array(size(width, quality))], { type })
    }
    return { encode, calls }
  }

  it.each([
    ['jpg', 'image/jpeg', 1],
    ['webp', 'image/webp', 1],
    ['png', 'image/png', undefined],
  ] as const)('mantém dimensões e usa a qualidade máxima sem teto em %s', async (format, type, quality) => {
    const { encode, calls } = createEncoder(type, () => 800)
    const result = await fitImage(dimensions, format, null, encode)
    expect(result).toMatchObject(dimensions)
    expect(result.blob.type).toBe(type)
    expect(calls).toEqual([{ ...dimensions, quality }])
  })

  it('para após a primeira codificação se o arquivo já couber', async () => {
    const { encode, calls } = createEncoder('image/jpeg', () => 500)
    const result = await fitImage(dimensions, 'jpg', 500, encode)
    expect(result.blob.size).toBe(500)
    expect(calls).toEqual([{ ...dimensions, quality: 1 }])
  })

  it('ajusta a qualidade antes de reduzir as dimensões', async () => {
    const { encode, calls } = createEncoder('image/webp', (_, quality = 1) => Math.round(quality * 1000))
    const result = await fitImage(dimensions, 'webp', 700, encode)
    expect(result).toMatchObject(dimensions)
    expect(result.blob.size).toBeGreaterThanOrEqual(690)
    expect(result.blob.size).toBeLessThanOrEqual(700)
    expect(calls.every(({ width }) => width === 800)).toBe(true)
  })

  it.each([
    ['png', 'image/png'],
    ['jpg', 'image/jpeg'],
  ] as const)('reduz as dimensões proporcionalmente se necessário em %s', async (format, type) => {
    const { encode } = createEncoder(type, (width) => width * 2)
    const result = await fitImage(dimensions, format, 400, encode)
    expect(result.width).toBeLessThan(800)
    expect(Math.abs(result.width / 2 - result.height)).toBeLessThanOrEqual(1)
    expect(result.blob.size).toBeLessThanOrEqual(400)
  })

  it('encolhe imagens estreitas até 1 por 1 sem perder o lado curto', async () => {
    const { encode, calls } = createEncoder('image/png', (width) => width + 66)
    const result = await fitImage({ width: 800, height: 1 }, 'png', 67, encode)
    expect(result).toMatchObject({ width: 1, height: 1 })
    expect(calls.every(({ height }) => height === 1)).toBe(true)
  })

  it('recusa um arquivo acima do limite mesmo no menor tamanho possível', async () => {
    const { encode } = createEncoder('image/png', () => 68)
    await expect(fitImage(dimensions, 'png', 67, encode)).rejects.toThrow(
      'Aumente o limite ou escolha outro formato.',
    )
  })

  it('recusa substituição silenciosa de formato feita pelo navegador', async () => {
    const { encode } = createEncoder('image/png', () => 800)
    await expect(fitImage(dimensions, 'webp', null, encode)).rejects.toThrow(
      'Seu navegador não consegue gerar WebP.',
    )
  })
})
