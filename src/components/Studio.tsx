import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AI_SYSTEM, parseAiIntent } from '../lib/ai'
import {
  buildEmail,
  buildSms,
  buildText,
  buildUpi,
  buildUrl,
  buildVcard,
  buildWifi,
  PAYLOAD_TYPES,
  type PayloadType,
  type WifiEnc,
} from '../lib/payload'

type Fields = Record<string, string | boolean>

const DEFAULTS: Record<PayloadType, Fields> = {
  text: { text: '' },
  url: { url: 'https://oriz.in' },
  wifi: { ssid: '', password: '', encryption: 'WPA', hidden: false },
  vcard: { firstName: '', lastName: '', org: '', title: '', phone: '', email: '', url: '', address: '' },
  upi: { pa: '', pn: '', am: '', tn: '' },
  email: { to: '', subject: '', body: '' },
  sms: { to: '', body: '' },
}

const VALID_TYPES = new Set<string>(PAYLOAD_TYPES.map((t) => t.id))

const inputCls =
  'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelCls = 'block text-sm font-medium text-foreground'
const btnPrimaryCls =
  'inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50'
const btnOutlineCls =
  'inline-flex items-center justify-center rounded-md border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50'

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function s(f: Fields, k: string): string {
  const v = f[k]
  return typeof v === 'string' ? v : ''
}

/** Assemble the encoded string from the active type + its fields. */
function encode(type: PayloadType, f: Fields): string {
  switch (type) {
    case 'text':
      return buildText(s(f, 'text'))
    case 'url':
      return buildUrl(s(f, 'url'))
    case 'wifi':
      return buildWifi({
        ssid: s(f, 'ssid'),
        password: s(f, 'password'),
        encryption: (s(f, 'encryption') || 'WPA') as WifiEnc,
        hidden: f.hidden === true,
      })
    case 'vcard':
      return buildVcard({
        firstName: s(f, 'firstName'),
        lastName: s(f, 'lastName'),
        org: s(f, 'org'),
        title: s(f, 'title'),
        phone: s(f, 'phone'),
        email: s(f, 'email'),
        url: s(f, 'url'),
        address: s(f, 'address'),
      })
    case 'upi':
      return buildUpi({ pa: s(f, 'pa'), pn: s(f, 'pn'), am: s(f, 'am'), tn: s(f, 'tn') })
    case 'email':
      return buildEmail({ to: s(f, 'to'), subject: s(f, 'subject'), body: s(f, 'body') })
    case 'sms':
      return buildSms({ to: s(f, 'to'), body: s(f, 'body') })
  }
}

function Field({
  label,
  k,
  fields,
  set,
  type = 'text',
  placeholder,
  textarea,
}: {
  label: string
  k: string
  fields: Fields
  set: (k: string, v: string | boolean) => void
  type?: string
  placeholder?: string
  textarea?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={`f-${k}`} className={labelCls}>
        {label}
      </label>
      {textarea ? (
        <textarea
          id={`f-${k}`}
          rows={3}
          className={inputCls}
          value={s(fields, k)}
          placeholder={placeholder}
          onChange={(e) => set(k, e.target.value)}
        />
      ) : (
        <input
          id={`f-${k}`}
          type={type}
          className={inputCls}
          value={s(fields, k)}
          placeholder={placeholder}
          onChange={(e) => set(k, e.target.value)}
        />
      )}
    </div>
  )
}

