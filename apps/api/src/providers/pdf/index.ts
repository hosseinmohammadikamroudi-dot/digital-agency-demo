import { execFile } from 'node:child_process'
import { accessSync, constants as fsConstants } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import type { AppConfig } from '../../config/env'

const execFileAsync = promisify(execFile)

export type PdfRenderInput = {
  html: string
  filename?: string
}

export interface PdfRenderer {
  readonly kind: string
  isAvailable(): boolean
  render(input: PdfRenderInput): Promise<Buffer>
}

export class UnavailablePdfRenderer implements PdfRenderer {
  readonly kind = 'unavailable'

  isAvailable(): boolean {
    return false
  }

  async render(): Promise<Buffer> {
    throw new Error('PDF renderer is not available in this environment')
  }
}

export class FakePdfRenderer implements PdfRenderer {
  readonly kind = 'fake'
  readonly calls: PdfRenderInput[] = []

  isAvailable(): boolean {
    return true
  }

  async render(input: PdfRenderInput): Promise<Buffer> {
    this.calls.push(input)
    return Buffer.from(`%PDF-1.4\n% fake pdf for ${input.filename ?? 'document'}\n%%EOF\n`, 'utf8')
  }
}

function isExecutable(filePath: string): boolean {
  try {
    accessSync(filePath, fsConstants.X_OK)
    return true
  } catch {
    return false
  }
}

function findOnPath(command: string): string | null {
  const pathValue = process.env.PATH ?? ''
  for (const directory of pathValue.split(path.delimiter)) {
    if (!directory) continue
    const candidate = path.join(directory, command)
    if (isExecutable(candidate)) return candidate
  }
  return null
}

export function findChromiumExecutable(configuredPath?: string): string | null {
  if (configuredPath) {
    return isExecutable(configuredPath) ? configuredPath : null
  }
  const candidates = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']
  for (const candidate of candidates) {
    const found = findOnPath(candidate)
    if (found) return found
  }
  return null
}

export class ChromiumPdfRenderer implements PdfRenderer {
  readonly kind = 'chromium'

  constructor(
    private readonly executable: string,
    private readonly timeoutMs = 30_000,
  ) {}

  isAvailable(): boolean {
    return isExecutable(this.executable)
  }

  async render(input: PdfRenderInput): Promise<Buffer> {
    const workDir = await mkdtemp(path.join(tmpdir(), 'agency-pdf-'))
    const htmlPath = path.join(workDir, 'document.html')
    const pdfPath = path.join(workDir, 'document.pdf')
    const profileDir = path.join(workDir, 'profile')
    try {
      await writeFile(htmlPath, input.html, 'utf8')
      const args = [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--no-pdf-header-footer',
        `--user-data-dir=${profileDir}`,
        `--print-to-pdf=${pdfPath}`,
        pathToFileURL(htmlPath).href,
      ]
      await execFileAsync(this.executable, args, {
        timeout: this.timeoutMs,
        maxBuffer: 4 * 1024 * 1024,
      })
      return await readFile(pdfPath)
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => undefined)
    }
  }
}

export function createPdfRenderer(config: AppConfig): PdfRenderer {
  if (config.PDF_RENDERER === 'none') {
    return new UnavailablePdfRenderer()
  }
  const executable = findChromiumExecutable(config.PDF_CHROMIUM_PATH)
  if (!executable) {
    return new UnavailablePdfRenderer()
  }
  return new ChromiumPdfRenderer(executable, config.PDF_TIMEOUT_MS)
}
