import { Check, ChevronDown, CircleAlert, Download, ImagePlus, LoaderCircle, LockKeyhole, Moon, Scan, Sun, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, FormEvent } from 'react'
import { convertImage, formats, openImage, parseLimit } from './conversion'
import type { ImageFormat, OpenImage, SizeUnit } from './conversion'

interface Output {
  blob: Blob
  url: string
  width: number
  height: number
  name: string
  limited: boolean
}

type Problem = { field: 'source' | 'limit' | 'conversion'; message: string }
type Theme = 'light' | 'dark'

const themeKey = 'cabe-no-limite-theme'
const sizeNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const presets = [
  { label: '200 KB', value: '200', unit: 'KB' },
  { label: '500 KB', value: '500', unit: 'KB' },
  { label: '1 MB', value: '1', unit: 'MB' },
] as const

function initialTheme(): Theme {
  try {
    const stored = localStorage.getItem(themeKey)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // The system preference still works when storage is unavailable.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function formatSize(bytes: number): string {
  if (bytes >= 1_000_000) return `${sizeNumber.format(bytes / 1_000_000)}\u00a0MB`
  if (bytes >= 1_000) return `${sizeNumber.format(bytes / 1_000)}\u00a0KB`
  return `${bytes}\u00a0B`
}

function ImagePreview({ url, label, width, height, size }: {
  url: string
  label: string
  width: number
  height: number
  size: number
}) {
  return (
    <figure className="min-w-0">
      <div className="preview-frame">
        <img src={url} alt={`Imagem ${label.toLowerCase()}`} width={width} height={height} draggable={false} />
      </div>
      <figcaption className="preview-caption">
        <div>
          <span className="preview-label">{label}</span>
          <span className="dimensions">{width} × {height} px</span>
        </div>
        <strong title={`${size.toLocaleString('pt-BR')} bytes`}>{formatSize(size)}</strong>
      </figcaption>
    </figure>
  )
}

function ErrorText({ message, id }: { message: string; id?: string }) {
  return (
    <p className="error-text" role="alert" id={id}>
      <CircleAlert size={17} aria-hidden="true" />
      {message}
    </p>
  )
}

export default function App() {
  const [theme, setTheme] = useState(initialTheme)
  const [source, setSource] = useState<OpenImage | null>(null)
  const [output, setOutput] = useState<Output | null>(null)
  const [format, setFormat] = useState<ImageFormat>('jpg')
  const [limitText, setLimitText] = useState('')
  const [unit, setUnit] = useState<SizeUnit>('KB')
  const [work, setWork] = useState<'opening' | 'converting' | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const chooseButton = useRef<HTMLButtonElement>(null)
  const limitInput = useRef<HTMLInputElement>(null)
  const busy = work !== null

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(themeKey, theme)
    } catch {
      // Theme switching works without persistence.
    }
  }, [theme])

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url)
    }
  }, [source])

  useEffect(() => {
    return () => {
      if (output) URL.revokeObjectURL(output.url)
    }
  }, [output])

  function updateLimit(value: string, nextUnit: SizeUnit = unit) {
    setLimitText(value)
    setUnit(nextUnit)
    setOutput(null)
    setProblem(null)
  }

  async function chooseFiles(files: FileList | null) {
    if (busy || !files?.length) return
    if (files.length > 1) {
      setProblem({ field: 'source', message: 'Escolha uma imagem por vez.' })
      return
    }

    setProblem(null)
    setWork('opening')
    try {
      setSource(await openImage(files[0]))
      setOutput(null)
    } catch (error) {
      setProblem({
        field: 'source',
        message: error instanceof Error ? error.message : 'Escolha outro arquivo para tentar de novo.',
      })
    } finally {
      setWork(null)
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    void chooseFiles(event.currentTarget.files)
    event.currentTarget.value = ''
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    setDragging(false)
    void chooseFiles(event.dataTransfer.files)
  }

  async function onConvert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setOutput(null)
    setProblem(null)

    if (!source) {
      setProblem({ field: 'source', message: 'Escolha uma imagem para converter.' })
      chooseButton.current?.focus()
      return
    }

    let limit: number | null
    try {
      limit = parseLimit(limitText, unit)
    } catch (error) {
      setProblem({
        field: 'limit',
        message: error instanceof Error ? error.message : 'Confira o tamanho informado.',
      })
      limitInput.current?.focus()
      return
    }

    setWork('converting')
    try {
      const result = await convertImage(source, format, limit)
      const name = source.file.name.replace(/\.[^.]+$/, '') || 'imagem'
      setOutput({
        ...result,
        url: URL.createObjectURL(result.blob),
        name: `${name}-convertida.${format}`,
        limited: limit !== null,
      })
    } catch (error) {
      setProblem({
        field: 'conversion',
        message: error instanceof Error ? error.message : 'Tente outro formato ou uma imagem menor.',
      })
    } finally {
      setWork(null)
    }
  }

  return (
    <>
      <a className="skip-link" href="#conversor">Ir para o conversor</a>
      <header className="site-header">
        <div className="shell header-inner">
          <div className="brand">
            <span className="brand-mark"><Scan size={21} strokeWidth={2.25} aria-hidden="true" /></span>
            <span>Cabe no Limite</span>
          </div>
          <button
            className="theme-toggle"
            type="button"
            aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
            title={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon size={19} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="shell main-content" id="conversor" tabIndex={-1}>
        <div className="intro">
          <h1>Converta imagens sob medida.</h1>
          <p>Troque o formato e, se precisar, faça a imagem caber em um tamanho máximo.</p>
        </div>

        <form className="workspace grid" onSubmit={onConvert}>
          <section
            className="image-panel min-w-0"
            aria-labelledby="image-title"
            onDragOver={(event) => {
              event.preventDefault()
              if (!busy && event.dataTransfer.types.includes('Files')) setDragging(true)
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
            }}
            onDrop={onDrop}
          >
            <div className="panel-heading">
              <h2 id="image-title">Imagem</h2>
              {source && <span className="file-kind">{formats[source.format].label}</span>}
            </div>
            <input
              ref={fileInput}
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              hidden
              disabled={busy}
              onChange={onFileChange}
            />

            {source ? (
              <>
                <div className={`preview-grid grid${output ? ' has-output' : ''}${dragging ? ' is-dragging' : ''}`}>
                  <ImagePreview
                    url={source.url}
                    label="Original"
                    width={source.width}
                    height={source.height}
                    size={source.file.size}
                  />
                  {output && (
                    <ImagePreview
                      url={output.url}
                      label="Convertida"
                      width={output.width}
                      height={output.height}
                      size={output.blob.size}
                    />
                  )}
                </div>
                <div className="source-row">
                  <span className="source-name truncate" title={source.file.name}>{source.file.name}</span>
                  <button
                    type="button"
                    className="replace-button"
                    disabled={busy}
                    onClick={() => fileInput.current?.click()}
                  >
                    {work === 'opening' ? 'Abrindo imagem…' : 'Trocar imagem'}
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                ref={chooseButton}
                className={`dropzone${dragging ? ' is-dragging' : ''}`}
                disabled={busy}
                aria-label="Escolher imagem"
                aria-describedby="drop-formats"
                onClick={() => fileInput.current?.click()}
              >
                <span className="drop-illustration" aria-hidden="true">
                  <ImagePlus size={33} strokeWidth={1.65} />
                </span>
                <span className="drop-title">{dragging ? 'Solte para abrir a imagem' : 'Arraste uma imagem aqui'}</span>
                <span className="drop-formats" id="drop-formats">JPG, PNG ou WebP</span>
                <span className="pick-label">
                  {work === 'opening'
                    ? <LoaderCircle className="spin" size={17} aria-hidden="true" />
                    : <Upload size={17} aria-hidden="true" />}
                  {work === 'opening' ? 'Abrindo imagem…' : 'Escolher imagem'}
                </span>
              </button>
            )}
            {problem?.field === 'source' && <ErrorText message={problem.message} />}
          </section>

          <section className="settings-panel min-w-0" aria-labelledby="settings-title">
            <div className="panel-heading"><h2 id="settings-title">Configurações</h2></div>
            <fieldset className="format-field" disabled={busy}>
              <legend>Formato de saída</legend>
              <div className="format-choices grid grid-cols-3">
                {(Object.keys(formats) as ImageFormat[]).map((choice) => (
                  <label className="format-choice" key={choice}>
                    <input
                      type="radio"
                      name="format"
                      value={choice}
                      checked={format === choice}
                      onChange={() => {
                        setFormat(choice)
                        setOutput(null)
                        setProblem(null)
                      }}
                    />
                    {formats[choice].label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="size-field">
              <div className="field-heading">
                <label htmlFor="limit">Tamanho máximo</label>
                <span>Opcional</span>
              </div>
              <div className="limit-control">
                <input
                  ref={limitInput}
                  id="limit"
                  name="max-size"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Ex. 500…"
                  value={limitText}
                  disabled={busy}
                  aria-invalid={problem?.field === 'limit' || undefined}
                  aria-describedby={problem?.field === 'limit' ? 'limit-error limit-hint' : 'limit-hint'}
                  onChange={(event) => updateLimit(event.target.value)}
                />
                <div className="unit-control">
                  <select
                    name="size-unit"
                    aria-label="Unidade do limite"
                    value={unit}
                    disabled={busy}
                    onChange={(event) => updateLimit(limitText, event.target.value as SizeUnit)}
                  >
                    <option>KB</option>
                    <option>MB</option>
                  </select>
                  <ChevronDown size={15} aria-hidden="true" />
                </div>
              </div>
              {problem?.field === 'limit' && <ErrorText id="limit-error" message={problem.message} />}
              <p className="field-hint" id="limit-hint">Em branco, mantém a resolução e usa a qualidade máxima do formato.</p>
              <div className="presets flex flex-wrap" aria-label="Limites rápidos" role="group">
                {presets.map((preset) => (
                  <button
                    className="preset"
                    key={preset.label}
                    type="button"
                    disabled={busy}
                    aria-pressed={limitText === preset.value && unit === preset.unit}
                    onClick={() => updateLimit(preset.value, preset.unit)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {problem?.field === 'conversion' && <ErrorText message={problem.message} />}
            <div className="actions">
              {output ? (
                <>
                  <div className="success-status" role="status">
                    <Check size={17} aria-hidden="true" />
                    {output.limited ? 'Dentro do limite' : 'Imagem convertida'}
                  </div>
                  <a className="primary-action" href={output.url} download={output.name}>
                    <Download size={18} aria-hidden="true" />
                    Baixar imagem
                  </a>
                </>
              ) : (
                <button className="primary-action" type="submit" disabled={busy}>
                  {work === 'converting'
                    ? <LoaderCircle className="spin" size={18} aria-hidden="true" />
                    : <Scan size={18} aria-hidden="true" />}
                  {work === 'converting' ? 'Convertendo…' : 'Converter imagem'}
                </button>
              )}
              <span role="status" className="sr-only">
                {work === 'converting' ? 'Convertendo imagem…' : work === 'opening' ? 'Abrindo imagem…' : ''}
              </span>
            </div>
          </section>
        </form>

        <footer className="privacy-note">
          <LockKeyhole size={16} aria-hidden="true" />
          A conversão acontece no seu dispositivo.
        </footer>
      </main>
    </>
  )
}