function TypeForm({
  type,
  fields,
  set,
}: {
  type: PayloadType
  fields: Fields
  set: (k: string, v: string | boolean) => void
}) {
  switch (type) {
    case 'text':
      return <Field label="Text" k="text" fields={fields} set={set} textarea placeholder="Type any text..." />
    case 'url':
      return <Field label="URL" k="url" fields={fields} set={set} placeholder="https://oriz.in" />
    case 'wifi':
      return (
        <div className="space-y-3">
          <Field label="Network (SSID)" k="ssid" fields={fields} set={set} placeholder="MyWiFi" />
          <Field label="Password" k="password" fields={fields} set={set} placeholder="Password" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="f-enc" className={labelCls}>
                Security
              </label>
              <select
                id="f-enc"
                className={inputCls}
                value={s(fields, 'encryption')}
                onChange={(e) => set('encryption', e.target.value)}
              >
                <option value="WPA">WPA/WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="f-hidden" className={labelCls}>
                Hidden network
              </label>
              <select
                id="f-hidden"
                className={inputCls}
                value={fields.hidden === true ? 'yes' : 'no'}
                onChange={(e) => set('hidden', e.target.value === 'yes')}
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </div>
          </div>
        </div>
      )
    case 'vcard':
      return (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="First name" k="firstName" fields={fields} set={set} />
            <Field label="Last name" k="lastName" fields={fields} set={set} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Organization" k="org" fields={fields} set={set} />
            <Field label="Title" k="title" fields={fields} set={set} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Phone" k="phone" fields={fields} set={set} type="tel" />
            <Field label="Email" k="email" fields={fields} set={set} type="email" />
          </div>
          <Field label="Website" k="url" fields={fields} set={set} placeholder="https://..." />
          <Field label="Address" k="address" fields={fields} set={set} />
        </div>
      )
    case 'upi':
      return (
        <div className="space-y-3">
          <Field label="UPI ID (VPA)" k="pa" fields={fields} set={set} placeholder="name@bank" />
          <Field label="Payee name" k="pn" fields={fields} set={set} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Amount (INR)" k="am" fields={fields} set={set} type="number" placeholder="Optional" />
            <Field label="Note" k="tn" fields={fields} set={set} />
          </div>
        </div>
      )
    case 'email':
      return (
        <div className="space-y-3">
          <Field label="To" k="to" fields={fields} set={set} type="email" placeholder="you@example.com" />
          <Field label="Subject" k="subject" fields={fields} set={set} />
          <Field label="Body" k="body" fields={fields} set={set} textarea />
        </div>
      )
    case 'sms':
      return (
        <div className="space-y-3">
          <Field label="Phone" k="to" fields={fields} set={set} type="tel" placeholder="+91..." />
          <Field label="Message" k="body" fields={fields} set={set} textarea />
        </div>
      )
  }
}

function Generator({ type, setType }: { type: PayloadType; setType: (t: PayloadType) => void }) {
  const [all, setAll] = useState<Record<PayloadType, Fields>>(() => structuredClone(DEFAULTS))
  const [fg, setFg] = useState('#0a0a0a')
  const [bg, setBg] = useState('#ffffff')
  const [ecc, setEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  const [logo, setLogo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiMsg, setAiMsg] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const fields = all[type]
  const set = useCallback(
    (k: string, v: string | boolean) => setAll((p) => ({ ...p, [type]: { ...p[type], [k]: v } })),
    [type],
  )

  const encoded = useMemo(() => encode(type, fields), [type, fields])
  const empty = encoded.trim() === '' || encoded === 'https://'

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas) return
    if (empty) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    setBusy(true)
    setErr('')
    ;(async () => {
      try {
        const { toCanvas } = await import('qrcode')
        if (cancelled) return
        await toCanvas(canvas, encoded, {
          errorCorrectionLevel: ecc,
          margin: 2,
          width: 512,
          color: { dark: fg, light: bg },
        })
        if (cancelled) return
        if (logo) drawLogo(canvas, logo)
      } catch (e) {
        if (!cancelled) setErr(e instanceof Error ? e.message : 'Render failed')
      } finally {
        if (!cancelled) setBusy(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [encoded, empty, fg, bg, ecc, logo])

  const onLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const r = new FileReader()
    r.onload = () => setLogo(String(r.result))
    r.readAsDataURL(file)
  }

  const download = async (fmt: 'png' | 'svg') => {
    if (empty) return
    if (fmt === 'png') {
      canvasRef.current?.toBlob((b) => b && downloadBlob(b, 'oriz-qr.png'), 'image/png')
    } else {
      const { toString } = await import('qrcode')
      const svg = await toString(encoded, {
        type: 'svg',
        errorCorrectionLevel: ecc,
        margin: 2,
        color: { dark: fg, light: bg },
      })
      downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'oriz-qr.svg')
    }
  }

  const runAi = async () => {
    if (!aiPrompt.trim()) return
    setAiBusy(true)
    setAiMsg('Thinking...')
    try {
      const { createAiClient } = await import('@chirag127/oz-ai')
      const ai = createAiClient()
      const reply = await ai.chat({
        messages: [
          { role: 'system', content: AI_SYSTEM },
          { role: 'user', content: aiPrompt },
        ],
      }).text
      const intent = parseAiIntent(reply)
      setType(intent.type)
      setAll((p) => ({ ...p, [intent.type]: { ...DEFAULTS[intent.type], ...intent.fields } }))
      setAiMsg(`Filled ${intent.type} fields`)
    } catch {
      setAiMsg('AI unavailable — fill the fields manually.')
    } finally {
      setAiBusy(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="space-y-5">
        <div className="rounded-lg border bg-muted/40 p-3.5">
          <label htmlFor="ai" className="block text-sm font-medium">
            Describe it with AI (optional)
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="ai"
              className={`${inputCls} min-w-0 flex-1`}
              value={aiPrompt}
              placeholder='e.g. "wifi for guests, password hunter2"'
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runAi()}
            />
            <button
              type="button"
              className={`${btnPrimaryCls} shrink-0`}
              onClick={runAi}
              disabled={aiBusy || !aiPrompt.trim()}
            >
              {aiBusy ? 'Working...' : 'Auto-fill'}
            </button>
          </div>
          {aiMsg && (
            <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
              {aiMsg}
            </p>
          )}
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-muted-foreground">QR content type</p>
          <div
            className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted p-1"
            role="tablist"
            aria-label="QR type"
          >
            {PAYLOAD_TYPES.map((t) => {
              const selected = type === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setType(t.id)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    selected
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>

        <TypeForm type={type} fields={fields} set={set} />

        <fieldset className="space-y-3 rounded-lg border p-4">
          <legend className="px-1 text-sm font-medium text-muted-foreground">Style &amp; robustness</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium">
              <span>Ink color</span>
              <input
                type="color"
                value={fg}
                onChange={(e) => setFg(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-md border bg-background p-1"
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              <span>Paper color</span>
              <input
                type="color"
                value={bg}
                onChange={(e) => setBg(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-md border bg-background p-1"
              />
            </label>
            <div className="space-y-1.5">
              <label htmlFor="ecc" className={labelCls}>
                Robustness
              </label>
              <select
                id="ecc"
                className={inputCls}
                value={ecc}
                onChange={(e) => setEcc(e.target.value as 'L' | 'M' | 'Q' | 'H')}
              >
                <option value="L">Low (7%)</option>
                <option value="M">Medium (15%)</option>
                <option value="Q">High (25%)</option>
                <option value="H">Max (30%, logo-safe)</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <label className={`${btnOutlineCls} cursor-pointer`}>
              {logo ? 'Change logo' : 'Add center logo'}
              <input type="file" accept="image/*" onChange={onLogo} hidden />
            </label>
            {logo && (
              <button type="button" className={btnOutlineCls} onClick={() => setLogo(null)}>
                Remove logo
              </button>
            )}
            {logo && <span className="text-xs text-muted-foreground">Use Max robustness so it scans cleanly.</span>}
          </div>
        </fieldset>
      </div>

      <div className="space-y-4 rounded-xl border bg-muted/30 p-4 lg:sticky lg:top-6">
        <div className="relative grid aspect-square place-items-center overflow-hidden rounded-lg border bg-background p-3">
          {empty ? (
            <p className="px-4 text-center text-sm text-muted-foreground">
              Fill a field on the left to generate your QR code.
            </p>
          ) : (
            <canvas
              ref={canvasRef}
              width={512}
              height={512}
              className="qr-canvas h-full w-full object-contain"
              aria-label="Generated QR code"
            />
          )}
          {busy && (
            <span className="absolute right-2 bottom-2 rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
              Rendering...
            </span>
          )}
        </div>

        {err && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {err}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={btnPrimaryCls} onClick={() => download('png')} disabled={empty}>
            Download PNG
          </button>
          <button type="button" className={btnOutlineCls} onClick={() => download('svg')} disabled={empty}>
            Download SVG
          </button>
        </div>

        {!empty && (
          <details className="rounded-lg border bg-background p-3 text-sm">
            <summary className="cursor-pointer font-medium text-muted-foreground">Encoded payload</summary>
            <pre className="mt-2 whitespace-pre-wrap break-all rounded-md bg-muted p-2.5 text-xs">{encoded}</pre>
          </details>
        )}
      </div>
    </div>
  )
}

/** Punch a white square + center the logo image onto the QR canvas. */
function drawLogo(canvas: HTMLCanvasElement, dataUrl: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const img = new Image()
  img.onload = () => {
    const size = canvas.width * 0.22
    const x = (canvas.width - size) / 2
    const y = (canvas.height - size) / 2
    const pad = size * 0.12
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x - pad, y - pad, size + pad * 2, size + pad * 2)
    ctx.drawImage(img, x, y, size, size)
  }
  img.src = dataUrl
}

function Scanner() {
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState('')
  const [scanning, setScanning] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)

  const stop = useCallback(() => {
    setScanning(false)
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => stop, [stop])

  const startCamera = async () => {
    setErr('')
    setResult('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      await video.play()
      setScanning(true)
      const jsQR = (await import('jsqr')).default
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const tick = () => {
        if (!streamRef.current || !ctx || video.readyState !== video.HAVE_ENOUGH_DATA) {
          rafRef.current = requestAnimationFrame(tick)
          return
        }
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(data.data, data.width, data.height, { inversionAttempts: 'attemptBoth' })
        if (code?.data) {
          setResult(code.data)
          stop()
          return
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Camera access denied')
      stop()
    }
  }

  const decodeFile = async (file: File) => {
    setErr('')
    setResult('')
    try {
      const url = URL.createObjectURL(file)
      const img = new Image()
      await new Promise<void>((res, rej) => {
        img.onload = () => res()
        img.onerror = () => rej(new Error('Invalid image file'))
        img.src = url
      })
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('Canvas unavailable')
      ctx.drawImage(img, 0, 0)
      URL.revokeObjectURL(url)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const jsQR = (await import('jsqr')).default
      const code = jsQR(data.data, data.width, data.height, { inversionAttempts: 'attemptBoth' })
      if (code?.data) setResult(code.data)
      else setErr('No QR code found in image')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Decode failed')
    }
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) decodeFile(file)
  }

  const copyResult = async () => {
    if (!result) return
    await navigator.clipboard?.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const isUrl = /^(https?|upi|mailto|sms|tel|smsto|wifi):/i.test(result)

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Point your camera at a QR code, or drop and pick an image. Decoding runs entirely on your device.
        </p>
        <div className="flex flex-wrap gap-2">
          {scanning ? (
            <button type="button" className={btnOutlineCls} onClick={stop}>
              Stop camera
            </button>
          ) : (
            <button type="button" className={btnPrimaryCls} onClick={startCamera}>
              Scan with camera
            </button>
          )}
          <label className={`${btnOutlineCls} cursor-pointer`}>
            Decode image
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => e.target.files?.[0] && decodeFile(e.target.files[0])}
            />
          </label>
        </div>
        <div
          className="rounded-lg border-2 border-dashed bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          Drop a QR code image here to decode locally
        </div>
        {err && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {err}
          </p>
        )}
      </div>

      <div className="space-y-4 rounded-xl border bg-muted/30 p-4">
        <div className="relative grid aspect-square place-items-center overflow-hidden rounded-lg border bg-background p-4">
          <video ref={videoRef} className="h-full w-full object-cover" playsInline muted hidden={!scanning} />
          {!scanning && !result && (
            <p className="text-center text-sm text-muted-foreground">Decoded QR result appears here.</p>
          )}
          {!scanning && result && (
            <div className="w-full overflow-auto rounded-md bg-muted p-3">
              <p className="mono break-all text-sm">{result}</p>
            </div>
          )}
        </div>
        {result && (
          <div className="flex flex-wrap gap-2">
            {isUrl && (
              <a className={btnPrimaryCls} href={result} target="_blank" rel="noopener noreferrer">
                Open link
              </a>
            )}
            <button type="button" className={btnOutlineCls} onClick={copyResult}>
              {copied ? 'Copied' : 'Copy result'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function Studio() {
  const [mode, setMode] = useState<'generate' | 'scan'>('generate')
  const [type, setType] = useState<PayloadType>('url')

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, '')
      if (hash === 'scan') {
        setMode('scan')
      } else if (hash.startsWith('type-')) {
        const next = hash.slice(5)
        if (VALID_TYPES.has(next)) {
          setMode('generate')
          setType(next as PayloadType)
        }
      }
    }
    applyHash()
    window.addEventListener('hashchange', applyHash)

    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-qr-select-type],[data-qr-select-mode]')
      if (!target) return
      const nextType = target.dataset.qrSelectType
      const nextMode = target.dataset.qrSelectMode
      if (nextType && VALID_TYPES.has(nextType)) {
        e.preventDefault()
        setMode('generate')
        setType(nextType as PayloadType)
        window.history.replaceState(null, '', `#type-${nextType}`)
        document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })
      } else if (nextMode === 'scan') {
        e.preventDefault()
        setMode('scan')
        window.history.replaceState(null, '', '#scan')
        document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })
      }
    }
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('hashchange', applyHash)
      document.removeEventListener('click', onClick)
    }
  }, [])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="inline-flex gap-1 rounded-lg border bg-muted p-1" role="tablist" aria-label="Mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'generate'}
            onClick={() => setMode('generate')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              mode === 'generate'
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Generate
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'scan'}
            onClick={() => setMode('scan')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              mode === 'scan'
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Scan
          </button>
        </div>
        <p className="text-sm text-muted-foreground">
          {mode === 'generate' ? 'Live preview updates as you type.' : 'Camera or image decoding, 100% local.'}
        </p>
      </div>
      {mode === 'generate' ? <Generator type={type} setType={setType} /> : <Scanner />}
    </div>
  )
}
