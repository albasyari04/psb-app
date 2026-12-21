'use client'
// components/siswa/RegistrationMascot.tsx
// Peta 3D perjalanan pendaftaran (Three.js). Dependensi: npm i three && npm i -D @types/three

import { useEffect, useRef, useState } from 'react'
import type * as TT from 'three'

type ThreeNS = typeof import('three')

// ══════════════════════════════════════════════════════════════════════════════
//  Tipe & teks
// ══════════════════════════════════════════════════════════════════════════════
type MascotForm = {
  nama_lengkap?: string
  nik?: string
  nisn?: string
  tempat_lahir?: string
  tanggal_lahir?: string
  jenis_kelamin?: string
  asal_sekolah?: string
  npsn?: string
  alamat?: string
  alamat_kota?: string
  alamat_kecamatan?: string
  alamat_rt_rw?: string
  no_hp?: string
  nama_ayah?: string
  nama_ibu?: string
  pekerjaan_ayah?: string
  pekerjaan_ibu?: string
  no_hp_ortu?: string
}

type ViewMode = 'auto' | 'top' | 'side'

type Props = {
  step: number
  success?: boolean
  loading?: boolean
  isDark?: boolean
  isEn?: boolean
  /** Isi form saat ini (untuk reaksi interaktif) */
  form?: MascotForm
  /** Nama field yang terakhir diubah */
  lastField?: string | null
  /** Bertambah setiap ada ketikan/perubahan (memicu pose menulis) */
  typeTick?: number
  /** Sudut kamera awal: 'auto' (default) | 'top' (atas) | 'side' (samping) */
  defaultView?: ViewMode
}

const LOC_LABEL: Record<number, { id: string; en: string }> = {
  1: { id: 'Pos Kartu', en: 'ID Post' },
  2: { id: 'Sekolah', en: 'School' },
  3: { id: 'Rumah', en: 'Home' },
  4: { id: 'Rumah Ortu', en: 'Parents' },
  5: { id: 'Kantor', en: 'Office' },
}

type Msg = { title: { id: string; en: string }; text: { id: string; en: string } }

const MESSAGES: Record<number, Msg> = {
  1: {
    title: { id: 'Isi Data Diri', en: 'Fill in Personal Data' },
    text: {
      id: 'Tulis nama, NIK, dan NISN sesuai dokumen resmi ya.',
      en: 'Write your name, NIK and NISN exactly as in your official documents.',
    },
  },
  2: {
    title: { id: 'Asal Sekolah', en: 'Previous School' },
    text: {
      id: 'Sebutkan SMP/MTs asalmu beserta NPSN-nya.',
      en: 'Enter your previous school and its NPSN.',
    },
  },
  3: {
    title: { id: 'Alamat & Kontak', en: 'Address & Contact' },
    text: {
      id: 'Pastikan alamat dan nomor HP/WA bisa dihubungi.',
      en: 'Make sure your address and phone/WA number are reachable.',
    },
  },
  4: {
    title: { id: 'Data Orang Tua', en: 'Parent Data' },
    text: {
      id: 'Isi data ayah, ibu, dan nomor HP orang tua.',
      en: "Fill in your father's and mother's data and their phone number.",
    },
  },
  5: {
    title: { id: 'Periksa Kembali', en: 'Review Everything' },
    text: {
      id: 'Cek semua data, lalu kirim pendaftaranmu.',
      en: 'Check all your data, then submit your registration.',
    },
  },
}

// Teks saat karakter sedang berjalan menuju lokasi langkah tujuan
const WALK_MESSAGES: Record<number, Msg> = {
  1: {
    title: { id: 'Kembali ke Pos Data Diri', en: 'Back to the ID Post' },
    text: { id: 'Berjalan kembali ke pos pendaftaran...', en: 'Walking back to the registration post...' },
  },
  2: {
    title: { id: 'Menuju Sekolah', en: 'Heading to School' },
    text: { id: 'Berjalan menuju sekolah asalmu...', en: 'Walking to your previous school...' },
  },
  3: {
    title: { id: 'Menuju Rumah', en: 'Heading Home' },
    text: { id: 'Berjalan menuju rumahmu...', en: 'Walking to your home...' },
  },
  4: {
    title: { id: 'Menuju Rumah Orang Tua', en: 'Visiting Your Parents' },
    text: { id: 'Orang tuamu menunggu di depan rumah...', en: 'Your parents are waiting outside...' },
  },
  5: {
    title: { id: 'Menuju Kantor Pendaftaran', en: 'Heading to the Office' },
    text: { id: 'Hampir sampai di kantor pendaftaran...', en: 'Almost at the registration office...' },
  },
}

const MSG_SUCCESS: Msg = {
  title: { id: 'Alhamdulillah, Berhasil!', en: 'Success!' },
  text: {
    id: 'Pendaftaran terkirim. Mengalihkan ke halaman status...',
    en: 'Registration sent. Redirecting to the status page...',
  },
}

const MSG_LOADING: Msg = {
  title: { id: 'Mengirim Data...', en: 'Sending Data...' },
  text: { id: 'Mohon tunggu sebentar.', en: 'Please wait a moment.' },
}

// Field → langkah tempat field itu berada
const FIELD_STEP: Record<string, number> = {
  nama_lengkap: 1, nik: 1, nisn: 1, tempat_lahir: 1, tanggal_lahir: 1, jenis_kelamin: 1, agama: 1,
  asal_sekolah: 2, npsn: 2,
  alamat: 3, alamat_kota: 3, alamat_kecamatan: 3, alamat_rt_rw: 3, no_hp: 3,
  nama_ayah: 4, nama_ibu: 4, pekerjaan_ayah: 4, pekerjaan_ibu: 4, no_hp_ortu: 4,
}

const VIEW_LABEL: Record<ViewMode, { id: string; en: string }> = {
  auto: { id: 'Otomatis', en: 'Auto' },
  top: { id: 'Atas', en: 'Top' },
  side: { id: 'Samping', en: 'Side' },
}

type PoseKey = 'walk' | 'write' | 'hold' | 'point' | 'wave' | 'cheer'

// Keadaan yang dikirim React → dunia 3D
interface SceneState {
  step: number
  walkId: number
  walkDur: number
  pose: PoseKey
  success: boolean
  loading: boolean
  isDark: boolean
  isEn: boolean
  form: MascotForm
  activeField: string | null
  comp: Record<number, boolean>
}

interface World {
  setState(s: SceneState): void
  setView(v: ViewMode): void
  setRunning(r: boolean): void
  dispose(): void
}

// ══════════════════════════════════════════════════════════════════════════════
//  Geometri dunia (satuan ≈ meter, jalan membentang pada sumbu X)
// ══════════════════════════════════════════════════════════════════════════════
const STEP_DIST = 22        // jarak antar lokasi di sepanjang jalan
const Z_BUILD = -12         // posisi z (pusat) bangunan
const Z_WALK = -4.9         // lajur jalan kaki karakter (trotoar belakang)
const SIDEWALK_H = 0.18
const stepX = (i: number) => (i - 1) * STEP_DIST
// titik berhenti karakter (kantor pendaftaran: berdiri di depan pintu, bukan menutupi papan)
const stopX = (i: number) => stepX(i) + (i === 5 ? 3.4 : 0)

const FONT = (px: number, wt: number | string = 700) =>
  `${wt} ${px}px "Plus Jakarta Sans", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif`

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const wrapMod = (v: number, m: number) => ((v % m) + m) % m

// Pantai & laut (dipakai terrain, shader air, dermaga, bungalow)
const SHORE_Z = -30      // z garis pantai rata-rata
const WATER_Y = -0.32    // tinggi permukaan laut

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const tr = (s: string | undefined, n: number) => {
  const v = (s ?? '').trim()
  return v.length > n ? `${v.slice(0, n - 1)}…` : v
}
const has = (...v: (string | undefined)[]) => v.every(x => !!(x && x.trim()))

// ══════════════════════════════════════════════════════════════════════════════
//  Canvas 2D → tekstur (tanah, aspal, papan, label)
// ══════════════════════════════════════════════════════════════════════════════
function mkCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d') as CanvasRenderingContext2D
  return { c, g }
}

function canvasTex(T: ThreeNS, c: HTMLCanvasElement, repeat?: [number, number]) {
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) {
    t.wrapS = T.RepeatWrapping
    t.wrapT = T.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  return t
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2)
  g.beginPath()
  g.moveTo(x + rad, y)
  g.arcTo(x + w, y, x + w, y + h, rad)
  g.arcTo(x + w, y + h, x, y + h, rad)
  g.arcTo(x, y + h, x, y, rad)
  g.arcTo(x, y, x + w, y, rad)
  g.closePath()
}

function fitText(g: CanvasRenderingContext2D, text: string, maxW: number) {
  if (g.measureText(text).width <= maxW) return text
  let s = text
  while (s.length > 1 && g.measureText(`${s}…`).width > maxW) s = s.slice(0, -1)
  return `${s}…`
}


function texRoad(T: ThreeNS, rand: () => number) {
  const W = 1024
  const H = 410
  const { c, g } = mkCanvas(W, H)
  g.fillStyle = '#4a4e56'
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 7000; i++) {
    const l = rand()
    g.fillStyle = l < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.10)'
    g.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1 + rand() * 2)
  }
  // bekas ban
  g.fillStyle = 'rgba(0,0,0,.07)'
  ;[H * 0.2, H * 0.31, H * 0.69, H * 0.8].forEach(y => g.fillRect(0, y - 9, W, 18))
  // marka tepi (menerus) + marka tengah (putus-putus)
  g.fillStyle = 'rgba(245,245,240,.92)'
  g.fillRect(0, 18, W, 8)
  g.fillRect(0, H - 26, W, 8)
  for (let x = 0; x < W; x += 256) g.fillRect(x + 40, H / 2 - 4, 150, 8)
  return canvasTex(T, c, [1, 1])
}

function texPave(T: ThreeNS, rand: () => number) {
  const { c, g } = mkCanvas(256, 256)
  g.fillStyle = '#d9d4c8'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(80,70,50,.10)'
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 2, 1 + rand() * 2)
  }
  g.strokeStyle = 'rgba(120,112,96,.55)'
  g.lineWidth = 3
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath()
    g.moveTo(i, 0)
    g.lineTo(i, 256)
    g.moveTo(0, i)
    g.lineTo(256, i)
    g.stroke()
  }
  return canvasTex(T, c, [1, 1])
}


function texGlow(T: ThreeNS) {
  const { c, g } = mkCanvas(128, 128)
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.25, 'rgba(255,255,255,.55)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  return canvasTex(T, c)
}

function texHeart(T: ThreeNS) {
  const { c, g } = mkCanvas(96, 96)
  g.fillStyle = '#ef4444'
  g.beginPath()
  g.moveTo(48, 84)
  g.bezierCurveTo(6, 54, 10, 14, 34, 14)
  g.bezierCurveTo(42, 14, 48, 20, 48, 28)
  g.bezierCurveTo(48, 20, 54, 14, 62, 14)
  g.bezierCurveTo(86, 14, 90, 54, 48, 84)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,.35)'
  g.beginPath()
  g.ellipse(32, 30, 7, 10, -0.6, 0, Math.PI * 2)
  g.fill()
  return canvasTex(T, c)
}


// ── Panel teks yang bisa digambar ulang (papan, kartu santri, daftar centang) ─────
interface Panel {
  canvas: HTMLCanvasElement
  g: CanvasRenderingContext2D
  tex: TT.CanvasTexture
  key: string
}

function makePanel(T: ThreeNS, w: number, h: number): Panel {
  const { c, g } = mkCanvas(w, h)
  const tex = canvasTex(T, c)
  return { canvas: c, g, tex, key: '\u0000' }
}

function redraw(p: Panel, key: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  if (p.key === key) return
  p.key = key
  draw(p.g, p.canvas.width, p.canvas.height)
  p.tex.needsUpdate = true
}

function drawSign(g: CanvasRenderingContext2D, w: number, h: number, text: string, bg: string, fg: string) {
  g.clearRect(0, 0, w, h)
  g.fillStyle = bg
  rr(g, 0, 0, w, h, h * 0.22)
  g.fill()
  g.strokeStyle = 'rgba(255,255,255,.55)'
  g.lineWidth = Math.max(3, h * 0.05)
  rr(g, h * 0.08, h * 0.08, w - h * 0.16, h * 0.84, h * 0.16)
  g.stroke()
  g.fillStyle = fg
  g.font = FONT(Math.round(h * 0.52), 800)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, w / 2, h / 2 + h * 0.03)
}

function drawIdCard(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  f: MascotForm,
  activeField: string | null,
  caret: boolean,
  isEn: boolean,
) {
  const grd = g.createLinearGradient(0, 0, 0, H)
  grd.addColorStop(0, '#ffffff')
  grd.addColorStop(1, '#e8f3ed')
  g.fillStyle = grd
  g.fillRect(0, 0, W, H)

  // header
  g.fillStyle = '#12805a'
  g.fillRect(0, 0, W, 100)
  g.fillStyle = '#f2b705'
  g.beginPath()
  g.arc(70, 50, 32, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#0f6b4a'
  g.beginPath()
  g.arc(70, 50, 24, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#f2b705'
  g.beginPath()
  g.arc(76, 50, 14, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#0f6b4a'
  g.beginPath()
  g.arc(81, 47, 13, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#ffffff'
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  g.font = FONT(46, 800)
  g.fillText(isEn ? 'STUDENT ID' : 'KARTU SANTRI', 128, 40)
  g.font = FONT(24, 600)
  g.fillStyle = 'rgba(255,255,255,.85)'
  g.fillText('Pondok Pesantren Al-Istiqomah', 128, 76)

  // foto
  const px = W - 150
  const py = 290
  g.fillStyle = '#cfe9db'
  g.beginPath()
  g.arc(px, py, 104, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#ffffff'
  g.lineWidth = 8
  g.stroke()
  g.save()
  g.beginPath()
  g.arc(px, py, 100, 0, Math.PI * 2)
  g.clip()
  g.fillStyle = '#0f6b4a'
  g.beginPath()
  g.ellipse(px, py + 112, 78, 70, 0, Math.PI, 0)
  g.fill()
  g.fillStyle = '#ebb588'
  g.beginPath()
  g.arc(px, py - 10, 42, 0, Math.PI * 2)
  g.fill()
  if (f.jenis_kelamin === 'P') {
    g.fillStyle = '#0f6b4a'
    g.beginPath()
    g.arc(px, py - 14, 52, Math.PI * 0.9, Math.PI * 2.1)
    g.fill()
    g.fillStyle = '#ebb588'
    g.beginPath()
    g.arc(px, py - 6, 33, 0, Math.PI * 2)
    g.fill()
  } else {
    g.fillStyle = '#151515'
    g.beginPath()
    g.ellipse(px, py - 44, 40, 20, 0, Math.PI, 0)
    g.fill()
    g.fillRect(px - 40, py - 46, 80, 16)
  }
  g.restore()

  // baris data
  const tgl = f.tanggal_lahir ? f.tanggal_lahir.split('-').reverse().join('/') : ''
  const ttl = `${f.tempat_lahir ?? ''}${f.tempat_lahir && tgl ? ', ' : ''}${tgl}`
  const rows: { label: string; value: string; on: boolean }[] = [
    { label: isEn ? 'Full name' : 'Nama lengkap', value: (f.nama_lengkap ?? '').trim(), on: activeField === 'nama_lengkap' },
    { label: 'NIK', value: (f.nik ?? '').trim(), on: activeField === 'nik' },
    { label: 'NISN', value: (f.nisn ?? '').trim(), on: activeField === 'nisn' },
    { label: isEn ? 'Place, date of birth' : 'Tempat, tanggal lahir', value: ttl.trim(), on: activeField === 'tempat_lahir' || activeField === 'tanggal_lahir' },
  ]
  const maxW = W - 150 * 2 - 120
  rows.forEach((r, i) => {
    const y = 128 + i * 94
    if (r.on) {
      g.fillStyle = '#d9f0e4'
      rr(g, 30, y - 16, W - 340, 84, 16)
      g.fill()
    }
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
    g.fillStyle = '#6b7f74'
    g.font = FONT(24, 600)
    g.fillText(r.label, 48, y + 14)
    g.font = FONT(40, 800)
    if (r.value) {
      g.fillStyle = '#14231c'
      const txt = fitText(g, r.value, maxW)
      g.fillText(txt, 48, y + 58)
      if (r.on && caret) {
        const tw = g.measureText(txt).width
        g.fillStyle = '#0f6b4a'
        g.fillRect(48 + tw + 6, y + 24, 5, 40)
      }
    } else {
      g.fillStyle = 'rgba(156,184,169,.7)'
      rr(g, 48, y + 36, 340, 18, 9)
      g.fill()
      if (r.on && caret) {
        g.fillStyle = '#0f6b4a'
        g.fillRect(48, y + 24, 5, 40)
      }
    }
  })

  g.fillStyle = '#12805a'
  g.fillRect(0, H - 22, W, 22)
  g.fillStyle = '#f2b705'
  g.fillRect(0, H - 22, W * 0.22, 22)
}

function drawChecklist(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  comp: Record<number, boolean>,
  success: boolean,
  isEn: boolean,
) {
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#0e8f8a'
  g.fillRect(0, 0, W, 92)
  g.fillStyle = '#ffffff'
  g.font = FONT(44, 800)
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillText(isEn ? 'REGISTRATION CHECKLIST' : 'DAFTAR PENDAFTARAN', 36, 48)
  const items: { n: number; label: string }[] = [
    { n: 1, label: isEn ? 'Personal data' : 'Data diri' },
    { n: 2, label: isEn ? 'Previous school' : 'Asal sekolah' },
    { n: 3, label: isEn ? 'Address & contact' : 'Alamat & kontak' },
    { n: 4, label: isEn ? 'Parent data' : 'Data orang tua' },
    { n: 5, label: isEn ? 'Confirmation' : 'Konfirmasi' },
  ]
  items.forEach((it, i) => {
    const ok = success || (it.n <= 4 && comp[it.n])
    const y = 126 + i * 90
    g.strokeStyle = '#0f6b4a'
    g.lineWidth = 6
    rr(g, 40, y, 54, 54, 14)
    g.stroke()
    if (ok) {
      g.fillStyle = 'rgba(22,163,106,.16)'
      rr(g, 40, y, 54, 54, 14)
      g.fill()
      g.strokeStyle = '#16a36a'
      g.lineWidth = 9
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(52, y + 28)
      g.lineTo(64, y + 41)
      g.lineTo(86, y + 14)
      g.stroke()
    }
    g.fillStyle = ok ? '#14231c' : '#8a9b92'
    g.font = FONT(42, ok ? 800 : 600)
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillText(it.label, 118, y + 30)
  })
}

// ── Gelembung ucapan (sprite) ───────────────────────────────────────────────────
interface Bubble {
  sprite: TT.Sprite
  say(text: string, now: number, dur?: number): void
  update(now: number): void
}

function makeBubble(T: ThreeNS): Bubble {
  const mat = new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, opacity: 0 })
  const sprite = new T.Sprite(mat)
  sprite.renderOrder = 30
  sprite.center.set(0.5, 0)
  sprite.visible = false
  let start = 0
  let end = 0
  let bw = 1
  let bh = 1
  return {
    sprite,
    say(text, now, dur = 3.6) {
      const probe = mkCanvas(8, 8)
      probe.g.font = FONT(34, 700)
      const lines: string[] = []
      let cur = ''
      text.split(' ').forEach(word => {
        const next = cur ? `${cur} ${word}` : word
        if (cur && probe.g.measureText(next).width > 400) {
          lines.push(cur)
          cur = word
        } else cur = next
      })
      if (cur) lines.push(cur)
      const lw = Math.max(...lines.map(l => probe.g.measureText(l).width))
      const W = Math.ceil(lw) + 56
      const LH = 44
      const BH = lines.length * LH + 26
      const TAIL = 24
      const { c, g } = mkCanvas(W, BH + TAIL + 8)
      g.fillStyle = 'rgba(0,0,0,.16)'
      rr(g, 3, 8, W - 6, BH, 26)
      g.fill()
      g.fillStyle = '#ffffff'
      g.strokeStyle = '#cfe0d6'
      g.lineWidth = 3
      rr(g, 3, 2, W - 6, BH, 26)
      g.fill()
      g.stroke()
      // ekor gelembung
      g.beginPath()
      g.moveTo(W / 2 - 15, BH)
      g.lineTo(W / 2, BH + TAIL)
      g.lineTo(W / 2 + 15, BH)
      g.closePath()
      g.fillStyle = '#ffffff'
      g.fill()
      g.beginPath()
      g.moveTo(W / 2 - 15, BH + 1)
      g.lineTo(W / 2, BH + TAIL)
      g.lineTo(W / 2 + 15, BH + 1)
      g.stroke()
      g.fillStyle = '#ffffff'
      g.fillRect(W / 2 - 13, BH - 3, 26, 6)
      g.fillStyle = '#14231c'
      g.font = FONT(34, 700)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      lines.forEach((l, i) => g.fillText(l, W / 2, 2 + 13 + LH * (i + 0.5)))
      const old = mat.map
      mat.map = canvasTex(T, c)
      mat.needsUpdate = true
      if (old) old.dispose()
      bw = c.width * 0.0105
      bh = c.height * 0.0105
      start = now
      end = now + dur
      sprite.visible = true
    },
    update(now) {
      if (!sprite.visible) return
      const left = end - now
      if (left <= 0) {
        sprite.visible = false
        return
      }
      const pop = clamp((now - start) / 0.18, 0, 1)
      const ease = 1 - Math.pow(1 - pop, 3)
      mat.opacity = Math.min(ease, clamp(left / 0.4, 0, 1))
      const k = 0.85 + 0.15 * ease
      sprite.scale.set(bw * k, bh * k, 1)
    },
  }
}

// ── Label melayang (sprite) ─────────────────────────────────────────────────────
interface Tag {
  sprite: TT.Sprite
  setText(text: string): void
}

function makeTag(T: ThreeNS, height: number): Tag {
  const mat = new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })
  const sprite = new T.Sprite(mat)
  sprite.renderOrder = 20
  sprite.visible = false
  let cur = ''
  return {
    sprite,
    setText(text: string) {
      if (text === cur) return
      cur = text
      if (!text) {
        sprite.visible = false
        return
      }
      const probe = mkCanvas(8, 8)
      probe.g.font = FONT(34, 700)
      const tw = Math.ceil(probe.g.measureText(text).width)
      const W = tw + 60
      const H = 66
      const { c, g } = mkCanvas(W, H)
      g.fillStyle = 'rgba(0,0,0,.18)'
      rr(g, 3, 6, W - 6, H - 8, 30)
      g.fill()
      g.fillStyle = '#ffffff'
      rr(g, 3, 2, W - 6, H - 8, 30)
      g.fill()
      g.strokeStyle = '#cfe0d6'
      g.lineWidth = 3
      g.stroke()
      g.fillStyle = '#14231c'
      g.font = FONT(34, 700)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(text, W / 2, H / 2 - 3)
      const old = mat.map
      mat.map = canvasTex(T, c)
      mat.needsUpdate = true
      if (old) old.dispose()
      sprite.scale.set((W / H) * height, height, 1)
      sprite.visible = true
    },
  }
}

// ══════════════════════════════════════════════════════════════════════════════
//  Karakter 3D (satu rig untuk santri, ayah, ibu)
// ══════════════════════════════════════════════════════════════════════════════
type PersonKind = 'student' | 'father' | 'mother'
type RigPose = PoseKey | 'waveB'

interface Rig {
  root: TT.Group
  /** night: 0 (siang) – 1 (malam), dipakai untuk menggelapkan karakter bergambar */
  update(dt: number, t: number, pose: RigPose, phase: number, night?: number): void
  setProps(pen: boolean, pad: boolean): void
  /** menghadap kamera (karakter bergambar) */
  face?(camera: TT.Camera): void
  /** reaksi saat karakter diketuk */
  poke?(): void
  /** kursor sedang berada di atas karakter */
  setHover?(on: boolean): void
  /** arah pandang relatif terhadap karakter, -1..1 */
  look?(x: number, y: number): void
}

/**
 * Gambar karakter (PNG transparan) di folder  public/image/ .  Gambar dipotong menjadi
 * bagian-bagian bersendi (kepala, lengan, kaki, kelopak mata) lalu digerakkan secara real-time.
 * Isi `null` untuk memakai karakter 3D bawaan (dibuat dari bentuk geometri).
 * Catatan: titik-titik sendi di bawah (NPC_JOINT) mengacu ke gambar "santri 3D.png" 736×736.
 */
const NPC_IMAGES: Record<PersonKind, string | null> = {
  student: '/image/santri 3D.png',
  father: null,
  mother: null,
}
/** tinggi karakter bergambar di dunia 3D (satuan sama dengan bangunan) */
const NPC_HEIGHT = 2.9

// Tekstur sarung kotak-kotak cokelat
function texPlaid(T: ThreeNS) {
  const { c, g } = mkCanvas(128, 128)
  g.fillStyle = '#7b4a28'
  g.fillRect(0, 0, 128, 128)
  g.fillStyle = 'rgba(40,18,6,.55)'
  for (let i = 0; i < 4; i++) {
    g.fillRect(i * 32 + 4, 0, 14, 128)
    g.fillRect(0, i * 32 + 4, 128, 14)
  }
  g.fillStyle = 'rgba(205,155,105,.2)'
  for (let i = 0; i < 4; i++) {
    g.fillRect(i * 32 + 24, 0, 3, 128)
    g.fillRect(0, i * 32 + 24, 128, 3)
  }
  return canvasTex(T, c, [1, 1])
}

// Karakter kartun 3D bergaya "Pixar": kepala besar, mata besar berkilau, telinga besar, pipi bulat.
function makeProceduralPerson(T: ThreeNS, kind: PersonKind): Rig {
  const female = kind === 'mother'
  const root = new T.Group()
  const body = new T.Group()
  root.add(body)
  root.scale.setScalar(1.03)

  // ── Material ───────────────────────────────────────────────────────────────
  const std = (color: string, o: TT.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ color, roughness: 0.85, ...o })
  const skin = std(female ? '#f2c4a2' : kind === 'father' ? '#dba67e' : '#f0b78e', {
    roughness: 0.62,
    emissive: new T.Color('#4a1c0a'),
    emissiveIntensity: 0.1,
  })
  const dark = std('#15120f', { roughness: 0.5 })
  const hairM = std('#1a130e', { roughness: 0.7 })
  const browM = std('#2a1a12', { roughness: 0.7 })
  const eyeWhite = std('#fbfaf6', { roughness: 0.25 })
  const irisM = std('#3b2417', { roughness: 0.2 })
  const earInM = std('#e79a85', { roughness: 0.8 })
  const noseM = std('#eaa07f', { roughness: 0.6 })
  const blushM = std('#f08a7e', { roughness: 0.9, transparent: true, opacity: 0.35 })
  const O = {
    student: { shirt: '#a9c994', trim: '#8fb27b', pants: '#2b3242' },
    father: { shirt: '#2f8f66', trim: '#f2b705', pants: '#2a2f3a' },
    mother: { shirt: '#d9577a', trim: '#f7d9e1', pants: '#d9577a' },
  }[kind]
  const shirtM = std(O.shirt, { side: T.DoubleSide, roughness: 0.9 })
  const pantsM = std(O.pants)
  const trimM = std(O.trim, { roughness: 0.6 })
  const shoeM = std(female ? '#2a2020' : '#1b1b1b', { roughness: 0.6 })
  const sandalM = std('#6b3f23', { roughness: 0.55 })

  const add = (
    geo: TT.BufferGeometry, m: TT.Material, x: number, y: number, z: number,
    parent: TT.Object3D, sc?: [number, number, number],
  ) => {
    const me = new T.Mesh(geo, m)
    me.position.set(x, y, z)
    if (sc) me.scale.set(sc[0], sc[1], sc[2])
    me.castShadow = true
    me.receiveShadow = true
    parent.add(me)
    return me
  }

  // ── Kaki pendek & gemuk (paha → lutut → betis → kaki) ─────────────────────────
  const mkLeg = (x: number) => {
    const hip = new T.Group()
    hip.position.set(x, 0.92, 0)
    body.add(hip)
    const knee = new T.Group()
    knee.position.y = -0.4
    hip.add(knee)
    if (!female) {
      const limb = kind === 'student' ? skin : pantsM
      add(new T.CapsuleGeometry(0.12, 0.28, 4, 12), limb, 0, -0.2, 0, hip)
      add(new T.CapsuleGeometry(0.1, 0.22, 4, 12), limb, 0, -0.2, 0, knee)
      if (kind === 'student') {
        // kaki + sandal jepit cokelat
        add(new T.SphereGeometry(0.1, 14, 10), skin, 0, -0.43, 0.05, knee, [1.05, 0.55, 1.6])
        add(new T.SphereGeometry(0.1, 14, 10), sandalM, 0, -0.5, 0.06, knee, [1.1, 0.22, 1.95])
        add(new T.TorusGeometry(0.095, 0.022, 6, 12, Math.PI), sandalM, 0, -0.45, 0.02, knee)
      } else {
        add(new T.SphereGeometry(0.115, 16, 12), shoeM, 0, -0.46, 0.08, knee, [1.05, 0.6, 1.9])
      }
    }
    return { hip, knee }
  }
  const legA = mkLeg(0.16)
  const legB = mkLeg(-0.16)
  if (female) {
    ;[0.17, -0.17].forEach(x => add(new T.SphereGeometry(0.115, 16, 12), shoeM, x, 0.06, 0.35, body, [1.05, 0.6, 1.9]))
  } else if (kind === 'father') {
    add(new T.SphereGeometry(0.3, 20, 14), pantsM, 0, 0.9, 0, body, [1.2, 0.7, 0.85])
  } else {
    // sarung kotak-kotak
    const tex = texPlaid(T)
    tex.wrapS = T.RepeatWrapping
    tex.wrapT = T.RepeatWrapping
    tex.repeat.set(5, 2.2)
    const sarungM = new T.MeshStandardMaterial({ map: tex, roughness: 0.95, side: T.DoubleSide })
    const sp = ([[0.41, 0.29], [0.42, 0.5], [0.4, 0.75], [0.35, 0.99]] as [number, number][]).map(([r, y]) => new T.Vector2(r, y))
    add(new T.LatheGeometry(sp, 40), sarungM, 0, 0, 0, body, [1.15, 1, 0.8])
  }

  // ── Badan: baju lengan pendek (gamis panjang untuk ibu) ───────────────────────
  const torso = new T.Group()
  torso.position.y = 0.88
  body.add(torso)
  const upper: [number, number][] = [
    [0.36, 0], [0.37, 0.1], [0.36, 0.3], [0.385, 0.5], [0.36, 0.62], [0.27, 0.7], [0.14, 0.745], [0.001, 0.76],
  ]
  const prof = (female
    ? ([[0.001, -0.8], [0.5, -0.8], [0.49, -0.6], [0.44, -0.35], [0.38, -0.12]] as [number, number][]).concat(upper)
    : ([[0.001, 0]] as [number, number][]).concat(upper)
  ).map(([r, y]) => new T.Vector2(r, y))
  add(new T.LatheGeometry(prof, 40), shirtM, 0, 0, 0, torso, female ? [1.1, 1, 0.85] : [1.15, 1, 0.8])
  add(new T.TorusGeometry(0.15, 0.03, 8, 24), trimM, 0, 0.74, 0, torso).rotation.x = Math.PI / 2 // kerah bulat
  if (female) {
    add(new T.TorusGeometry(0.5, 0.02, 6, 40), trimM, 0, -0.78, 0, torso, [1.1, 0.85, 1]).rotation.x = Math.PI / 2
  } else {
    // belahan leher kecil + kancing
    add(new T.CapsuleGeometry(0.012, 0.1, 3, 6), dark, 0, 0.6, 0.29, torso).rotation.x = 0.35
    add(new T.SphereGeometry(0.02, 8, 6), trimM, 0, 0.53, 0.3, torso)
  }

  // ── Lengan gemuk & tangan berjari ─────────────────────────────────────────────
  const sh = 0.5
  const mkArm = (side: 1 | -1) => {
    const pivot = new T.Group()
    pivot.position.set(side * sh, 0.6, 0)
    torso.add(pivot)
    add(new T.SphereGeometry(0.14, 14, 12), shirtM, 0, 0, 0, pivot)
    const elbow = new T.Group()
    elbow.position.y = -0.32
    pivot.add(elbow)
    const hand = new T.Group()
    hand.position.y = -0.34
    elbow.add(hand)
    if (female) {
      add(new T.CapsuleGeometry(0.12, 0.14, 4, 14), shirtM, 0, -0.17, 0, pivot)
      add(new T.SphereGeometry(0.11, 12, 10), shirtM, 0, 0, 0, elbow)
      add(new T.CapsuleGeometry(0.1, 0.14, 4, 14), shirtM, 0, -0.16, 0, elbow)
      add(new T.TorusGeometry(0.1, 0.014, 6, 16), trimM, 0, -0.3, 0, elbow).rotation.x = Math.PI / 2
    } else {
      add(new T.CapsuleGeometry(0.105, 0.2, 4, 14), skin, 0, -0.17, 0, pivot)
      add(new T.CapsuleGeometry(0.135, 0.05, 4, 14), shirtM, 0, -0.08, 0, pivot) // lengan baju pendek
      add(new T.SphereGeometry(0.105, 12, 10), skin, 0, 0, 0, elbow)
      add(new T.CapsuleGeometry(0.1, 0.14, 4, 14), skin, 0, -0.16, 0, elbow)
    }
    add(new T.SphereGeometry(0.115, 14, 12), skin, 0, -0.08, 0, hand, [1, 1.1, 0.62])
    for (let i = 0; i < 4; i++) {
      const f = add(new T.CapsuleGeometry(0.03, 0.08, 3, 8), skin, (i - 1.5) * 0.05, -0.19, 0.01, hand)
      f.rotation.set(-0.15, 0, (i - 1.5) * -0.1)
    }
    const th = add(new T.CapsuleGeometry(0.036, 0.06, 3, 8), skin, -side * 0.1, -0.1, 0.03, hand)
    th.rotation.set(-0.3, 0, side * 0.9)
    return { pivot, elbow, hand }
  }
  const A = mkArm(1)
  const B = mkArm(-1)

  // pena (tangan kanan) & papan jalan (tangan kiri)
  const pen = new T.Group()
  add(new T.CylinderGeometry(0.025, 0.025, 0.34, 8), std('#f2b705'), 0, 0, 0, pen)
  add(new T.ConeGeometry(0.025, 0.07, 8), dark, 0, -0.2, 0, pen)
  pen.position.set(0, -0.12, 0.06)
  pen.visible = false
  A.hand.add(pen)
  const pad = new T.Group()
  add(new T.BoxGeometry(0.46, 0.6, 0.04), std('#ffffff', { roughness: 0.6 }), 0, 0, 0, pad)
  add(new T.BoxGeometry(0.18, 0.08, 0.06), trimM, 0, 0.3, 0.01, pad)
  pad.position.set(0.06, -0.05, 0.28)
  pad.visible = false
  B.hand.add(pad)

  // ── Leher & kepala besar ──────────────────────────────────────────────────────
  const headPivot = new T.Group()
  headPivot.position.set(0, 0.72, 0)
  torso.add(headPivot)
  add(new T.CylinderGeometry(0.12, 0.14, 0.2, 16), skin, 0, 0.1, 0.005, headPivot)
  const head = new T.Group()
  head.position.set(0, 0.46, 0.02)
  headPivot.add(head)

  const W = 0.5
  const H = 0.43
  const D = 0.46
  // permukaan wajah (sudah memperhitungkan rahang yang menyempit) — dipakai untuk menempel fitur wajah
  const sz = (x: number, y: number) => {
    const k = y < 0 ? -y / H : 0
    const xr = W * (1 - 0.12 * Math.pow(k, 1.4))
    return D * (1 - 0.06 * k * k) * Math.sqrt(Math.max(1 - (x / xr) ** 2 - (y / H) ** 2, 0.04))
  }
  const hg = new T.SphereGeometry(1, 48, 32)
  const hp = hg.attributes.position
  for (let i = 0; i < hp.count; i++) {
    const y = hp.getY(i)
    if (y < 0) {
      const k = -y
      hp.setX(i, hp.getX(i) * (1 - 0.12 * Math.pow(k, 1.4)))
      hp.setZ(i, hp.getZ(i) * (1 - 0.06 * k * k))
    }
  }
  add(hg, skin, 0, 0, 0, head, [W, H, D])

  // bentuk datar yang "ditempel" mengikuti lengkung wajah (mulut, gigi, lidah)
  const faceShape = (shape: TT.Shape, off: number, mat: TT.Material) => {
    const g = new T.ShapeGeometry(shape, 18)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, sz(p.getX(i), p.getY(i)) + off)
    g.computeVertexNormals()
    const me = new T.Mesh(g, mat)
    me.receiveShadow = true
    head.add(me)
    return me
  }

  const eyes: TT.Group[] = []
  ;([-1, 1] as const).forEach(sd => {
    const ex = sd * 0.175
    const ey = 0.05
    const eg = new T.Group()
    eg.position.set(ex, ey, sz(ex, ey) - 0.012)
    head.add(eg)
    eyes.push(eg)
    add(new T.SphereGeometry(0.085, 16, 12), eyeWhite, 0, 0, 0, eg, [1, 1.12, 0.5])
    add(new T.SphereGeometry(0.062, 14, 10), irisM, 0, 0, 0.02, eg, [1, 1.05, 0.4])
    add(new T.SphereGeometry(0.035, 12, 8), dark, 0, 0, 0.036, eg, [1, 1, 0.4])
    const hl = new T.MeshBasicMaterial({ color: '#ffffff' })
    add(new T.SphereGeometry(0.022, 8, 6), hl, 0.02, 0.028, 0.045, eg, [1, 1, 0.4])
    add(new T.SphereGeometry(0.011, 8, 6), hl, -0.02, -0.024, 0.046, eg, [1, 1, 0.4])
    add(new T.TorusGeometry(0.088, female ? 0.012 : 0.008, 5, 16, Math.PI), dark, 0, 0.012, 0.006, eg, [1, 1.05, 1]) // kelopak atas
    // alis melengkung
    const bx = sd * 0.175
    const brow = add(new T.TorusGeometry(0.13, female ? 0.014 : kind === 'father' ? 0.026 : 0.02, 6, 16, Math.PI * 0.55), browM, bx, 0.09, sz(bx, 0.2) + 0.006, head)
    brow.rotation.set(0, sd * 0.35, Math.PI * 0.225 - sd * 0.2)
    // pipi merona
    add(new T.SphereGeometry(0.09, 10, 8), blushM, sd * 0.29, -0.11, sz(sd * 0.29, -0.11) - 0.006, head, [1.2, 0.8, 0.3])
    // telinga besar
    if (!female) {
      add(new T.SphereGeometry(0.12, 12, 10), skin, sd * W * 0.97, -0.03, -0.02, head, [0.45, 1, 0.75])
      add(new T.SphereGeometry(0.07, 10, 8), earInM, sd * (W * 0.97 + 0.025), -0.03, -0.005, head, [0.3, 0.8, 0.5])
    }
  })
  // hidung bulat kecil
  add(new T.SphereGeometry(0.06, 14, 12), noseM, 0, -0.07, sz(0, -0.07) + 0.035, head, [1, 0.95, 0.9])

  // mulut tersenyum terbuka: rongga, gigi atas, lidah
  const mouth = new T.Shape()
  mouth.moveTo(-0.15, -0.165)
  mouth.quadraticCurveTo(0, -0.2, 0.15, -0.165)
  mouth.bezierCurveTo(0.13, -0.33, -0.13, -0.33, -0.15, -0.165)
  faceShape(mouth, 0.004, std('#5a1a22', { roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
  const teeth = new T.Shape()
  teeth.moveTo(-0.125, -0.178)
  teeth.quadraticCurveTo(0, -0.21, 0.125, -0.178)
  teeth.lineTo(0.11, -0.22)
  teeth.quadraticCurveTo(0, -0.25, -0.11, -0.22)
  faceShape(teeth, 0.0055, std('#fffdf8', { roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  const tongue = new T.Shape()
  tongue.moveTo(-0.075, -0.27)
  tongue.bezierCurveTo(-0.06, -0.225, 0.06, -0.225, 0.075, -0.27)
  tongue.bezierCurveTo(0.05, -0.292, -0.05, -0.292, -0.075, -0.27)
  faceShape(tongue, 0.007, std('#e8708a', { roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))

  if (female) {
    // hijab: kerudung kepala + bingkai wajah + selendang di bahu & dada
    const hijabM = std('#f3e6c8', { roughness: 0.88 })
    add(new T.SphereGeometry(1, 36, 26), hijabM, 0, 0.03, -0.16, head, [W * 1.2, H * 1.14, D * 1.16])
    add(new T.TorusGeometry(1, 0.13, 12, 48), hijabM, 0, -0.005, 0.2, head, [0.45, 0.41, 1])
    add(new T.SphereGeometry(1, 28, 18), hijabM, 0, -0.17, 0, headPivot, [0.6, 0.2, 0.4])
    add(new T.SphereGeometry(1, 24, 16), hijabM, 0, -0.42, 0.14, headPivot, [0.38, 0.3, 0.17])
  } else {
    // rambut samping & belakang + peci hitam membulat
    add(new T.SphereGeometry(1, 28, 18, Math.PI, Math.PI, 0, Math.PI * 0.62), hairM, 0, 0.005, -0.01, head, [W * 1.03, H * 1.02, D * 1.04])
    ;([-1, 1] as const).forEach(sd => add(new T.SphereGeometry(0.1, 10, 8), hairM, sd * W * 0.92, 0.07, 0.07, head, [0.4, 1, 0.7]))
    const pp = ([[0.001, 0], [0.44, 0], [0.455, 0.03], [0.45, 0.2], [0.41, 0.32], [0.3, 0.38], [0.001, 0.4]] as [number, number][]).map(([r, y]) => new T.Vector2(r, y))
    const peci = add(new T.LatheGeometry(pp, 40), std('#141414', { roughness: 0.9, side: T.DoubleSide }), 0, 0.2, -0.02, head)
    peci.rotation.x = -0.15
    if (kind === 'father') add(new T.SphereGeometry(0.08, 12, 10), hairM, 0, -0.35, 0.23, head, [1.3, 0.8, 0.7]) // janggut kecil
  }

  // ── Animasi ──────────────────────────────────────────────────────────────────
  const cur = {
    lA: 0, lB: 0, kA: 0, kB: 0,
    aX: 0, aZ: 0.12, eA: -0.2, eAz: 0,
    bX: 0, bZ: -0.12, eB: -0.2, eBz: 0,
    lift: 0, lean: 0, headX: 0, twist: 0,
  }
  return {
    root,
    update(dt, t, pose, phase) {
      let lA = 0, lB = 0, kA = 0, kB = 0
      let aX = 0, aZ = 0.12, eA = -0.2, eAz = 0
      let bX = 0, bZ = -0.12, eB = -0.2, eBz = 0
      let lift = 0, lean = 0, headX = 0, twist = 0
      switch (pose) {
        case 'walk': {
          const s = Math.sin(phase)
          const c = Math.cos(phase)
          lA = s * 0.55
          lB = -s * 0.55
          kA = Math.max(0, -c) * 0.7
          kB = Math.max(0, c) * 0.7
          aX = -s * 0.5
          bX = s * 0.5
          eA = -0.25 - Math.max(0, s) * 0.4
          eB = -0.25 - Math.max(0, -s) * 0.4
          lift = Math.abs(c) * 0.07
          twist = s * 0.1
          break
        }
        case 'write':
          aX = -0.6 + Math.sin(t * 15) * 0.05
          eA = -1.0 + Math.sin(t * 15) * 0.08
          aZ = 0.25
          bX = -0.5
          eB = -1.1
          bZ = -0.2
          lean = 0.05
          headX = 0.25
          break
        case 'hold':
          aX = -0.1 + Math.sin(t * 1.6) * 0.03
          eA = -0.3
          aZ = 0.15
          bX = -0.45
          eB = -1.1
          bZ = -0.18
          headX = 0.04
          break
        case 'point':
          aX = -1.2 + Math.sin(t * 3) * 0.08
          eA = -0.1
          aZ = 0.35
          break
        case 'wave': // melambai dengan tangan kanan, tangan kiri bertolak pinggang
          aZ = 2.2
          eA = -0.1
          eAz = Math.sin(t * 7) * 0.45
          bZ = -0.6
          eB = 0
          eBz = 1.2
          break
        case 'waveB': // kebalikannya
          bZ = -2.2
          eB = -0.1
          eBz = -Math.sin(t * 7 + 1) * 0.45
          aZ = 0.6
          eA = 0
          eAz = -1.2
          break
        case 'cheer':
          aZ = 2.45 + Math.sin(t * 8) * 0.2
          bZ = -(2.45 + Math.sin(t * 8 + 1) * 0.2)
          eAz = Math.sin(t * 8) * 0.3
          eBz = -Math.sin(t * 8 + 1) * 0.3
          eA = -0.1
          eB = -0.1
          lift = Math.abs(Math.sin(t * 6)) * 0.45
          headX = -0.1
          break
      }
      const k = 14
      cur.lA = damp(cur.lA, lA, k, dt)
      cur.lB = damp(cur.lB, lB, k, dt)
      cur.kA = damp(cur.kA, kA, k, dt)
      cur.kB = damp(cur.kB, kB, k, dt)
      cur.aX = damp(cur.aX, aX, k, dt)
      cur.aZ = damp(cur.aZ, aZ, k, dt)
      cur.eA = damp(cur.eA, eA, k, dt)
      cur.eAz = damp(cur.eAz, eAz, k, dt)
      cur.bX = damp(cur.bX, bX, k, dt)
      cur.bZ = damp(cur.bZ, bZ, k, dt)
      cur.eB = damp(cur.eB, eB, k, dt)
      cur.eBz = damp(cur.eBz, eBz, k, dt)
      cur.lift = damp(cur.lift, lift, 18, dt)
      cur.lean = damp(cur.lean, lean, 8, dt)
      cur.headX = damp(cur.headX, headX, 8, dt)
      cur.twist = damp(cur.twist, twist, 10, dt)

      legA.hip.rotation.x = cur.lA
      legB.hip.rotation.x = cur.lB
      legA.knee.rotation.x = cur.kA
      legB.knee.rotation.x = cur.kB
      A.pivot.rotation.set(cur.aX, 0, cur.aZ)
      B.pivot.rotation.set(cur.bX, 0, cur.bZ)
      A.elbow.rotation.set(cur.eA, 0, cur.eAz)
      B.elbow.rotation.set(cur.eB, 0, cur.eBz)
      pen.rotation.x = -0.5 - (cur.aX + cur.eA)
      pad.rotation.x = 0.15 - (cur.bX + cur.eB)
      torso.rotation.y = cur.twist
      headPivot.rotation.x = cur.headX
      headPivot.rotation.y = pose === 'walk' ? 0 : Math.sin(t * 0.6) * 0.1
      headPivot.rotation.z = pose === 'walk' ? 0 : Math.sin(t * 0.8) * 0.03
      const blink = t % 3.4 < 0.13 ? 0.12 : 1
      eyes.forEach(e => e.scale.setY(blink))
      body.position.y = cur.lift + Math.sin(t * 2) * 0.01
      body.rotation.x = cur.lean
    },
    setProps(p, d) {
      pen.visible = p
      pad.visible = d
    },
  }
}



// ══════════════════════════════════════════════════════════════════════════════
//  Karakter boneka dari gambar PNG — bersendi, hidup, dan bisa diajak berinteraksi
// ══════════════════════════════════════════════════════════════════════════════
// Gambar dipotong menjadi bagian-bagian (badan, kepala, lengan, tangan, kaki, kelopak mata)
// lalu digerakkan lewat sendi. Semua koordinat mengacu ke gambar "santri 3D.png" 736 × 736.
const NPC_REF = 736
const NPC_SPR = { top: 29, bottom: 704, cx: 370 } // tepi atas/bawah karakter & sumbu tengah (kaki)
const NPC_JOINT = {
  hem: { x: 370, y: 634 }, // poros badan (napas & ayunan) — tepat di ujung bawah sarung
  neck: { x: 385, y: 314 }, // poros kepala
  shoulder: { x: 268, y: 372 }, // poros lengan yang melambai
  wrist: { x: 212, y: 336 }, // poros telapak tangan
  ankleL: { x: 330, y: 650 },
  ankleR: { x: 430, y: 648 },
}
const NPC_EYES = [
  { x: 332, y: 200, rx: 30, ry: 29 },
  { x: 434, y: 209, rx: 30, ry: 29 },
]

interface PuppetPart {
  canvas: HTMLCanvasElement
  x: number
  y: number
  w: number
  h: number
}

function makePuppetPerson(T: ThreeNS, src: string, fallback: Rig): Rig {
  const PX = NPC_HEIGHT / (NPC_SPR.bottom - NPC_SPR.top) // satuan dunia per piksel gambar
  const ORIGIN = { x: NPC_SPR.cx, y: NPC_SPR.bottom }

  const root = new T.Group()
  root.add(fallback.root) // cadangan: hanya tampil bila gambar gagal dimuat
  const puppet = new T.Group() // selalu menghadap kamera
  puppet.visible = false
  root.add(puppet)

  // bayangan lembut di tanah
  const sh = mkCanvas(128, 128)
  const grad = sh.g.createRadialGradient(64, 64, 4, 64, 64, 62)
  grad.addColorStop(0, 'rgba(0,0,0,.42)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  sh.g.fillStyle = grad
  sh.g.fillRect(0, 0, 128, 128)
  const shadowMat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(sh.c),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), shadowMat)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.025
  shadow.renderOrder = 5
  shadow.visible = false
  root.add(shadow)

  const mats: TT.MeshBasicMaterial[] = []
  const tintDay = new T.Color(1, 1, 1)
  const tintNight = new T.Color(0.5, 0.58, 0.82)

  // ── Sendi (grup) & bagian (bidang bergambar) ──
  type Pt = { x: number; y: number }
  const joint = (parent: TT.Object3D, at: Pt, parentAt: Pt) => {
    const g = new T.Group()
    g.position.set((at.x - parentAt.x) * PX, (parentAt.y - at.y) * PX, 0)
    parent.add(g)
    return g
  }
  const attach = (g: TT.Object3D, at: Pt, part: PuppetPart, z: number, order: number, geo?: TT.BufferGeometry) => {
    const tex = new T.CanvasTexture(part.canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const m = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      toneMapped: false, // warna persis seperti gambar asli
      side: T.DoubleSide,
    })
    mats.push(m)
    const mesh = new T.Mesh(geo ?? new T.PlaneGeometry(part.w * PX, part.h * PX), m)
    mesh.position.set((part.x + part.w / 2 - at.x) * PX, (at.y - (part.y + part.h / 2)) * PX, z)
    mesh.renderOrder = order
    g.add(mesh)
    return mesh
  }

  const feetL = joint(puppet, NPC_JOINT.ankleL, ORIGIN)
  const feetR = joint(puppet, NPC_JOINT.ankleR, ORIGIN)
  const sway = joint(puppet, NPC_JOINT.hem, ORIGIN)
  const head = joint(sway, NPC_JOINT.neck, NPC_JOINT.hem)
  const arm = joint(sway, NPC_JOINT.shoulder, NPC_JOINT.hem)
  const hand = joint(arm, NPC_JOINT.wrist, NPC_JOINT.shoulder)
  const lids: TT.Group[] = []
  const footL0 = feetL.position.clone()
  const footR0 = feetR.position.clone()
  const head0 = head.position.clone()

  let ready = false

  const build = (img: HTMLImageElement) => {
    const w = img.naturalWidth
    const h = img.naturalHeight
    if (!w || !h) throw new Error('empty image')
    const k = w / NPC_REF
    const full = mkCanvas(w, h)
    full.g.drawImage(img, 0, 0)
    const sd = full.g.getImageData(0, 0, w, h).data

    const skinAt = (i: number) => sd[i + 3] > 8 && sd[i] > sd[i + 1] + 14 && sd[i] > sd[i + 2] + 40
    // area kepala (termasuk telinga & leher bagian atas); tangan yang melambai berada di luarnya
    const inHead = (x: number, y: number) => x <= 540 && ((y < 322 && x >= 262) || (y < 256 && x >= 240))
    // kepala berhenti tepat di garis dagu (elips) — leher & kerah tetap menjadi bagian badan
    const headM = (x: number, y: number) => {
      if (!inHead(x, y)) return 0
      if (y < 214) return 1
      if (y < 278 && (x < 286 || x > 478)) return 1 // telinga
      const e = ((x - 388) / 124) ** 2 + ((y - 214) / 101) ** 2
      return e <= 1 ? 1 : e >= 1.07 ? 0 : (1.07 - e) / 0.07
    }
    const handM = (x: number, y: number, i: number) =>
      x >= 165 && x <= 272 && y >= 244 && y <= 342 && !inHead(x, y) && skinAt(i) ? (y <= 330 ? 1 : (342 - y) / 12) : 0
    const armM = (x: number, y: number, i: number) =>
      x >= 165 && x <= 300 && y >= 322 && y <= 420 && !inHead(x, y) && skinAt(i) ? 1 : 0
    const baseM = (x: number, y: number, i: number) => {
      if (inHead(x, y) && y < 316) return 1 - headM(x, y) // leher & kerah tetap ada di badan
      if (armM(x, y, i) > 0 || handM(x, y, i) > 0) return 0
      if (y >= 636 && x >= 240 && x <= 500) return 0 // kaki dipisah
      return 1
    }

    const cut = (x0: number, y0: number, x1: number, y1: number, m: (x: number, y: number, i: number) => number): PuppetPart => {
      const ix0 = Math.max(0, Math.floor(x0 * k))
      const iy0 = Math.max(0, Math.floor(y0 * k))
      const ix1 = Math.min(w, Math.ceil(x1 * k))
      const iy1 = Math.min(h, Math.ceil(y1 * k))
      const cw = ix1 - ix0
      const ch = iy1 - iy0
      const out = mkCanvas(cw, ch)
      const od = out.g.createImageData(cw, ch)
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const i = ((iy0 + y) * w + (ix0 + x)) * 4
          const j = (y * cw + x) * 4
          const a = m((ix0 + x) / k, (iy0 + y) / k, i)
          od.data[j] = sd[i]
          od.data[j + 1] = sd[i + 1]
          od.data[j + 2] = sd[i + 2]
          od.data[j + 3] = sd[i + 3] * a
        }
      }
      out.g.putImageData(od, 0, 0)
      return { canvas: out.c, x: ix0 / k, y: iy0 / k, w: cw / k, h: ch / k }
    }
    const avg = (x: number, y: number) => {
      let r = 0, g = 0, b = 0, n = 0
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const i = (Math.round(y * k + dy) * w + Math.round(x * k + dx)) * 4
          r += sd[i]; g += sd[i + 1]; b += sd[i + 2]; n++
        }
      }
      return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]
    }

    // urutan gambar (belakang → depan): kaki, lengan, tangan, badan, kepala, kelopak mata
    const footLPart = cut(246, 618, 374, 708, () => 1)
    const footRPart = cut(392, 618, 496, 708, () => 1)
    attach(feetL, NPC_JOINT.ankleL, footLPart, -0.04, 8)
    attach(feetR, NPC_JOINT.ankleR, footRPart, -0.04, 8)

    const armPart = cut(165, 322, 302, 422, (x, y, i) => armM(x, y, i))
    {
      // perpanjang kulit lengan sampai ke bawah lengan baju agar tidak bolong saat berputar
      const sk = avg(238, 372)
      const ctx = armPart.canvas.getContext('2d') as CanvasRenderingContext2D
      ctx.globalCompositeOperation = 'destination-over'
      ctx.fillStyle = `rgb(${sk[0]},${sk[1]},${sk[2]})`
      ctx.beginPath()
      ctx.arc((NPC_JOINT.shoulder.x - armPart.x) * k, (NPC_JOINT.shoulder.y - armPart.y) * k, 22 * k, 0, Math.PI * 2)
      ctx.fill()
    }
    attach(arm, NPC_JOINT.shoulder, armPart, -0.03, 9)
    attach(hand, NPC_JOINT.wrist, cut(165, 244, 274, 344, (x, y, i) => handM(x, y, i)), -0.025, 10)

    const basePart = cut(0, 0, NPC_REF, NPC_REF, (x, y, i) => baseM(x, y, i))
    {
      // leher berwarna rata di belakang dagu: saat kepala menoleh, yang terlihat adalah leher (bukan sisa dagu)
      const nk = avg(374, 325)
      const ctx = basePart.canvas.getContext('2d') as CanvasRenderingContext2D
      ctx.globalCompositeOperation = 'destination-over'
      ctx.fillStyle = `rgb(${nk[0]},${nk[1]},${nk[2]})`
      ctx.fillRect(342 * k, 292 * k, 70 * k, 30 * k)
    }
    attach(sway, NPC_JOINT.hem, basePart, 0, 11)

    // kepala dilengkungkan seperti kubah: saat diputar, hidung/mata bergeser lebih jauh daripada
    // telinga dan tepi topi → terlihat benar-benar menoleh, bukan sekadar bergeser
    const domeZ = (px: number, py: number) => {
      const a = (px - 388) / 135
      const b = (py - 175) / 170
      return 72 * Math.sqrt(Math.max(0, 1 - a * a - b * b))
    }
    const headPart = cut(240, 25, 541, 323, (x, y) => headM(x, y))
    const headGeo = new T.PlaneGeometry(headPart.w * PX, headPart.h * PX, 40, 40)
    const hpos = headGeo.attributes.position
    for (let i = 0; i < hpos.count; i++) {
      const px = headPart.x + headPart.w / 2 + hpos.getX(i) / PX
      const py = headPart.y + headPart.h / 2 - hpos.getY(i) / PX
      hpos.setZ(i, domeZ(px, py) * PX)
    }
    hpos.needsUpdate = true
    attach(head, NPC_JOINT.neck, headPart, 0.03, 12, headGeo)

    // kelopak mata (untuk berkedip): elips warna kulit sekitar mata
    NPC_EYES.forEach(e => {
      // warna kelopak = campuran kulit di bawah mata & di sisi hidung → senada dengan pipi (gelap di sisi luar)
      const dir = e.x < 384 ? 1 : -1
      const below = avg(e.x, e.y + e.ry + 8)
      const inner = avg(e.x + dir * (e.rx + 16), e.y)
      const outer = avg(e.x - dir * (e.rx + 8), e.y)
      const mix = (a: number[], b: number[]) => `rgb(${(a[0] + b[0]) >> 1},${(a[1] + b[1]) >> 1},${(a[2] + b[2]) >> 1})`
      const cv = mkCanvas(96, 96)
      const g = cv.g
      const gr = g.createLinearGradient(dir > 0 ? 6 : 90, 0, dir > 0 ? 90 : 6, 0)
      gr.addColorStop(0, mix(outer, below))
      gr.addColorStop(1, mix(inner, below))
      g.fillStyle = gr
      g.beginPath()
      g.ellipse(48, 48, 46, 46, 0, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = 'rgba(60,32,22,.9)'
      g.lineWidth = 5
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(16, 52)
      g.quadraticCurveTo(48, 72, 80, 52)
      g.stroke()
      const lid = joint(head, { x: e.x, y: e.y - e.ry }, NPC_JOINT.neck)
      const part: PuppetPart = { canvas: cv.c, x: e.x - e.rx, y: e.y - e.ry, w: e.rx * 2, h: e.ry * 2 }
      attach(lid, { x: e.x, y: e.y - e.ry }, part, domeZ(e.x, e.y) * PX + 0.012, 13)
      lid.scale.y = 0.001
      lids.push(lid)
    })
  }

  // ── Keadaan gerak & interaksi ──
  const st = { hop: 0, sx: 1, sy: 1, tilt: 0, nod: 0, lookX: 0, lookY: 0, wave: 0.25, fa: 0, fb: 0, flip: 1 }
  let pokeAge = 99 // detik sejak karakter diketuk
  let hovering = false
  let lookTX = 0
  let lookTY = 0
  let nextBlink = 1.2
  let blinkAge = 99
  let nextIdleWave = 5
  let idleWaveUntil = 0
  const qa = new T.Quaternion()
  const qb = new T.Quaternion()
  const eu = new T.Euler()

  const img = new Image()
  img.onload = () => {
    try {
      build(img)
    } catch {
      return // gambar tak bisa dibaca → tetap pakai karakter cadangan
    }
    ready = true
    puppet.visible = true
    fallback.root.visible = false
    const wd = (NPC_SPR.bottom - NPC_SPR.top) * 0.5 * PX
    shadow.scale.set(wd * 1.5, wd * 0.8, 1)
    shadow.visible = true
  }
  img.src = encodeURI(src)

  return {
    root,
    update(dt, t, pose, phase, night = 0) {
      if (!ready) {
        fallback.update(dt, t, pose, phase)
        return
      }
      pokeAge += dt
      const poked = pokeAge < 1.8

      // target gerak menurut pose
      let waveT = 0.25
      let hopT = 0
      let tiltT = 0
      let nodT = 0
      let fa = 0
      let fb = 0
      switch (pose) {
        case 'walk': {
          const c = Math.abs(Math.cos(phase))
          hopT = c * 0.14
          tiltT = Math.sin(phase) * 0.05
          waveT = 0.5
          fa = Math.max(0, Math.sin(phase))
          fb = Math.max(0, -Math.sin(phase))
          break
        }
        case 'write':
          nodT = 0.55 + Math.sin(t * 14) * 0.12
          tiltT = 0.03
          waveT = 0.12
          break
        case 'cheer':
          hopT = Math.abs(Math.sin(t * 6)) * 0.5
          tiltT = Math.sin(t * 8) * 0.06
          waveT = 1
          break
        case 'point':
          tiltT = -0.04
          waveT = 0.6
          break
        case 'wave':
        case 'waveB':
          waveT = 1
          hopT = Math.abs(Math.sin(t * 3.5)) * 0.04
          break
        default:
          break
      }
      if (t > nextIdleWave) {
        idleWaveUntil = t + 2
        nextIdleWave = t + 7 + Math.random() * 5
      }
      if (pose === 'hold' && t < idleWaveUntil) waveT = Math.max(waveT, 0.8)
      if (hovering) waveT = Math.max(waveT, 0.7)
      let squashT = 0
      if (poked) {
        waveT = 1
        hopT += Math.abs(Math.sin(pokeAge * 5.5)) * 0.34 * clamp(1 - pokeAge / 1.6, 0, 1)
        if (pokeAge < 1.4 && Math.abs(Math.sin(pokeAge * 5.5)) < 0.12) squashT = 1
      }
      if (pose === 'cheer' && Math.abs(Math.sin(t * 6)) < 0.12) squashT = 1

      // ── haluskan ──
      st.hop = damp(st.hop, hopT, 22, dt)
      st.tilt = damp(st.tilt, tiltT, 10, dt)
      st.nod = damp(st.nod, nodT, 9, dt)
      st.wave = damp(st.wave, waveT, 6, dt)
      st.fa = damp(st.fa, fa, 18, dt)
      st.fb = damp(st.fb, fb, 18, dt)
      st.sy = damp(st.sy, squashT ? 0.93 : 1, 24, dt)
      st.sx = damp(st.sx, squashT ? 1.05 : 1, 24, dt)
      st.lookX = damp(st.lookX, lookTX, 6, dt)
      st.lookY = damp(st.lookY, lookTY, 6, dt)

      // menghadap arah jalan: cerminkan gambar saat berjalan ke kiri
      const facing = Math.sin(root.rotation.y)
      st.flip = damp(st.flip, pose === 'walk' && facing < -0.3 ? -1 : 1, 14, dt)

      // badan: napas + ayunan
      const breath = Math.sin(t * 2.2)
      sway.scale.set(1 + breath * 0.004, 1 + breath * 0.009, 1)
      sway.rotation.z = st.tilt + Math.sin(t * 0.9) * 0.008

      // kepala: menoleh mengikuti kursor / arah jalan, melirik sendiri saat diam, mengangguk saat menulis
      const side = st.flip < 0 ? -1 : 1 // gambar dicerminkan saat berjalan ke kiri
      const idle = Math.abs(lookTX) < 0.05 && pose !== 'walk'
      const wander = idle ? Math.sin(t * 0.5) * 0.24 + Math.sin(t * 0.19 + 1) * 0.18 : 0
      const yawT = (pose === 'walk' ? 0.34 : 0) + (st.lookX * 0.6 + wander) * side
      head.rotation.y = clamp(yawT, -0.75, 0.75)
      head.rotation.x = st.nod * 0.5 - st.lookY * 0.2 + Math.sin(t * 0.7) * 0.02
      head.rotation.z = st.lookX * -0.05 * side + Math.sin(t * 1.1) * 0.012 + st.tilt * 0.5
      head.position.x = head0.x
      head.position.y = head0.y + breath * 0.006

      // lengan & telapak tangan melambai
      const a = st.wave
      arm.rotation.z = -0.1 * a + Math.sin(t * 6.2) * 0.07 * a
      hand.rotation.z = 0.04 + Math.sin(t * 9.5) * 0.5 * a

      // kaki bergantian saat berjalan
      feetL.position.set(footL0.x + st.fa * 0.05, footL0.y + st.fa * 0.16, 0)
      feetR.position.set(footR0.x - st.fb * 0.05, footR0.y + st.fb * 0.16, 0)
      feetL.rotation.z = -st.fa * 0.22
      feetR.rotation.z = st.fb * 0.22

      // berkedip
      if (t > nextBlink) {
        blinkAge = 0
        nextBlink = t + 2.4 + Math.random() * 2.6
      }
      blinkAge += dt
      const bl = blinkAge < 0.16 ? Math.sin((blinkAge / 0.16) * Math.PI) : 0
      lids.forEach(l => l.scale.set(1, Math.max(0.001, bl), 1))

      // seluruh boneka
      puppet.position.y = st.hop
      puppet.scale.set(st.flip * st.sx, st.sy, 1)

      // siang / malam
      mats.forEach(m => m.color.copy(tintDay).lerp(tintNight, night))
      const sq = 1 - st.hop * 0.35
      shadow.scale.x = (NPC_HEIGHT * 0.38 * 1.5) * sq
      shadow.scale.y = (NPC_HEIGHT * 0.38 * 0.8) * sq
      shadowMat.opacity = 1 - st.hop * 0.7
    },
    setProps(p, d) {
      fallback.setProps(p, d)
    },
    face(cam) {
      if (!ready) return
      eu.setFromQuaternion(cam.quaternion, 'YXZ')
      eu.set(eu.x * 0.75, eu.y, 0, 'YXZ') // berdiri tegak, condong sebagian ke arah kamera
      qa.setFromEuler(eu)
      root.getWorldQuaternion(qb).invert()
      puppet.quaternion.copy(qb.multiply(qa))
    },
    poke() {
      pokeAge = 0
    },
    setHover(on) {
      hovering = on
    },
    look(x, y) {
      lookTX = clamp(x, -1, 1)
      lookTY = clamp(y, -1, 1)
    },
  }
}

// Karakter dari gambar bila tersedia; jika tidak, pakai model 3D bawaan
function makePerson(T: ThreeNS, kind: PersonKind): Rig {
  const fallback = makeProceduralPerson(T, kind)
  const src = NPC_IMAGES[kind]
  if (!src || typeof document === 'undefined') return fallback
  return makePuppetPerson(T, src, fallback)
}


// ══════════════════════════════════════════════════════════════════════════════
//  Noise, tekstur prosedural, dan pembangun geometri (pohon kelapa, pepohonan, pulau, atap, perahu)
// ══════════════════════════════════════════════════════════════════════════════
function hash2(ix: number, iy: number, seed = 0) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
function hash3(ix: number, iy: number, iz: number, seed = 0) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2246822519) + Math.imul(seed, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
const fadeC = (t: number) => t * t * (3 - 2 * t)

function vnoise2(x: number, y: number, seed = 0) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const u = fadeC(x - ix)
  const v = fadeC(y - iy)
  return lerp(
    lerp(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), u),
    lerp(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), u),
    v,
  )
}

function vnoise3(x: number, y: number, z: number, seed = 0) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const u = fadeC(x - ix)
  const v = fadeC(y - iy)
  const w = fadeC(z - iz)
  const a = lerp(hash3(ix, iy, iz, seed), hash3(ix + 1, iy, iz, seed), u)
  const b = lerp(hash3(ix, iy + 1, iz, seed), hash3(ix + 1, iy + 1, iz, seed), u)
  const c = lerp(hash3(ix, iy, iz + 1, seed), hash3(ix + 1, iy, iz + 1, seed), u)
  const d = lerp(hash3(ix, iy + 1, iz + 1, seed), hash3(ix + 1, iy + 1, iz + 1, seed), u)
  return lerp(lerp(a, b, v), lerp(c, d, v), w)
}

function fbm2(x: number, y: number, seed = 0, oct = 4) {
  let a = 0
  let amp = 0.5
  let f = 1
  let norm = 0
  for (let i = 0; i < oct; i++) {
    a += amp * vnoise2(x * f, y * f, seed + i * 17)
    norm += amp
    f *= 2.03
    amp *= 0.5
  }
  return a / norm
}

function fbm3(x: number, y: number, z: number, seed = 0, oct = 3) {
  let a = 0
  let amp = 0.5
  let f = 1
  let norm = 0
  for (let i = 0; i < oct; i++) {
    a += amp * vnoise3(x * f, y * f, z * f, seed + i * 31)
    norm += amp
    f *= 2.07
    amp *= 0.5
  }
  return a / norm
}

const smooth01 = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Garis pantai bergelombang + profil kedalaman (HARUS sama dengan versi GLSL di shader air)
const shoreZ = (x: number) =>
  SHORE_Z + 2.4 * Math.sin(x * 0.045 + 1.3) + 1.2 * Math.sin(x * 0.11 + 0.4) + 0.5 * Math.sin(x * 0.29 + 2.0)
const profileH = (s: number) => {
  if (s <= -9) return 0
  if (s <= 0) return -0.3 * smooth01(-9, 0, s)
  return -0.3 - 3.6 * smooth01(0, 95, s)
}
const terrainH = (x: number, z: number) => profileH(shoreZ(x) - z)

// ── Canvas → tekstur prosedural tambahan ────────────────────────────────────────
function texDetail(T: ThreeNS, rand: () => number) {
  const { c, g } = mkCanvas(256, 256)
  g.fillStyle = '#e9e9e9'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 5200; i++) {
    const l = rand()
    g.fillStyle = l < 0.45 ? 'rgba(0,0,0,.07)' : l < 0.8 ? 'rgba(255,255,255,.35)' : 'rgba(60,60,40,.10)'
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 1.6, 1 + rand() * 4.5)
  }
  return canvasTex(T, c, [1, 1])
}

function texPlaster(T: ThreeNS, rand: () => number) {
  const { c, g } = mkCanvas(256, 256)
  g.fillStyle = '#f4f2ee'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(120,110,95,.10)' : 'rgba(255,255,255,.32)'
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, 1 + rand() * 3)
  }
  for (let i = 0; i < 16; i++) {
    const x = rand() * 256
    const grd = g.createLinearGradient(0, 0, 0, 256)
    grd.addColorStop(0, 'rgba(90,80,60,0)')
    grd.addColorStop(0.6, 'rgba(90,80,60,.07)')
    grd.addColorStop(1, 'rgba(90,80,60,0)')
    g.fillStyle = grd
    g.fillRect(x, 0, 2 + rand() * 6, 256)
  }
  return canvasTex(T, c, [1, 1])
}

function texTile(T: ThreeNS, rand: () => number) {
  const { c, g } = mkCanvas(256, 256)
  g.fillStyle = '#d8d8d8'
  g.fillRect(0, 0, 256, 256)
  const rows = 6
  const rh = 256 / rows
  const cols = 4
  const cw = 256 / cols
  for (let r = 0; r < rows; r++) {
    for (let k = -1; k <= cols; k++) {
      const x = k * cw + (r % 2 ? cw / 2 : 0)
      const v = 205 + Math.floor(rand() * 50)
      const grd = g.createLinearGradient(0, r * rh, 0, (r + 1) * rh)
      grd.addColorStop(0, `rgb(${v},${v},${v})`)
      grd.addColorStop(0.8, `rgb(${v - 22},${v - 22},${v - 22})`)
      grd.addColorStop(1, `rgb(${v - 80},${v - 80},${v - 80})`)
      g.fillStyle = grd
      g.fillRect(x + 1, r * rh, cw - 2, rh)
      g.fillStyle = 'rgba(0,0,0,.30)'
      g.fillRect(x, r * rh, 2, rh)
      g.fillStyle = 'rgba(255,255,255,.18)'
      g.fillRect(x + cw * 0.45, r * rh + 2, cw * 0.08, rh - 8)
    }
    g.fillStyle = 'rgba(0,0,0,.34)'
    g.fillRect(0, (r + 1) * rh - 4, 256, 4)
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(40,60,30,.10)' : 'rgba(255,255,255,.12)'
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 4, 1 + rand() * 3)
  }
  return canvasTex(T, c, [1, 1])
}

function texWood(T: ThreeNS, rand: () => number) {
  const { c, g } = mkCanvas(256, 256)
  const planks = 8
  const ph = 256 / planks
  for (let p = 0; p < planks; p++) {
    const v = 150 + Math.floor(rand() * 60)
    g.fillStyle = `rgb(${v + 20},${v},${v - 40})`
    g.fillRect(0, p * ph, 256, ph)
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = rand() < 0.5 ? 'rgba(70,40,15,.22)' : 'rgba(255,230,190,.16)'
      g.lineWidth = 0.6 + rand() * 1.2
      const y = p * ph + rand() * ph
      g.beginPath()
      g.moveTo(0, y)
      g.bezierCurveTo(80, y + (rand() - 0.5) * 4, 170, y + (rand() - 0.5) * 4, 256, y + (rand() - 0.5) * 3)
      g.stroke()
    }
    g.fillStyle = 'rgba(30,15,5,.55)'
    g.fillRect(0, p * ph, 256, 2)
    g.fillStyle = 'rgba(40,25,10,.6)'
    g.fillRect(rand() * 256, p * ph, 2, ph)
  }
  return canvasTex(T, c, [1, 1])
}

function texThatch(T: ThreeNS, rand: () => number) {
  const { c, g } = mkCanvas(256, 256)
  g.fillStyle = '#b8903f'
  g.fillRect(0, 0, 256, 256)
  const cols = ['#e6c878', '#d2ab55', '#9c7630', '#c79f48', '#7d5c25', '#efd68c']
  for (let i = 0; i < 1500; i++) {
    g.strokeStyle = cols[Math.floor(rand() * cols.length)]
    g.globalAlpha = 0.55
    g.lineWidth = 1 + rand() * 1.6
    const x = rand() * 256
    const y = rand() * 256
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (rand() - 0.5) * 6, y + 14 + rand() * 30)
    g.stroke()
  }
  g.globalAlpha = 1
  g.fillStyle = 'rgba(40,25,5,.35)'
  for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 3)
  return canvasTex(T, c, [1, 1])
}

function texTuft(T: ThreeNS, rand: () => number) {
  const { c, g } = mkCanvas(64, 96)
  const cols = ['#3f8f2e', '#5fb23c', '#2f7a28', '#7ac24a']
  for (let i = 0; i < 16; i++) {
    const x0 = 10 + rand() * 44
    const bend = (rand() - 0.5) * 34
    const h = 46 + rand() * 46
    g.strokeStyle = cols[Math.floor(rand() * cols.length)]
    g.lineWidth = 2 + rand() * 2.2
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x0, 96)
    g.quadraticCurveTo(x0 + bend * 0.2, 96 - h * 0.6, x0 + bend, 96 - h)
    g.stroke()
  }
  return canvasTex(T, c)
}

function texReef(T: ThreeNS) {
  const { c, g } = mkCanvas(256, 256)
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  grd.addColorStop(0, 'rgba(244,250,236,1)')
  grd.addColorStop(0.5, 'rgba(226,247,226,.96)')
  grd.addColorStop(0.62, 'rgba(120,236,222,.82)')
  grd.addColorStop(0.82, 'rgba(46,200,214,.38)')
  grd.addColorStop(1, 'rgba(30,170,210,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 256, 256)
  return canvasTex(T, c)
}

function texCloud2(T: ThreeNS, rand: () => number) {
  const W = 512
  const H = 256
  const { c, g } = mkCanvas(W, H)
  const puffs: [number, number, number][] = []
  for (let i = 0; i < 20; i++) {
    const t = i / 19
    const x = 70 + t * (W - 140)
    const bell = Math.sin(t * Math.PI)
    puffs.push([x + (rand() - 0.5) * 30, 150 - bell * 38 - rand() * 28, 34 + bell * 36 + rand() * 20])
  }
  const draw = (dy: number, col: string, a: number) => {
    puffs.forEach(([x, y, r]) => {
      const grd = g.createRadialGradient(x, y + dy, 0, x, y + dy, r)
      grd.addColorStop(0, col.replace('A', String(a)))
      grd.addColorStop(0.6, col.replace('A', String(a * 0.55)))
      grd.addColorStop(1, col.replace('A', '0'))
      g.fillStyle = grd
      g.beginPath()
      g.arc(x, y + dy, r, 0, Math.PI * 2)
      g.fill()
    })
  }
  draw(16, 'rgba(120,145,185,A)', 0.8)
  draw(0, 'rgba(255,255,255,A)', 1)
  draw(-8, 'rgba(255,252,246,A)', 0.55)
  g.globalCompositeOperation = 'destination-out'
  const mask = g.createLinearGradient(0, 160, 0, H)
  mask.addColorStop(0, 'rgba(0,0,0,0)')
  mask.addColorStop(1, 'rgba(0,0,0,1)')
  g.fillStyle = mask
  g.fillRect(0, 160, W, H - 160)
  g.globalCompositeOperation = 'source-over'
  return canvasTex(T, c)
}

function texGull(T: ThreeNS) {
  const { c, g } = mkCanvas(96, 48)
  g.strokeStyle = '#f7f7f5'
  g.lineWidth = 5
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(6, 30)
  g.quadraticCurveTo(26, 4, 48, 26)
  g.quadraticCurveTo(70, 4, 90, 30)
  g.stroke()
  g.strokeStyle = 'rgba(90,100,110,.55)'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(6, 33)
  g.quadraticCurveTo(26, 8, 48, 29)
  g.quadraticCurveTo(70, 8, 90, 33)
  g.stroke()
  return canvasTex(T, c)
}

// ── Penyusun geometri gabungan (merged) ─────────────────────────────────────────
class GeoBuf {
  pos: number[] = []
  nor: number[] = []
  col: number[] = []
  uv: number[] = []
  idx: number[] = []

  get count() {
    return this.pos.length / 3
  }

  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: readonly number[], u = 0, v = 0) {
    this.pos.push(x, y, z)
    this.nor.push(nx, ny, nz)
    this.col.push(c[0], c[1], c[2])
    this.uv.push(u, v)
    return this.pos.length / 3 - 1
  }

  quad(a: number, b: number, c: number, d: number) {
    this.idx.push(a, b, c, a, c, d)
  }

  build(T: ThreeNS, computeNormals: boolean) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    if (computeNormals) g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

const lin = (T: ThreeNS, hex: string): [number, number, number] => {
  const c = new T.Color(hex)
  return [c.r, c.g, c.b]
}
const mixC = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
]
const mulC = (a: readonly number[], k: number): [number, number, number] => [a[0] * k, a[1] * k, a[2] * k]

// Tabung bergelombang (batang) sepanjang kurva P(t) di bidang XY
function addTrunk(
  B: GeoBuf,
  P: (t: number) => [number, number, number],
  rings: number,
  radial: number,
  radius: (t: number, i: number) => number,
  color: (t: number, i: number) => readonly number[],
) {
  const start = B.count
  for (let i = 0; i <= rings; i++) {
    const t = i / rings
    const c = P(t)
    const a = P(Math.max(t - 0.01, 0))
    const b = P(Math.min(t + 0.01, 1))
    let tx = b[0] - a[0]
    let ty = b[1] - a[1]
    const tl = Math.hypot(tx, ty) || 1
    tx /= tl
    ty /= tl
    const nx = -ty
    const ny = tx
    const r = radius(t, i)
    const col = color(t, i)
    for (let k = 0; k < radial; k++) {
      const ang = (k / radial) * Math.PI * 2
      const dx = nx * Math.cos(ang)
      const dy = ny * Math.cos(ang)
      const dz = Math.sin(ang)
      B.vert(c[0] + dx * r, c[1] + dy * r, c[2] + dz * r, dx, dy, dz, col, k / radial, t)
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let k = 0; k < radial; k++) {
      const a0 = start + i * radial + k
      const a1 = start + i * radial + ((k + 1) % radial)
      B.quad(a0, a1, a1 + radial, a0 + radial)
    }
  }
}

// Bola/gumpalan dengan normal radial (dipakai kelapa & kanopi)
function addLump(
  B: GeoBuf,
  c: readonly [number, number, number],
  sc: readonly [number, number, number],
  seg: number,
  shade: (u: readonly [number, number, number], p: readonly [number, number, number]) => readonly number[],
  disp: (u: readonly [number, number, number]) => number,
) {
  const lon = seg
  const lat = Math.max(5, Math.round(seg * 0.7))
  const start = B.count
  for (let i = 0; i <= lat; i++) {
    const phi = (i / lat) * Math.PI
    for (let j = 0; j <= lon; j++) {
      const th = (j / lon) * Math.PI * 2
      const u: [number, number, number] = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)]
      const k = disp(u)
      const p: [number, number, number] = [c[0] + u[0] * sc[0] * k, c[1] + u[1] * sc[1] * k, c[2] + u[2] * sc[2] * k]
      const nl = Math.hypot(u[0], u[1] + 0.22, u[2]) || 1
      B.vert(p[0], p[1], p[2], u[0] / nl, (u[1] + 0.22) / nl, u[2] / nl, shade(u, p), j / lon, i / lat)
    }
  }
  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const a = start + i * (lon + 1) + j
      B.quad(a, a + 1, a + lon + 2, a + lon + 1)
    }
  }
}

// ── Pohon kelapa ───────────────────────────────────────────────────────────────
interface PalmOpts { h: number; lean: number; fronds: number; len: number; seed: number }

function buildPalmGeo(T: ThreeNS, o: PalmOpts) {
  const r = rng(o.seed)
  const B = new GeoBuf()
  const P = (t: number): [number, number, number] => [o.lean * Math.pow(t, 1.8), o.h * (t - 0.03 * t * t), 0]
  const cBase = lin(T, '#6f5a40')
  const cTop = lin(T, '#a69568')
  addTrunk(
    B, P, 22, 8,
    (t, i) => lerp(0.3, 0.145, t) * (1 + 0.55 * Math.pow(1 - t, 8)) * (i % 2 ? 1.07 : 1),
    (t, i) => mulC(mixC(cBase, cTop, t), i % 2 ? 0.86 : 1),
  )
  const top = P(1)
  const cMid = lin(T, '#8fc04a')
  const cEdge = lin(T, '#2d7a2c')
  const cDry = lin(T, '#9aa23c')
  const addFrond = (az: number, up: number, L: number, dry: number) => {
    const n = 14
    const W = L * 0.17
    const ca = Math.cos(az)
    const sa = Math.sin(az)
    const rows: number[][] = []
    for (let j = 0; j <= n; j++) {
      const t = j / n
      const x = L * t
      const y = L * (up * t - 1.05 * t * t)
      const w = W * Math.sin(Math.PI * Math.pow(t, 0.65)) * (j % 2 === 0 ? 1 : 0.58)
      const row: number[] = []
      ;([[-w, -w * 0.42, 0], [0, 0, 1], [w, -w * 0.42, 0]] as const).forEach(([z, dy, mid]) => {
        const lx = x
        const ly = y + dy
        const wx = top[0] + lx * ca + z * sa
        const wz = -lx * sa + z * ca
        const base = mid ? cMid : cEdge
        const col = mixC(mixC(base, cDry, clamp(dry + (t > 0.82 ? (t - 0.82) * 1.6 : 0), 0, 1)), [0.03, 0.12, 0.03], 0)
        row.push(B.vert(wx, top[1] + ly, wz, 0, 1, 0, col, t, mid ? 0.5 : z < 0 ? 0 : 1))
      })
      rows.push(row)
    }
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < 2; k++) B.quad(rows[j][k], rows[j][k + 1], rows[j + 1][k + 1], rows[j + 1][k])
    }
  }
  for (let i = 0; i < o.fronds; i++) {
    const az = (i / o.fronds) * Math.PI * 2 + (r() - 0.5) * 0.5
    const up = 0.12 + 0.85 * r()
    addFrond(az, up, o.len * (0.8 + 0.4 * r()), up < 0.3 ? 0.35 * r() : 0.05 * r())
  }
  for (let i = 0; i < 3; i++) addFrond(r() * Math.PI * 2, 1.25, o.len * 0.55, 0)
  // buah kelapa
  const cNut = lin(T, '#5d7a2c')
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + r()
    addLump(B, [top[0] + Math.cos(a) * 0.22, top[1] - 0.3 - r() * 0.1, Math.sin(a) * 0.22], [0.16, 0.18, 0.16], 7, () => cNut, () => 1)
  }
  return B.build(T, true)
}

// ── Pohon rindang (kanopi bergumpal) ─────────────────────────────────────────────
interface TreeOpts {
  trunkH: number
  crown: number
  seed: number
  dark: string
  light: string
  flower?: string
  lumps?: number
  bush?: boolean
}

function buildTreeGeo(T: ThreeNS, o: TreeOpts) {
  const r = rng(o.seed)
  const B = new GeoBuf()
  const dark = lin(T, o.dark)
  const light = lin(T, o.light)
  const flower = o.flower ? lin(T, o.flower) : null
  const bark = lin(T, '#6a4f37')
  if (!o.bush) {
    const bend = (r() - 0.5) * 0.6
    addTrunk(
      B, t => [bend * t * t, o.trunkH * t * 1.05, 0], 7, 7,
      t => lerp(0.3, 0.17, t) * (1 + 0.5 * Math.pow(1 - t, 6)),
      t => mulC(bark, 0.85 + 0.3 * t),
    )
  }
  const nL = o.lumps ?? 7
  const sd = o.seed
  for (let i = 0; i < nL; i++) {
    const a = r() * Math.PI * 2
    const rad = (o.bush ? 0.5 : 0.62) * r() * o.crown
    const c: [number, number, number] = [
      Math.cos(a) * rad,
      (o.bush ? 0 : o.trunkH) + o.crown * (o.bush ? 0.3 + r() * 0.25 : 0.3 + r() * 0.85),
      Math.sin(a) * rad,
    ]
    const rs = o.crown * (0.5 + 0.32 * r())
    const sc: [number, number, number] = [rs, rs * (o.bush ? 0.7 : 0.82), rs]
    const lumpSeed = sd * 7 + i * 13
    addLump(
      B, c, sc, 14,
      (u, p) => {
        const n = fbm3(u[0] * 2.6 + i * 3.1, u[1] * 2.6, u[2] * 2.6, lumpSeed, 3)
        const sp = vnoise3(u[0] * 19, u[1] * 19, u[2] * 19, lumpSeed + 5)
        const s = clamp(0.22 + 0.7 * smooth01(-0.5, 0.95, u[1]) + 0.5 * (n - 0.5), 0, 1)
        const ao = 0.6 + 0.4 * smooth01(0, o.crown * 1.1, p[1] - (o.bush ? 0 : o.trunkH) + o.crown * 0.1)
        if (flower && sp > 0.8 && u[1] > -0.2) return mulC(flower, 0.85 + 0.3 * n)
        return mulC(mixC(dark, light, s), ao * (0.9 + 0.2 * sp))
      },
      u => 1 + (fbm3(u[0] * 2.4 + sd, u[1] * 2.4, u[2] * 2.4, lumpSeed, 3) - 0.5) * 0.6 + (vnoise3(u[0] * 6.5, u[1] * 6.5, u[2] * 6.5, lumpSeed + 9) - 0.5) * 0.2,
    )
  }
  return B.build(T, false)
}

// ── Pulau jauh di cakrawala ──────────────────────────────────────────────────────
function buildIslandGeo(T: ThreeNS, seed: number, radius: number, height: number) {
  const geo = new T.SphereGeometry(1, 64, 30)
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 3)
  const sand = lin(T, '#ecdfb4')
  const gDark = lin(T, '#1d5e30')
  const gMid = lin(T, '#2f7f3a')
  const gLight = lin(T, '#5aa84a')
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i)
    const uy = pos.getY(i)
    const uz = pos.getZ(i)
    const ang = Math.atan2(uz, ux)
    const rr2 = radius * (0.72 + 0.55 * fbm2(Math.cos(ang) * 1.5 + seed, Math.sin(ang) * 1.5 + seed * 0.7, seed, 3))
    let x = ux * rr2
    let z = uz * rr2
    let y: number
    if (uy >= 0) {
      const dome = Math.pow(uy, 1.45)
      const bump = (fbm2(x * 0.045 + seed, z * 0.045, seed + 3, 3) - 0.5) * 0.5 + (vnoise2(x * 0.3, z * 0.3, seed) - 0.5) * 0.12
      y = height * dome * (1 + bump)
    } else {
      y = -1.2
      x *= 0.9
      z *= 0.9
    }
    pos.setXYZ(i, x, y, z)
    const hN = y / height
    const nz = vnoise2(x * 0.22, z * 0.22, seed + 9)
    let c = mixC(gMid, gLight, nz)
    c = mixC(gDark, c, 0.45 + 0.55 * smooth01(0.0, 0.5, hN) * (0.7 + 0.3 * nz))
    c = mixC(c, gDark, 0.25 * vnoise2(x * 0.8, z * 0.8, seed + 21))
    c = mixC(sand, c, smooth01(0.012, 0.06, hN))
    col[i * 3] = c[0]
    col[i * 3 + 1] = c[1]
    col[i * 3 + 2] = c[2]
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  return geo
}

// ── Atap pelana & limas (UV dalam satuan "tile") ───────────────────────────────
function buildGableRoofGeo(T: ThreeNS, len: number, depth: number, h: number, tile: number) {
  const g = new T.BufferGeometry()
  const hl = len / 2
  const hd = depth / 2
  const slope = Math.hypot(hd, h)
  const pos = [
    -hl, 0, -hd, hl, 0, -hd, hl, h, 0, -hl, h, 0, // lereng belakang
    -hl, 0, hd, hl, 0, hd, hl, h, 0, -hl, h, 0, // lereng depan
  ]
  const uvs = [0, 0, len / tile, 0, len / tile, slope / tile, 0, slope / tile, 0, 0, len / tile, 0, len / tile, slope / tile, 0, slope / tile]
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7])
  g.computeVertexNormals()
  return g
}

function buildGableEndsGeo(T: ThreeNS, len: number, depth: number, h: number, tile: number) {
  const g = new T.BufferGeometry()
  const hl = len / 2
  const hd = depth / 2
  const pos = [-hl, 0, -hd, -hl, 0, hd, -hl, h, 0, hl, 0, hd, hl, 0, -hd, hl, h, 0]
  const uvs = [0, 0, depth / tile, 0, depth / (2 * tile), h / tile, 0, 0, depth / tile, 0, depth / (2 * tile), h / tile]
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex([0, 1, 2, 3, 4, 5])
  g.computeVertexNormals()
  return g
}

function buildHipRoofGeo(T: ThreeNS, w: number, d: number, h: number, tile: number) {
  const g = new T.BufferGeometry()
  const hw = w / 2
  const hd = d / 2
  const pos: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  const face = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0)
    const mx = (x0 + x1) / 2
    const mz = (z0 + z1) / 2
    const slope = Math.hypot(Math.hypot(mx, mz), h)
    const b = pos.length / 3
    pos.push(x0, 0, z0, x1, 0, z1, 0, h, 0)
    uvs.push(0, 0, L / tile, 0, L / (2 * tile), slope / tile)
    idx.push(b, b + 1, b + 2)
  }
  face(-hw, hd, hw, hd)
  face(hw, hd, hw, -hd)
  face(hw, -hd, -hw, -hd)
  face(-hw, -hd, -hw, hd)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Kotak dengan UV dalam meter (agar tekstur tidak melar)
function boxGeoUV(T: ThreeNS, w: number, h: number, d: number, tile: number) {
  const g = new T.BoxGeometry(w, h, d)
  const uv = g.attributes.uv
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile)
    }
  }
  return g
}

// ── Perahu kayu ───────────────────────────────────────────────────────────────────
function buildBoatHullGeo(T: ThreeNS, L: number, W: number, H: number) {
  const s = new T.Shape()
  s.moveTo(-L / 2, -W * 0.4)
  s.quadraticCurveTo(-L / 2 - 0.06, 0, -L / 2, W * 0.4)
  s.bezierCurveTo(-L * 0.1, W * 0.56, L * 0.26, W * 0.5, L / 2, 0)
  s.bezierCurveTo(L * 0.26, -W * 0.5, -L * 0.1, -W * 0.56, -L / 2, -W * 0.4)
  const g = new T.ExtrudeGeometry(s, { depth: H, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 14 })
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const k = 0.5 + 0.5 * clamp((p.getY(i) + 0.05) / (H + 0.1), 0, 1)
    p.setZ(i, p.getZ(i) * k)
    p.setX(i, p.getX(i) * (0.88 + 0.12 * k))
  }
  g.computeVertexNormals()
  return g
}

function buildBoatDeckGeo(T: ThreeNS, L: number, W: number) {
  const s = new T.Shape()
  s.moveTo(-L / 2 + 0.2, -W * 0.3)
  s.bezierCurveTo(-L * 0.1, -W * 0.42, L * 0.2, -W * 0.38, L / 2 - 0.35, 0)
  s.bezierCurveTo(L * 0.2, W * 0.38, -L * 0.1, W * 0.42, -L / 2 + 0.2, W * 0.3)
  s.closePath()
  const g = new T.ShapeGeometry(s, 12)
  g.rotateX(-Math.PI / 2)
  return g
}

// ══════════════════════════════════════════════════════════════════════════════
//  DUNIA 3D  —  pulau tropis: laut turquoise, pantai pasir putih, kelapa, bungalow atap oranye
// ══════════════════════════════════════════════════════════════════════════════
const SIDE_POSE = { pos: [3.0, 5.4, 12.5], look: [0, 3.1, -8] } as const
// Sudut "aerial 3/4" ala render Blender: tinggi tapi tetap miring sehingga bangunan terlihat berdimensi
const TOP_POSE = { pos: [-9.0, 27, 13.0], look: [2.0, 0.8, -14.0] } as const

const WATER_VERT = `
  varying vec3 vWorld;
  varying float vViewDepth;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vec4 mv = viewMatrix * wp;
    vViewDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`

const WATER_FRAG = `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uBottom;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uNight;
  varying vec3 vWorld;
  varying float vViewDepth;

  float sm(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  float shoreZ(float x) { return ${SHORE_Z.toFixed(1)} + 2.4 * sin(x * 0.045 + 1.3) + 1.2 * sin(x * 0.11 + 0.4) + 0.5 * sin(x * 0.29 + 2.0); }
  float bedH(float s) {
    if (s <= -9.0) return 0.0;
    if (s <= 0.0) return -0.3 * sm(-9.0, 0.0, s);
    return -0.3 - 3.6 * sm(0.0, 95.0, s);
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float a = 0.0; float w = 0.5;
    for (int i = 0; i < 4; i++) { a += w * vnoise(p); p *= 2.03; w *= 0.5; }
    return a;
  }
  vec3 skyCol(vec3 d) {
    float h = clamp(d.y, -0.2, 1.0);
    vec3 col = mix(uBottom, uMid, sm(-0.02, 0.10, h));
    col = mix(col, uTop, sm(0.06, 0.55, h));
    float s = max(dot(d, uSunDir), 0.0);
    col += uSunCol * (pow(s, 22.0) * 0.30 + pow(s, 5.0) * 0.08);
    return col;
  }

  void main() {
    float s = shoreZ(vWorld.x) - vWorld.z;
    float depth = ${WATER_Y.toFixed(2)} - bedH(s);
    if (depth <= 0.0) discard;

    vec3 V = normalize(cameraPosition - vWorld);
    float dist = length(cameraPosition - vWorld);
    vec2 p = vWorld.xz;
    float t = uTime;

    // gelombang: jumlah beberapa sinus (gradien analitik)
    vec2 g = vec2(0.0);
    #define WAVE(dx, dy, k, a, sp) { vec2 d = vec2(dx, dy); float ph = dot(d, p) * k + t * sp; g += d * (k * a * cos(ph)); }
    WAVE(0.80, 0.60, 0.45, 0.10, 0.8)
    WAVE(-0.50, 0.85, 0.90, 0.05, 1.2)
    WAVE(0.30, -0.95, 1.70, 0.03, 1.6)
    WAVE(-0.90, -0.40, 3.10, 0.015, 2.2)
    WAVE(0.60, 0.80, 5.40, 0.008, 3.0)
    g += (vec2(vnoise(p * 1.6 + t * 0.35), vnoise(p * 1.6 - t * 0.30 + 7.0)) - 0.5) * 0.10;
    g *= 1.0 / (1.0 + dist * 0.010);
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

    // pantulan langit (Fresnel) + kilau matahari
    float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 5.0);
    vec3 R = reflect(-V, n);
    R.y = abs(R.y);
    vec3 sky = skyCol(R);
    float rs = max(dot(R, uSunDir), 0.0);
    float glit = vnoise(p * 2.4 + vec2(t * 0.9, -t * 0.7));
    float spec = pow(rs, 240.0) * 1.1 + pow(rs, 3500.0) * 6.0 * (0.35 + 1.4 * glit);

    // warna menurut kedalaman (laguna dangkal → biru tua), dimodulasi noise skala besar
    float lagoon = fbm(p * 0.035 + 3.0);
    float dv = depth + (lagoon - 0.5) * 0.9 * sm(0.1, 2.0, depth);
    vec3 cShallow = vec3(0.50, 0.90, 0.84);
    vec3 cTurq = vec3(0.04, 0.70, 0.76);
    vec3 cAzure = vec3(0.02, 0.42, 0.72);
    vec3 cDeep = vec3(0.01, 0.17, 0.46);
    vec3 col = mix(cShallow, cTurq, sm(0.0, 0.9, dv));
    col = mix(col, cAzure, sm(0.9, 2.3, dv));
    col = mix(col, cDeep, sm(2.3, 3.7, dv));
    col *= 0.84 + 0.22 * clamp(dot(n, normalize(vec3(0.35, 0.8, 0.3))), 0.0, 1.0);

    // caustic di perairan dangkal
    float c1 = sin(p.x * 1.7 + t * 1.1) + sin(p.y * 1.9 - t * 0.9) + sin((p.x + p.y) * 1.3 + t * 0.7);
    float caus = pow(clamp(c1 * 0.33 + 0.5, 0.0, 1.0), 4.0);
    col += vec3(0.07, 0.11, 0.09) * caus * (1.0 - sm(0.0, 1.6, depth));

    // buih di tepi pantai
    float foam = (1.0 - sm(0.0, 0.18, depth + 0.06 * sin(t * 1.3 + p.x * 0.2)));
    float band = sm(0.72, 1.0, sin(depth * 8.5 - t * 1.25 + p.x * 0.05)) * (1.0 - sm(0.0, 0.9, depth)) * 0.55;
    foam = clamp(foam + band * (0.6 + 0.4 * vnoise(p * 1.1)), 0.0, 1.0);

    float alpha = mix(0.34, 1.0, sm(0.0, 1.8, dv));
    alpha = clamp(alpha + F * 0.75, 0.0, 1.0);
    alpha *= sm(0.0, 0.04, depth);

    vec3 body = col * mix(1.0, 0.16, uNight);
    vec3 outc = mix(body, sky, F);
    outc += spec * uSunCol * (1.0 - uNight * 0.6);
    outc = mix(outc, vec3(0.96, 0.98, 0.97) * mix(1.0, 0.35, uNight), foam * 0.85);
    alpha = max(alpha, foam * 0.85);

    float fogF = clamp((vViewDepth - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
    outc = mix(outc, uFogColor, fogF);
    gl_FragColor = vec4(outc, alpha);
    #include <colorspace_fragment>
  }`

function createWorld(T: ThreeNS, host: HTMLElement, init: SceneState, initView: ViewMode): World {
  const rand = rng(20261219)
  const reduceMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 600
  const Q = smallScreen ? 0.55 : 1 // faktor kerapatan objek (layar kecil = lebih ringan)

  let S: SceneState = init
  let viewMode: ViewMode = initView

  // ── Renderer ────────────────────────────────────────────────────────────────
  let renderer: TT.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  } catch {
    // coba lagi tanpa antialias / preferensi GPU (beberapa perangkat menolak konfigurasi pertama)
    renderer = new T.WebGLRenderer({ antialias: false })
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;'
  host.appendChild(canvas)

  const scene = new T.Scene()
  scene.fog = new T.Fog('#cbe8f6', 70, 1150)
  const camera = new T.PerspectiveCamera(42, 4 / 3, 0.5, 3200)

  // ── Warna siang & malam ────────────────────────────────────────────────────
  const DAY = {
    top: new T.Color('#1a62c9'), mid: new T.Color('#4aa3ea'), bottom: new T.Color('#cbe8f6'),
    fog: new T.Color('#cbe8f6'), hemiS: new T.Color('#cfe6ff'), hemiG: new T.Color('#a6c47a'),
    hemiI: 0.55, sun: new T.Color('#fff0d2'), sunI: 3.6, disc: new T.Color('#fff0c0'), exposure: 1.08,
  }
  const NIGHT = {
    top: new T.Color('#050c1f'), mid: new T.Color('#10254a'), bottom: new T.Color('#223f68'),
    fog: new T.Color('#16294a'), hemiS: new T.Color('#4a6fa8'), hemiG: new T.Color('#1a2a3a'),
    hemiI: 0.34, sun: new T.Color('#9db8ff'), sunI: 1.05, disc: new T.Color('#d7e3ff'), exposure: 1.0,
  }

  // ── Langit ───────────────────────────────────────────────────────────────────
  const skyU = {
    top: { value: new T.Color() }, mid: { value: new T.Color() }, bottom: { value: new T.Color() },
    sunCol: { value: new T.Color() }, sunDir: { value: new T.Vector3(0.22, 0.15, -0.96).normalize() },
  }
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunCol; uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0);
        vec3 col = mix(bottom, mid, smoothstep(-0.02, 0.10, h));
        col = mix(col, top, smoothstep(0.06, 0.55, h));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += sunCol * (pow(s, 1400.0) * 2.4 + pow(s, 22.0) * 0.30 + pow(s, 5.0) * 0.08);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(1200, 32, 16), skyMat)
  sky.frustumCulled = false
  scene.add(sky)

  // bintang
  const starPos = new Float32Array(420 * 3)
  for (let i = 0; i < 420; i++) {
    const u = rand() * Math.PI * 2
    const v = 0.08 + rand() * 0.9
    const r = 1100
    const s = Math.sqrt(1 - v * v)
    starPos[i * 3] = Math.cos(u) * s * r
    starPos[i * 3 + 1] = v * r
    starPos[i * 3 + 2] = Math.sin(u) * s * r
  }
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3))
  const starMat = new T.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })
  const stars = new T.Points(starGeo, starMat)
  stars.frustumCulled = false
  scene.add(stars)

  // awan kumulus (sprite berlapis, bagian bawah rata & berbayang)
  const cloudTex = texCloud2(T, rand)
  const clouds: { sp: TT.Sprite; base: number; speed: number }[] = []
  const cloudMats: TT.SpriteMaterial[] = []
  for (let i = 0; i < 12; i++) {
    const m = new T.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.95 })
    cloudMats.push(m)
    const sp = new T.Sprite(m)
    const s = 110 + rand() * 120
    sp.scale.set(s * 2, s, 1)
    const base = -900 + i * 150 + rand() * 60
    const low = rand() < 0.45
    sp.position.set(base, low ? 60 + rand() * 40 : 130 + rand() * 150, -650 - rand() * 450)
    scene.add(sp)
    clouds.push({ sp, base, speed: 0.5 + rand() * 0.7 })
  }

  // ── Cahaya ───────────────────────────────────────────────────────────────────
  const hemi = new T.HemisphereLight('#cfe6ff', '#a6c47a', 1.05)
  scene.add(hemi)
  const sun = new T.DirectionalLight('#fff1d6', 3.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(smallScreen ? 2048 : 4096, smallScreen ? 2048 : 4096)
  sun.shadow.camera.left = -30
  sun.shadow.camera.right = 30
  sun.shadow.camera.top = 28
  sun.shadow.camera.bottom = -28
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 150
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.04
  sun.shadow.radius = 3
  scene.add(sun)
  scene.add(sun.target)

  // ── Bahan & helper geometri ──────────────────────────────────────────────────
  const std = (color: string | number, o: TT.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o })

  const matCache = new Map<string, TT.Material>()
  const cached = <M extends TT.Material>(key: string, make: () => M): M => {
    let m = matCache.get(key) as M | undefined
    if (!m) {
      m = make()
      matCache.set(key, m)
    }
    return m
  }
  const stdC = (color: string, o: TT.MeshStandardMaterialParameters = {}) =>
    cached(`std|${color}|${JSON.stringify(o)}`, () => std(color, o))

  // tekstur prosedural bersama
  const tPlaster = texPlaster(T, rand)
  const tTile = texTile(T, rand)
  const tWood = texWood(T, rand)
  const tThatch = texThatch(T, rand)
  const plasterM = (color: string) =>
    cached(`pl|${color}`, () => new T.MeshStandardMaterial({ color, map: tPlaster, bumpMap: tPlaster, bumpScale: 0.9, roughness: 0.93 }))
  const tileM = (color: string) =>
    cached(`tile|${color}`, () => new T.MeshStandardMaterial({ color, map: tTile, bumpMap: tTile, bumpScale: 2.4, roughness: 0.7, side: T.DoubleSide }))
  const woodM = (color = '#ffffff') =>
    cached(`wd|${color}`, () => new T.MeshStandardMaterial({ color, map: tWood, bumpMap: tWood, bumpScale: 1.2, roughness: 0.82 }))

  const mkBox = (w: number, h: number, d: number, m: TT.Material, x: number, y: number, z: number, parent?: TT.Object3D) => {
    const me = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    me.position.set(x, y, z)
    me.castShadow = true
    me.receiveShadow = true
    if (parent) parent.add(me)
    return me
  }
  // kotak dengan UV dalam meter (tekstur tidak melar)
  const mkBoxT = (w: number, h: number, d: number, m: TT.Material, x: number, y: number, z: number, parent?: TT.Object3D, tile = 3) => {
    const me = new T.Mesh(boxGeoUV(T, w, h, d, tile), m)
    me.position.set(x, y, z)
    me.castShadow = true
    me.receiveShadow = true
    if (parent) parent.add(me)
    return me
  }
  const mkCyl = (rt: number, rb: number, h: number, seg: number, m: TT.Material, x: number, y: number, z: number, parent?: TT.Object3D) => {
    const me = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m)
    me.position.set(x, y, z)
    me.castShadow = true
    me.receiveShadow = true
    if (parent) parent.add(me)
    return me
  }
  const mkSphere = (r: number, m: TT.Material, x: number, y: number, z: number, parent?: TT.Object3D, seg = 16) => {
    const me = new T.Mesh(new T.SphereGeometry(r, seg, Math.max(8, seg - 4)), m)
    me.position.set(x, y, z)
    me.castShadow = true
    me.receiveShadow = true
    if (parent) parent.add(me)
    return me
  }

  // atap pelana bergenteng (ridge sepanjang sumbu X, alas pada y lokal 0)
  const mkGable = (len: number, depth: number, h: number, roofColor: string, endM: TT.Material, x: number, y: number, z: number, parent: TT.Object3D) => {
    const grp = new T.Group()
    grp.position.set(x, y, z)
    const slopes = new T.Mesh(buildGableRoofGeo(T, len, depth, h, 1.2), tileM(roofColor))
    slopes.castShadow = true
    slopes.receiveShadow = true
    grp.add(slopes)
    const ends = new T.Mesh(buildGableEndsGeo(T, len, depth, h, 3), endM)
    ends.castShadow = true
    ends.receiveShadow = true
    grp.add(ends)
    const ridge = mkBox(len + 0.14, 0.13, 0.36, stdC(roofColor, { roughness: 0.6 }), 0, h + 0.02, 0, grp)
    ridge.castShadow = false
    parent.add(grp)
    return grp
  }
  // atap limas bergenteng
  const mkHip = (w: number, d: number, h: number, roofColor: string, x: number, y: number, z: number, parent: TT.Object3D) => {
    const me = new T.Mesh(buildHipRoofGeo(T, w, d, h, 1.2), tileM(roofColor))
    me.position.set(x, y, z)
    me.castShadow = true
    me.receiveShadow = true
    parent.add(me)
    return me
  }

  const matTrim = std('#ffffff', { roughness: 0.6 })
  const matWood = woodM('#9b6b43')
  const matStone = std('#bdb6a6', { roughness: 0.9 })
  const matGold = std('#d4a017', { metalness: 0.5, roughness: 0.4 })

  // ── Jendela yang bisa menyala ────────────────────────────────────────────────
  interface WinSlot { mat: TT.MeshStandardMaterial; lit: () => boolean; v: number }
  const winSlots: WinSlot[] = []
  const addWindow = (parent: TT.Object3D, x: number, y: number, z: number, w: number, h: number, lit: () => boolean) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    mkBox(w + 0.3, h + 0.3, 0.14, matTrim, 0, 0, 0, g)
    const glassMat = new T.MeshStandardMaterial({
      color: '#9fd0ea', roughness: 0.1, metalness: 0.25,
      emissive: new T.Color('#ffd27a'), emissiveIntensity: 0,
    })
    mkBox(w, h, 0.1, glassMat, 0, 0, 0.05, g)
    mkBox(0.07, h, 0.06, matTrim, 0, 0, 0.1, g)
    mkBox(w, 0.07, 0.06, matTrim, 0, 0, 0.1, g)
    mkBox(w + 0.55, 0.12, 0.34, matTrim, 0, -h / 2 - 0.2, 0.12, g)
    parent.add(g)
    winSlots.push({ mat: glassMat, lit, v: 0 })
  }
  const addDoor = (parent: TT.Object3D, x: number, z: number, w: number, h: number, color: string) => {
    const g = new T.Group()
    g.position.set(x, 0, z)
    mkBox(w + 0.36, h + 0.2, 0.16, matTrim, 0, (h + 0.2) / 2, 0, g)
    mkBox(w, h, 0.14, stdC(color, { roughness: 0.55 }), 0, h / 2, 0.06, g)
    ;[-1, 1].forEach(sx => mkBox(w * 0.34, h * 0.36, 0.04, stdC(color, { roughness: 0.4 }), sx * w * 0.22, h * 0.27, 0.14, g))
    mkBox(w * 0.7, h * 0.34, 0.03, stdC('#9fd0ea', { roughness: 0.1, metalness: 0.3 }), 0, h * 0.68, 0.14, g)
    mkSphere(0.07, matGold, w * 0.32, h * 0.5, 0.17, g, 8)
    parent.add(g)
  }

  // ── Panel & label ────────────────────────────────────────────────────────────
  const panelMeshes: TT.Mesh[] = []
  const mkPanelMesh = (p: Panel, w: number, h: number, x: number, y: number, z: number, parent: TT.Object3D) => {
    const me = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: p.tex, transparent: true, toneMapped: false }))
    me.position.set(x, y, z)
    parent.add(me)
    panelMeshes.push(me)
    return me
  }

  // ── Penyebaran instance ──────────────────────────────────────────────────────
  const dummy = new T.Object3D()
  const place = (
    mesh: TT.InstancedMesh, i: number, x: number, y: number, z: number,
    ry: number, sx: number, sy = sx, sz = sx, rx = 0, rz = 0,
  ) => {
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, ry, rz)
    dummy.scale.set(sx, sy, sz)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  // angin: goyangan halus pada pohon (disisipkan ke shader MeshStandardMaterial)
  const windU = { value: 0 }
  const windy = (m: TT.MeshStandardMaterial, amp: number, heightRef: number) => {
    m.onBeforeCompile = shader => {
      shader.uniforms.uWindTime = windU
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float wph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21;
          #else
            float wph = 0.0;
          #endif
          float wsw = smoothstep(${(heightRef * 0.2).toFixed(2)}, ${heightRef.toFixed(2)}, position.y);
          transformed.x += (sin(uWindTime * 1.1 + wph) * 0.10 + sin(uWindTime * 2.6 + position.x * 1.7 + position.z * 1.3 + wph) * 0.05) * wsw * ${amp.toFixed(2)};
          transformed.z += (cos(uWindTime * 0.9 + wph) * 0.07 + cos(uWindTime * 2.2 + position.y * 1.4 + wph) * 0.04) * wsw * ${amp.toFixed(2)};`,
        )
    }
    return m
  }


  // ═════════ TANAH / PANTAI (heightfield) ═════════
  const detailTex = texDetail(T, rand)
  const TX0 = -460
  const TX1 = 560
  const TZ0 = -180
  const TZ1 = 70
  {
    const segX = Math.round((TX1 - TX0) / 4)
    const segZ = Math.round((TZ1 - TZ0) / 2)
    const tg = new T.PlaneGeometry(TX1 - TX0, TZ1 - TZ0, segX, segZ)
    tg.rotateX(-Math.PI / 2)
    tg.translate((TX0 + TX1) / 2, 0, (TZ0 + TZ1) / 2)
    const pos = tg.attributes.position
    const col = new Float32Array(pos.count * 3)
    const cGrassA = lin(T, '#4f9a3a')
    const cGrassB = lin(T, '#72ba4c')
    const cGrassDry = lin(T, '#a2b85c')
    const cSand = lin(T, '#f4ead0')
    const cSandB = lin(T, '#e7d6aa')
    const cWet = lin(T, '#c9b98f')
    const cBed = lin(T, '#eadfb8')
    const cSeagrass = lin(T, '#5a8a56')
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = terrainH(x, z)
      pos.setY(i, y)
      const s = shoreZ(x) - z
      let c: readonly number[] = mixC(cGrassA, cGrassB, fbm2(x * 0.08, z * 0.08, 5, 3))
      c = mixC(c, cGrassDry, smooth01(0.6, 0.85, fbm2(x * 0.03, z * 0.03, 9, 2)) * 0.8)
      const sandC = mixC(cSand, cSandB, fbm2(x * 0.15, z * 0.15, 13, 3))
      c = mixC(c, sandC, smooth01(-15, -9.4, s))
      c = mixC(c, cWet, smooth01(-2.4, 0.6, s) * 0.85)
      if (s > 0) {
        const grass = smooth01(0.58, 0.72, fbm2(x * 0.05, z * 0.05, 31, 3)) * smooth01(6, 12, s) * (1 - smooth01(60, 95, s))
        const bed = mixC(cBed, cSeagrass, grass)
        c = mixC(c, bed, smooth01(1, 4, s))
        c = mulC(c, 1 - 0.3 * smooth01(30, 95, s))
      }
      col[i * 3] = c[0]
      col[i * 3 + 1] = c[1]
      col[i * 3 + 2] = c[2]
    }
    tg.setAttribute('color', new T.BufferAttribute(col, 3))
    tg.computeVertexNormals()
    detailTex.repeat.set((TX1 - TX0) / 2.6, (TZ1 - TZ0) / 2.6)
    const land = new T.Mesh(tg, new T.MeshStandardMaterial({ vertexColors: true, map: detailTex, roughness: 1 }))
    land.receiveShadow = true
    scene.add(land)
  }

  // ═════════ LAUT (shader: kedalaman, Fresnel, kilau, buih) ═════════
  const waterU = {
    uTime: { value: 0 },
    uSunDir: skyU.sunDir,
    uSunCol: skyU.sunCol,
    uTop: skyU.top,
    uMid: skyU.mid,
    uBottom: skyU.bottom,
    uFogColor: { value: new T.Color() },
    uFogNear: { value: 70 },
    uFogFar: { value: 1150 },
    uNight: { value: 0 },
  }
  const waterMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: waterU,
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
  })
  const sea = new T.Mesh(new T.PlaneGeometry(6400, 2800), waterMat)
  sea.rotation.x = -Math.PI / 2
  sea.position.set(44, WATER_Y, -1300)
  sea.renderOrder = 1
  sea.frustumCulled = false
  scene.add(sea)

  // ═════════ PULAU-PULAU DI CAKRAWALA ═════════
  const islandMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  const reefTex = texReef(T)
  const reefMats: TT.MeshBasicMaterial[] = []
  ;([
    [-150, -262, 46, 10, 1], [195, -300, 38, 9, 2], [470, -340, 56, 12, 3], [-430, -330, 62, 14, 4],
    [60, -470, 90, 20, 5], [-300, -560, 120, 26, 6], [330, -620, 150, 30, 7], [640, -520, 120, 24, 8],
    [-640, -700, 190, 38, 9], [-20, -820, 210, 44, 10], [820, -840, 230, 46, 11],
  ] as const).forEach(([x, z, r, h, sd]) => {
    const isl = new T.Mesh(buildIslandGeo(T, sd * 3.7, r, h), islandMat)
    isl.position.set(x, 0, z)
    scene.add(isl)
    const rm = new T.MeshBasicMaterial({ map: reefTex, transparent: true, depthWrite: false, toneMapped: false })
    reefMats.push(rm)
    const reef = new T.Mesh(new T.CircleGeometry(1, 48), rm)
    reef.rotation.x = -Math.PI / 2
    reef.scale.set(r * 2.0, r * 1.7, 1)
    reef.position.set(x, WATER_Y + 0.05, z)
    reef.renderOrder = 2
    scene.add(reef)
  })

  // ═════════ JALAN, TROTOAR, ZEBRA CROSS ═════════
  const ROAD_LEN = 760
  const roadTex = texRoad(T, rand)
  roadTex.wrapS = T.RepeatWrapping
  roadTex.wrapT = T.ClampToEdgeWrapping
  roadTex.repeat.set(ROAD_LEN / 20, 1)
  const road = new T.Mesh(new T.PlaneGeometry(ROAD_LEN, 8), new T.MeshStandardMaterial({ map: roadTex, roughness: 0.92 }))
  road.rotation.x = -Math.PI / 2
  road.position.set(44, 0.05, 0)
  road.receiveShadow = true
  scene.add(road)

  const paveTex = texPave(T, rand)
  paveTex.wrapS = T.RepeatWrapping
  paveTex.wrapT = T.RepeatWrapping
  paveTex.repeat.set(ROAD_LEN / 2, 1.3)
  const paveMat = new T.MeshStandardMaterial({ map: paveTex, roughness: 0.9 })
  scene.add(mkBox(ROAD_LEN, SIDEWALK_H, 2.4, paveMat, 44, SIDEWALK_H / 2, -5.0), mkBox(ROAD_LEN, SIDEWALK_H, 2.4, paveMat, 44, SIDEWALK_H / 2, 5.0))
  const curbMat = std('#a9a396', { roughness: 0.9 })
  scene.add(mkBox(ROAD_LEN, 0.22, 0.14, curbMat, 44, 0.11, -3.88), mkBox(ROAD_LEN, 0.22, 0.14, curbMat, 44, 0.11, 3.88))

  const zebraMat = std('#f4f4ef', { roughness: 0.8 })
  for (let k = -1; k <= 5; k++) {
    const zx = k * STEP_DIST + STEP_DIST / 2
    for (let j = 0; j < 7; j++) {
      const z = mkBox(3.6, 0.02, 0.62, zebraMat, zx, 0.07, -3.3 + j * 1.1)
      z.castShadow = false
      scene.add(z)
    }
  }

  // jalan setapak ke tiap bangunan
  const pathMat = new T.MeshStandardMaterial({ map: paveTex.clone(), roughness: 0.9 })
  if (pathMat.map) {
    pathMat.map.needsUpdate = true
    pathMat.map.repeat.set(1.2, 2)
  }
  for (let i = 1; i <= 5; i++) {
    const p = mkBox(2.4, 0.06, 6.2, pathMat, stepX(i), 0.03, Z_BUILD + 5.1)
    p.castShadow = false
    scene.add(p)
  }

  // ═════════ VEGETASI ═════════
  // pohon kelapa (4 varian geometri, di-instance)
  const palmMat = windy(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T.DoubleSide }), 1, 9)
  const palmGeos = [
    buildPalmGeo(T, { h: 9.5, lean: 1.6, fronds: 13, len: 4.3, seed: 11 }),
    buildPalmGeo(T, { h: 11.2, lean: -2.2, fronds: 14, len: 4.6, seed: 12 }),
    buildPalmGeo(T, { h: 8.4, lean: 2.9, fronds: 12, len: 4.0, seed: 13 }),
    buildPalmGeo(T, { h: 12.6, lean: 0.9, fronds: 14, len: 4.8, seed: 14 }),
  ]
  type PalmSpot = { x: number; z: number; ry: number; sc: number }
  const palmSpots: PalmSpot[][] = [[], [], [], []]
  {
    // deretan di pantai: condong ke arah laut
    const nBeach = Math.round(46 * Q)
    for (let k = 0; k < nBeach; k++) {
      const x = -130 + (k / nBeach) * 400 + (rand() - 0.5) * 6
      const z = shoreZ(x) + 5.5 + rand() * 8
      palmSpots[k % 4].push({ x, z, ry: Math.PI / 2 + (rand() - 0.5) * 0.9, sc: 0.85 + rand() * 0.45 })
    }
    // di sela-sela bangunan
    const nMid = Math.round(30 * Q)
    for (let k = 0; k < nMid; k++) {
      const x = -110 + (k / nMid) * 380 + rand() * 8
      palmSpots[(k + 1) % 4].push({ x, z: -15.5 - rand() * 5, ry: rand() * Math.PI * 2, sc: 0.8 + rand() * 0.4 })
    }
  }
  palmGeos.forEach((geo, vi) => {
    const list = palmSpots[vi]
    const im = new T.InstancedMesh(geo, palmMat, Math.max(list.length, 1))
    list.forEach((p, i) => place(im, i, p.x, terrainH(p.x, p.z), p.z, p.ry, p.sc))
    im.count = list.length
    im.instanceMatrix.needsUpdate = true
    im.frustumCulled = false
    im.castShadow = false
    scene.add(im)
  })

  // pohon rindang (kanopi bergumpal) — beberapa berbunga
  const treeMat = windy(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.55, 8)
  const treeGeos = [
    buildTreeGeo(T, { trunkH: 3.4, crown: 2.1, seed: 21, dark: '#1c5e30', light: '#58b24a' }),
    buildTreeGeo(T, { trunkH: 4.4, crown: 2.5, seed: 22, dark: '#1f6a31', light: '#6fc24e' }),
    buildTreeGeo(T, { trunkH: 3.5, crown: 2.2, seed: 23, dark: '#1f6a35', light: '#4fa646', flower: '#e8523a' }),
    buildTreeGeo(T, { trunkH: 3.0, crown: 2.0, seed: 24, dark: '#2a7040', light: '#8cc556', flower: '#fbfbf2' }),
  ]
  {
    const n = Math.round(80 * Q)
    const lists: PalmSpot[][] = [[], [], [], []]
    for (let k = 0; k < n; k++) {
      const x = -150 + (k / n) * 430 + (rand() - 0.5) * 9
      const z = -14.8 - rand() * 4.6
      lists[k % 4].push({ x, z, ry: rand() * Math.PI * 2, sc: 0.75 + rand() * 0.45 })
    }
    treeGeos.forEach((geo, vi) => {
      const list = lists[vi]
      const im = new T.InstancedMesh(geo, treeMat, Math.max(list.length, 1))
      list.forEach((p, i) => place(im, i, p.x, 0, p.z, p.ry, p.sc))
      im.count = list.length
      im.instanceMatrix.needsUpdate = true
      im.frustumCulled = false
      scene.add(im)
    })
  }

  // semak berbunga (hibiscus, bougainvillea) & pagar tanaman di depan bangunan
  const bushMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })
  const bushGeos = [
    buildTreeGeo(T, { trunkH: 0, crown: 0.85, seed: 31, dark: '#1f6a31', light: '#5cb34a', lumps: 4, bush: true }),
    buildTreeGeo(T, { trunkH: 0, crown: 0.8, seed: 32, dark: '#1f6a31', light: '#4ea845', flower: '#f06292', lumps: 4, bush: true }),
    buildTreeGeo(T, { trunkH: 0, crown: 0.8, seed: 33, dark: '#236e34', light: '#5cb34a', flower: '#e53935', lumps: 4, bush: true }),
  ]
  {
    const lists: PalmSpot[][] = [[], [], []]
    let k = 0
    // pagar di depan tiap bangunan, menyisakan celah untuk jalan setapak
    for (let i = 1; i <= 5; i++) {
      ;[-1, 1].forEach(sd => {
        for (let j = 0; j < 4; j++) {
          lists[(k++) % 3].push({ x: stepX(i) + sd * (1.5 + j * 0.95), z: Z_BUILD + 6.0 + (rand() - 0.5) * 0.3, ry: rand() * 6, sc: 0.95 + rand() * 0.3 })
        }
      })
    }
    // semak di tepi jalan (sisi kamera)
    const nB = Math.round(60 * Q)
    for (let q = 0; q < nB; q++) {
      lists[q % 3].push({ x: -60 + q * (210 / nB) + rand() * 1.5, z: 7.1 + rand() * 1.5, ry: rand() * 6, sc: 0.6 + rand() * 0.5 })
    }
    // semak di pantai
    const nS = Math.round(34 * Q)
    for (let q = 0; q < nS; q++) {
      const x = -70 + q * (260 / nS) + rand() * 4
      const z = shoreZ(x) + 9.4 + rand() * 4
      lists[(q + 1) % 3].push({ x, z, ry: rand() * 6, sc: 0.7 + rand() * 0.6 })
    }
    bushGeos.forEach((geo, vi) => {
      const list = lists[vi]
      const im = new T.InstancedMesh(geo, bushMat, Math.max(list.length, 1))
      list.forEach((p, i) => place(im, i, p.x, terrainH(p.x, p.z), p.z, p.ry, p.sc, p.sc * 0.9, p.sc))
      im.count = list.length
      im.instanceMatrix.needsUpdate = true
      im.frustumCulled = false
      scene.add(im)
    })
  }

  // rumput liar (persilangan dua bidang, alpha-test)
  {
    const tuftTex = texTuft(T, rand)
    const tg = new T.BufferGeometry()
    const w = 0.55
    const h = 0.75
    tg.setAttribute('position', new T.Float32BufferAttribute([
      -w, 0, 0, w, 0, 0, w, h, 0, -w, h, 0,
      0, 0, -w, 0, 0, w, 0, h, w, 0, h, -w,
    ], 3))
    tg.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2))
    tg.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
    tg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
    const n = Math.round(900 * Q)
    const tufts = new T.InstancedMesh(
      tg,
      windy(new T.MeshStandardMaterial({ map: tuftTex, alphaTest: 0.45, side: T.DoubleSide, roughness: 1 }), 0.9, 0.7),
      n,
    )
    const col = new T.Color()
    const tints = ['#ffffff', '#e8ffd0', '#cfe9a8', '#f3ffe0']
    for (let i = 0; i < n; i++) {
      const band = rand()
      let x = -90 + rand() * 280
      let z: number
      if (band < 0.4) z = 5.8 + rand() * 4.5 // tepi jalan depan
      else if (band < 0.65) z = -6.6 - rand() * 3.4 // antara trotoar & bangunan
      else if (band < 0.85) z = -15.5 - rand() * 4 // di belakang bangunan
      else {
        x = -70 + rand() * 260
        z = shoreZ(x) + 8.5 + rand() * 4.5 // batas rumput-pasir
      }
      place(tufts, i, x, terrainH(x, z), z, rand() * Math.PI, 0.7 + rand() * 0.9, 0.7 + rand() * 0.9, 0.7 + rand() * 0.9)
      tufts.setColorAt(i, col.set(tints[Math.floor(rand() * tints.length)]))
    }
    tufts.instanceMatrix.needsUpdate = true
    if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true
    tufts.frustumCulled = false
    scene.add(tufts)
  }

  // pohon kelapa besar di dekat bangunan (bayangan nyata, tidak di-instance)
  ;([
    [-13, -9.2, 0], [stepX(1) + 11, -9.0, 1], [stepX(2) + 11, -9.4, 2],
    [stepX(3) + 11, -9.0, 3], [stepX(4) + 11, -9.2, 0], [stepX(5) + 12.5, -9.2, 1],
  ] as const).forEach(([x, z, vi], i) => {
    const p = new T.Mesh(palmGeos[vi], palmMat)
    p.position.set(x, 0, z)
    p.rotation.y = i * 1.3
    p.castShadow = true
    p.frustumCulled = false
    scene.add(p)
  })

  // ═════════ LAMPU JALAN ═════════
  const lampHeadMat = new T.MeshStandardMaterial({ color: '#fff3c4', emissive: new T.Color('#ffe6a8'), emissiveIntensity: 0, roughness: 0.4 })
  const glowTex = texGlow(T)
  const lampGlows: TT.SpriteMaterial[] = []
  for (let i = 0; i < 16; i++) {
    const x = -27.5 + i * 11
    const lamp = new T.Group()
    lamp.position.set(x, SIDEWALK_H, -5.9)
    mkCyl(0.1, 0.14, 4.9, 8, std('#4c545c', { metalness: 0.4, roughness: 0.5 }), 0, 2.45, 0, lamp)
    mkBox(0.1, 0.1, 1.5, std('#4c545c'), 0, 4.85, 0.7, lamp)
    mkBox(0.34, 0.12, 0.7, lampHeadMat, 0, 4.78, 1.4, lamp)
    const gm = new T.SpriteMaterial({ map: glowTex, color: '#ffe6a8', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })
    lampGlows.push(gm)
    const gs = new T.Sprite(gm)
    gs.scale.set(5.2, 5.2, 1)
    gs.position.set(0, 4.5, 1.4)
    lamp.add(gs)
    scene.add(lamp)
  }


  // ═════════ BUNGALOW (atap genteng oranye), DERMAGA, PERAHU, PAYUNG PANTAI ═════════
  const bungGlass = new T.MeshStandardMaterial({
    color: '#9fd0ea', roughness: 0.1, metalness: 0.25,
    emissive: new T.Color('#ffd27a'), emissiveIntensity: 0,
  })
  const WALLS = ['#f7f3ea', '#f7f3ea', '#8fbbdc', '#f3e6cf', '#f7f3ea', '#a9d3c4']
  const ROOFS = ['#d2622a', '#cf5a24', '#d96c2e', '#c4501f']
  const SHUT = ['#2f7f5a', '#2e6fb0', '#d9a62e', '#2f7f5a']
  const postList: { x: number; z: number; top: number }[] = []
  const bobbers: { g: TT.Object3D; y: number; ph: number; amp: number }[] = []

  interface BungOpts { x: number; z: number; ry: number; stilts: boolean; wall: string; roof: string; shut: string; w?: number; d?: number }
  const makeBungalow = (o: BungOpts) => {
    const w = o.w ?? 5.6
    const d = o.d ?? 4.4
    const wallH = 2.9
    const g = new T.Group()
    const baseY = o.stilts ? 0.95 : terrainH(o.x, o.z)
    g.position.set(o.x, baseY, o.z)
    g.rotation.y = o.ry
    const fy = o.stilts ? 0 : 0.42
    const inner = new T.Group()
    inner.position.y = fy
    g.add(inner)
    const wallM = plasterM(o.wall)
    if (o.stilts) {
      mkBoxT(w + 1.4, 0.18, d + 2.2, woodM('#dcc59f'), 0, -0.09, 0.9, g, 2)
      ;([[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]] as const).forEach(([sx, sz]) => {
        const lx = sx * (w / 2 + 0.4)
        const lz = sz * (d / 2 + 0.6) + 0.9
        const c = Math.cos(o.ry)
        const s = Math.sin(o.ry)
        postList.push({ x: o.x + lx * c + lz * s, z: o.z - lx * s + lz * c, top: baseY - 0.18 })
      })
      // pagar teras
      mkBox(w + 1.4, 0.07, 0.07, matTrim, 0, 0.95, d / 2 + 1.9, g)
      mkBox(w + 1.4, 0.07, 0.07, matTrim, 0, 0.5, d / 2 + 1.9, g)
    } else {
      mkBoxT(w + 0.8, 0.46, d + 0.8, stdC('#cfc7b4', { roughness: 0.95 }), 0, 0.19, 0, g, 3)
      mkBoxT(1.9, 0.18, 0.7, stdC('#cfc7b4', { roughness: 0.95 }), 0, 0.09, d / 2 + 0.7, g, 3)
    }
    mkBoxT(w, wallH, d, wallM, 0, wallH / 2, 0, inner, 3)
    mkBox(w + 0.1, 0.3, d + 0.1, stdC('#ffffff', { roughness: 0.7 }), 0, 0.15, 0, inner)
    mkGable(w + 1.5, d + 1.7, 2.1, o.roof, wallM, 0, wallH, 0, inner)
    // teras depan
    ;[-1, 1].forEach(s => mkCyl(0.1, 0.1, wallH - 0.1, 8, matTrim, s * (w / 2 - 0.15), (wallH - 0.1) / 2, d / 2 + 0.72, inner))
    // pintu & jendela
    const door = new T.Group()
    door.position.set(0, 0, d / 2)
    mkBox(1.3, 2.3, 0.14, matTrim, 0, 1.15, 0, door)
    mkBoxT(1.0, 2.1, 0.12, woodM('#8a5a34'), 0, 1.05, 0.05, door, 2)
    inner.add(door)
    ;[-1, 1].forEach(s => {
      const win = new T.Group()
      win.position.set(s * (w / 2 - 1.15), 1.55, d / 2)
      mkBox(1.2, 1.1, 0.12, matTrim, 0, 0, 0, win)
      mkBox(0.98, 0.88, 0.12, bungGlass, 0, 0, 0.03, win)
      mkBox(0.05, 0.88, 0.05, matTrim, 0, 0, 0.1, win)
      ;[-1, 1].forEach(q => mkBox(0.42, 1.0, 0.06, stdC(o.shut, { roughness: 0.7 }), q * 0.82, 0, 0.06, win))
      inner.add(win)
    })
    scene.add(g)
    return g
  }

  {
    const nLand = Math.round(13 * Q)
    for (let i = 0; i < nLand; i++) {
      const x = -72 + (i / nLand) * 260 + (rand() - 0.5) * 3
      const z = -19.6 - rand() * 1.4
      makeBungalow({
        x, z, ry: (rand() - 0.5) * 0.3, stilts: false,
        wall: WALLS[i % WALLS.length], roof: ROOFS[i % ROOFS.length], shut: SHUT[i % SHUT.length],
      })
    }
  }

  // dermaga kayu: jalan papan utama sejajar pantai, dua dermaga menjorok ke laut
  const deckW = woodM('#e6d2ae')
  const BOARD_Z = -38.5
  const DECK_Y = 0.88
  {
    const x0 = -34
    const x1 = 132
    mkBoxT(x1 - x0, 0.16, 2.0, deckW, (x0 + x1) / 2, DECK_Y, BOARD_Z, scene, 2).castShadow = true
    for (let x = x0 + 1; x <= x1; x += 3.2) {
      postList.push({ x, z: BOARD_Z - 0.85, top: DECK_Y })
      postList.push({ x, z: BOARD_Z + 0.85, top: DECK_Y })
    }
    // pagar tali sepanjang jalan papan
    mkBox(x1 - x0, 0.06, 0.06, matTrim, (x0 + x1) / 2, DECK_Y + 0.9, BOARD_Z + 0.95, scene).castShadow = false
  }
  const stilts = Math.round(10 * Q)
  for (let j = 0; j < stilts; j++) {
    const bx = -24 + j * (136 / stilts)
    const bz = -46
    makeBungalow({
      x: bx, z: bz, ry: (rand() - 0.5) * 0.12, stilts: true,
      wall: WALLS[(j + 2) % WALLS.length], roof: ROOFS[(j + 1) % ROOFS.length], shut: SHUT[(j + 3) % SHUT.length],
    })
    // jembatan kecil dari jalan papan ke teras
    mkBoxT(1.3, 0.14, 3.2, deckW, bx, DECK_Y - 0.02, (BOARD_Z - 1 + (bz + 4.4 / 2 + 2.0)) / 2, scene, 2)
  }
  const stilts2 = Math.round(6 * Q)
  for (let j = 0; j < stilts2; j++) {
    const bx = -16 + j * (130 / stilts2) + 6.5
    const bz = -55
    makeBungalow({
      x: bx, z: bz, ry: (rand() - 0.5) * 0.12, stilts: true,
      wall: WALLS[(j + 4) % WALLS.length], roof: ROOFS[(j + 2) % ROOFS.length], shut: SHUT[j % SHUT.length],
    })
    const zFront = bz + 2.2 + 2.0
    const len = zFront - (BOARD_Z - 1)
    mkBoxT(1.3, 0.14, Math.abs(len), deckW, bx, DECK_Y - 0.02, (zFront + BOARD_Z - 1) / 2, scene, 2)
    for (let q = 1; q < 3; q++) postList.push({ x: bx, z: BOARD_Z - 1 + (q * len) / 3, top: DECK_Y - 0.1 })
  }

  // dermaga menjorok ke laut + payung jerami di ujungnya
  const coneThatch = tThatch.clone()
  coneThatch.wrapS = T.RepeatWrapping
  coneThatch.wrapT = T.RepeatWrapping
  coneThatch.repeat.set(7, 2.2)
  coneThatch.needsUpdate = true
  const coneThatchM = new T.MeshStandardMaterial({ color: '#ffffff', map: coneThatch, roughness: 1, side: T.DoubleSide })
  const makePalapa = (x: number, z: number, r: number) => {
    const g = new T.Group()
    g.position.set(x, DECK_Y + 0.08, z)
    mkBoxT(r * 1.5, 0.12, r * 1.5, deckW, 0, 0, 0, g, 2)
    ;([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).forEach(([sx, sz]) =>
      mkCyl(0.1, 0.12, 2.7, 8, matWood, sx * r * 0.62, 1.35, sz * r * 0.62, g))
    const cone = new T.Mesh(new T.ConeGeometry(r, r * 0.85, 24, 1, true), coneThatchM)
    cone.position.y = 2.7 + r * 0.42
    cone.castShadow = true
    g.add(cone)
    mkSphere(0.14, stdC('#6b4a2f'), 0, 2.7 + r * 0.86, 0, g, 8)
    mkBoxT(r * 0.9, 0.14, 0.5, matWood, 0, 0.5, r * 0.55, g, 2)
    scene.add(g)
  }
  ;([[22, -66], [78, -60]] as const).forEach(([px, pend]) => {
    const z0 = shoreZ(px) + 1.2
    const len = z0 - pend
    mkBoxT(2.2, 0.16, len, deckW, px, DECK_Y, (z0 + pend) / 2, scene, 2).castShadow = true
    for (let z = z0 - 1; z > pend; z -= 3.2) {
      postList.push({ x: px - 1.0, z, top: DECK_Y })
      postList.push({ x: px + 1.0, z, top: DECK_Y })
    }
    ;[0.6, 1.2].forEach((o, k) => mkBoxT(2.2, 0.28 + 0.28 * (1 - k), 0.6, deckW, px, 0.34 + 0.3 * (1 - k), z0 + o * 1.1, scene, 2))
    mkBox(0.06, 0.06, len, matTrim, px - 1.05, DECK_Y + 0.9, (z0 + pend) / 2, scene).castShadow = false
    makePalapa(px, pend - 1.2, 2.6)
    postList.push({ x: px - 1.4, z: pend - 2.4, top: DECK_Y }, { x: px + 1.4, z: pend - 2.4, top: DECK_Y }, { x: px - 1.4, z: pend, top: DECK_Y }, { x: px + 1.4, z: pend, top: DECK_Y })
  })

  // tiang dermaga (instanced; panjang menyesuaikan dasar laut)
  {
    const postGeo = new T.CylinderGeometry(0.11, 0.14, 1, 7)
    postGeo.translate(0, 0.5, 0)
    const posts = new T.InstancedMesh(postGeo, woodM('#8a6a48'), Math.max(postList.length, 1))
    postList.forEach((p, i) => {
      const bed = terrainH(p.x, p.z) - 0.25
      place(posts, i, p.x, bed, p.z, 0, 1, p.top - bed + 0.05, 1)
    })
    posts.count = postList.length
    posts.instanceMatrix.needsUpdate = true
    posts.castShadow = true
    posts.frustumCulled = false
    scene.add(posts)
  }

  // perahu kayu bercat
  const makeBoat = (L: number, hull: string, stripe: string, canopy: string | null) => {
    const g = new T.Group()
    const W = L * 0.34
    const H = 0.55
    const hullM = std(hull, { roughness: 0.55 })
    const h1 = new T.Mesh(buildBoatHullGeo(T, L, W, H), hullM)
    h1.castShadow = true
    h1.receiveShadow = true
    g.add(h1)
    const band = new T.Mesh(buildBoatHullGeo(T, L * 1.003, W * 1.003, 0.1), std(stripe, { roughness: 0.5 }))
    band.position.y = H * 0.78
    g.add(band)
    const deck = new T.Mesh(buildBoatDeckGeo(T, L, W), woodM('#c9a778'))
    deck.position.y = H * 0.9
    deck.receiveShadow = true
    g.add(deck)
    ;[-L * 0.12, L * 0.12].forEach(x => mkBox(0.22, 0.08, W * 0.62, matWood, x, H + 0.18, 0, g))
    const motor = new T.Group()
    mkBox(0.3, 0.45, 0.28, std('#2b2f36', { roughness: 0.5 }), 0, 0.2, 0, motor)
    mkCyl(0.04, 0.04, 0.7, 6, std('#2b2f36'), 0, -0.25, 0, motor)
    motor.position.set(-L / 2 - 0.05, H, 0)
    g.add(motor)
    if (canopy) {
      ;([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).forEach(([sx, sz]) =>
        mkCyl(0.035, 0.035, 1.7, 5, matTrim, sx * L * 0.22, H + 0.85, sz * W * 0.3, g))
      mkBox(L * 0.56, 0.06, W * 0.82, stdC(canopy, { roughness: 0.8 }), 0, H + 1.72, 0, g)
    }
    return g
  }
  ;([
    [16.5, -51, 0.35, 5.0, '#eef0f1', '#d94b3c', '#2e86c1'], [27.5, -49, -0.4, 4.4, '#f6f2e6', '#2e86c1', null],
    [70, -50, 0.15, 5.2, '#f1d27a', '#ffffff', '#d94b3c'], [85.5, -47, -0.25, 4.2, '#eef0f1', '#2b9f7d', null],
    [-6, -72, 0.9, 4.6, '#ffffff', '#e67e22', null], [48, -84, -0.7, 5.4, '#f4f4f0', '#2e86c1', '#f1c40f'],
    [104, -78, 1.9, 4.8, '#e8eef2', '#d94b3c', null], [-36, -90, 0.3, 5.6, '#f6f2e6', '#2b9f7d', '#2e86c1'],
  ] as const).slice(0, Math.max(5, Math.round(8 * Q))).forEach(([x, z, ry, L, hull, stripe, can], i) => {
    const b = makeBoat(L, hull, stripe, can)
    b.position.set(x, WATER_Y - 0.1, z)
    b.rotation.y = ry
    scene.add(b)
    bobbers.push({ g: b, y: WATER_Y - 0.1, ph: i * 1.7, amp: 1 })
  })

  // payung jerami + kursi santai di pantai
  {
    const parasolM = new T.MeshStandardMaterial({ color: '#ffffff', map: coneThatch, roughness: 1, side: T.DoubleSide })
    ;[6, 31, 56, 83, 108, -22].forEach((px, i) => {
      const pz = shoreZ(px) + 4.5 + (i % 2) * 1.5
      const py = terrainH(px, pz)
      const g = new T.Group()
      g.position.set(px, py, pz)
      mkCyl(0.04, 0.05, 2.5, 6, matWood, 0, 1.25, 0, g)
      const cone = new T.Mesh(new T.ConeGeometry(1.5, 0.75, 16, 1, true), parasolM)
      cone.position.y = 2.55
      cone.castShadow = true
      g.add(cone)
      ;[-1, 1].forEach(s => {
        const lg = new T.Group()
        lg.position.set(s * 0.9, 0, 0.5)
        lg.rotation.y = s * 0.18
        mkBox(0.62, 0.12, 1.5, stdC('#f4efe3', { roughness: 0.9 }), 0, 0.28, 0, lg)
        const back = mkBox(0.62, 0.1, 0.6, stdC('#f4efe3', { roughness: 0.9 }), 0, 0.5, -0.82, lg)
        back.rotation.x = 0.7
        ;[-1, 1].forEach(q => mkBox(0.06, 0.26, 0.06, matWood, q * 0.28, 0.13, 0.6, lg))
        g.add(lg)
      })
      scene.add(g)
    })
  }

  // camar yang terbang di atas laut
  const gullTex = texGull(T)
  const gullMats: TT.SpriteMaterial[] = []
  const gulls: { sp: TT.Sprite; ox: number; oz: number; y: number; r: number; sp0: number; ph: number }[] = []
  for (let i = 0; i < 7; i++) {
    const m = new T.SpriteMaterial({ map: gullTex, transparent: true, depthWrite: false })
    gullMats.push(m)
    const sp = new T.Sprite(m)
    sp.scale.set(3.6, 1.8, 1)
    scene.add(sp)
    gulls.push({ sp, ox: -50 + rand() * 120, oz: -70 - rand() * 90, y: 14 + rand() * 18, r: 12 + rand() * 22, sp0: 0.18 + rand() * 0.18, ph: rand() * 6 })
  }


  // ═════════ MOBIL (bodi hasil ekstrusi siluet, kaca, ban berpelek) ═════════
  const makeCar = (body: string, roof: string, van: boolean) => {
    const g = new T.Group()
    const paint = new T.MeshStandardMaterial({ color: body, roughness: 0.3, metalness: 0.25 })
    const glass = new T.MeshStandardMaterial({ color: '#1b2836', roughness: 0.08, metalness: 0.5, side: T.DoubleSide })
    const W = van ? 1.95 : 1.8
    const pts: [number, number][] = van
      ? [[-2.45, 0.36], [2.35, 0.36], [2.5, 0.52], [2.5, 0.92], [2.15, 1.02], [1.7, 1.08], [1.3, 2.05], [-2.3, 2.15], [-2.5, 1.95], [-2.5, 0.52]]
      : [[-2.0, 0.34], [2.0, 0.34], [2.1, 0.5], [2.1, 0.78], [1.7, 0.9], [0.95, 0.98], [0.5, 1.42], [-0.75, 1.46], [-1.4, 1.0], [-1.95, 0.96], [-2.1, 0.8], [-2.1, 0.5]]
    const prof = new T.Shape()
    prof.moveTo(pts[0][0], pts[0][1])
    pts.slice(1).forEach(p => prof.lineTo(p[0], p[1]))
    prof.closePath()
    const depth = W - 0.3
    const bg = new T.ExtrudeGeometry(prof, { depth, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 3 })
    bg.translate(0, 0, -depth / 2)
    const bm = new T.Mesh(bg, paint)
    bm.castShadow = true
    bm.receiveShadow = true
    g.add(bm)
    // jendela samping
    const wp: [number, number][] = van
      ? [[-2.1, 1.25], [1.45, 1.25], [1.2, 1.95], [-2.1, 2.02]]
      : [[-1.2, 1.04], [0.88, 1.04], [0.47, 1.38], [-0.72, 1.42]]
    const ws = new T.Shape()
    ws.moveTo(wp[0][0], wp[0][1])
    wp.slice(1).forEach(p => ws.lineTo(p[0], p[1]))
    ws.closePath()
    const wg = new T.ShapeGeometry(ws)
    ;[1, -1].forEach(s => {
      const m = new T.Mesh(wg, glass)
      m.position.z = s * (W / 2 + 0.004)
      g.add(m)
    })
    // kaca depan & belakang
    const glassPlane = (x0: number, y0: number, x1: number, y1: number, hintX: number) => {
      let tx = x1 - x0
      let ty = y1 - y0
      const L = Math.hypot(tx, ty)
      tx /= L
      ty /= L
      let nx = ty
      let ny = -tx
      if (nx * hintX + ny * 0.3 < 0) {
        nx = -nx
        ny = -ny
      }
      const me = new T.Mesh(new T.PlaneGeometry(L * 0.94, W * 0.78), glass)
      me.position.set((x0 + x1) / 2 + nx * 0.156, (y0 + y1) / 2 + ny * 0.156, 0)
      me.rotation.set(-Math.PI / 2, 0, Math.atan2(-nx, ny))
      g.add(me)
    }
    if (van) {
      glassPlane(1.7, 1.08, 1.3, 2.05, 1)
      glassPlane(-2.3, 2.15, -2.5, 1.95, -1)
    } else {
      glassPlane(0.95, 0.98, 0.5, 1.42, 1)
      glassPlane(-1.4, 1.0, -0.75, 1.46, -1)
    }
    // garis atap berwarna
    const rx = van ? -0.5 : -0.1
    mkBox(van ? 2.9 : 1.0, 0.03, W * 0.66, std(roof, { roughness: 0.4 }), rx, van ? 2.19 : 1.52, 0, g)
    // roda
    const tireM = std('#16181b', { roughness: 0.95 })
    const rimM = std('#c9ced3', { roughness: 0.3, metalness: 0.5 })
    const archM = std('#0b0c0e', { roughness: 1 })
    const wxs = van ? [1.55, -1.5] : [1.35, -1.3]
    wxs.forEach(wx => {
      ;[1, -1].forEach(s => {
        const tire = mkCyl(0.38, 0.38, 0.28, 16, tireM, wx, 0.38, s * (W / 2 - 0.1), g)
        tire.rotation.x = Math.PI / 2
        const rim = mkCyl(0.22, 0.22, 0.3, 12, rimM, wx, 0.38, s * (W / 2 - 0.1), g)
        rim.rotation.x = Math.PI / 2
        const arch = new T.Mesh(new T.CircleGeometry(0.5, 20), archM)
        arch.position.set(wx, 0.4, s * (W / 2 + 0.003))
        if (s < 0) arch.rotation.y = Math.PI
        g.add(arch)
      })
    })
    // lampu depan & belakang, bumper
    const L = van ? 5.0 : 4.2
    const hl = new T.MeshStandardMaterial({ color: '#fff6d0', emissive: new T.Color('#fff0b0'), emissiveIntensity: 0.6 })
    const tl = new T.MeshStandardMaterial({ color: '#e63946', emissive: new T.Color('#ff2030'), emissiveIntensity: 0.5 })
    ;[0.62, -0.62].forEach(z => {
      mkBox(0.08, 0.2, 0.4, hl, L / 2 + 0.17, 0.72, z, g)
      mkBox(0.08, 0.2, 0.4, tl, -L / 2 - 0.17, 0.72, z, g)
    })
    mkBox(0.14, 0.18, W - 0.2, std('#2a2d33', { roughness: 0.6 }), L / 2 + 0.18, 0.42, 0, g)
    mkBox(0.14, 0.18, W - 0.2, std('#2a2d33', { roughness: 0.6 }), -L / 2 - 0.18, 0.42, 0, g)
    return g
  }
  const cars: { g: TT.Group; x0: number; dir: 1 | -1; speed: number }[] = [
    { g: makeCar('#e63946', '#f4a3aa', false), x0: 10, dir: 1, speed: 6.2 },
    { g: makeCar('#ffb703', '#ffe08a', true), x0: 60, dir: 1, speed: 4.8 },
    { g: makeCar('#3a86ff', '#a9c9ff', false), x0: 30, dir: -1, speed: 7.0 },
    { g: makeCar('#f1f1f1', '#cfd6dc', true), x0: 80, dir: -1, speed: 5.4 },
    { g: makeCar('#2ec4b6', '#a5eee6', false), x0: 0, dir: -1, speed: 6.4 },
  ]
  cars.forEach(c => {
    c.g.position.z = c.dir === 1 ? -1.9 : 1.9
    c.g.rotation.y = c.dir === 1 ? 0 : Math.PI
    scene.add(c.g)
  })

  // ═════════ TAG (label melayang) ═════════
  const tagMe = makeTag(T, 0.85)
  const tagSchool = makeTag(T, 1.0)
  const tagCity = makeTag(T, 1.0)
  const tagFather = makeTag(T, 0.8)
  const tagMother = makeTag(T, 0.8)
  scene.add(tagMe.sprite, tagSchool.sprite, tagCity.sprite, tagFather.sprite, tagMother.sprite)

  // ═════════ BANGUNAN ═════════
  const flags: { update(t: number): void }[] = []
  const makeFlag = (color: string, parent: TT.Object3D, x: number, y: number, z: number) => {
    const geo = new T.PlaneGeometry(1.8, 1.1, 10, 1)
    geo.translate(0.9, 0, 0)
    const base = Float32Array.from(geo.attributes.position.array as ArrayLike<number>)
    const me = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.7, side: T.DoubleSide }))
    me.position.set(x, y, z)
    me.castShadow = true
    parent.add(me)
    flags.push({
      update(t: number) {
        const p = geo.attributes.position
        for (let i = 0; i < p.count; i++) {
          const bx = base[i * 3]
          p.setZ(i, Math.sin(bx * 3.2 - t * 5) * 0.16 * (bx / 1.8))
        }
        p.needsUpdate = true
        geo.computeVertexNormals()
      },
    })
    return me
  }
  const buildingGroup = (i: number) => {
    const g = new T.Group()
    g.position.set(stepX(i), 0, Z_BUILD)
    scene.add(g)
    return g
  }
  const baseTrim = (parent: TT.Object3D, w: number, d: number, y: number, color: string) =>
    mkBox(w + 0.08, 0.55, d + 0.08, stdC(color, { roughness: 0.95 }), 0, y, 0, parent)

  // ── 1. Pos kartu santri ──
  const idPanel = makePanel(T, 896, 540)
  {
    const g = buildingGroup(1)
    const frameM = std('#0f6b4a', { roughness: 0.6 })
    // tiang: sisi depan (z=1.01) ada DI DALAM rangka papan (z 0.85–1.15) dan jauh di belakang panel (z=1.17),
    // sehingga tidak ada dua permukaan sebidang → tidak ada z-fighting (kedip)
    ;[-3.2, 3.2].forEach(x => mkBoxT(0.34, 2.6, 0.22, woodM('#8a5a34'), x, 1.3, 0.9, g, 2))
    mkBox(7.9, 5.0, 0.3, frameM, 0, 3.7, 1.0, g)
    mkPanelMesh(idPanel, 7.4, 4.46, 0, 3.7, 1.17, g)
    // atap kecil + lampu papan
    mkGable(8.4, 1.6, 0.9, '#12805a', stdC('#12805a'), 0, 6.2, 1.0, g)
    mkSphere(0.16, matGold, 0, 7.15, 1.0, g, 10)
    // kios pos
    const kx = 7.2
    mkBoxT(3.6, 3.2, 3.2, plasterM('#fff6e0'), kx, 1.6, -0.6, g, 3)
    baseTrim(g, 3.6, 3.2, 0.3, '#b9a98a').position.set(kx, 0.28, -0.6)
    mkHip(4.6, 4.2, 1.8, '#12805a', kx, 3.2, -0.6, g)
    mkBox(2.6, 1.0, 0.1, std('#9fd0ea', { roughness: 0.1, metalness: 0.3 }), kx, 1.9, 1.04, g)
    mkBoxT(3.0, 0.16, 0.7, matWood, kx, 1.2, 1.2, g, 2)
    mkBox(0.24, 1.2, 0.24, matWood, kx - 1.3, 0.6, 1.4, g)
    mkBox(0.24, 1.2, 0.24, matWood, kx + 1.3, 0.6, 1.4, g)
    // bangku
    mkBoxT(2.4, 0.14, 0.6, matWood, -7.0, 0.7, 1.4, g, 2)
    mkBox(0.14, 0.7, 0.5, std('#4c545c'), -7.9, 0.35, 1.4, g)
    mkBox(0.14, 0.7, 0.5, std('#4c545c'), -6.1, 0.35, 1.4, g)
    mkBoxT(2.4, 0.7, 0.1, matWood, -7.0, 1.2, 1.1, g, 2)
  }

  // ── 2. Sekolah ──
  const schoolSign = makePanel(T, 512, 150)
  {
    const g = buildingGroup(2)
    const wallM = plasterM('#fff0d4')
    mkBox(12.4, 0.3, 5.9, matStone, 0, 0.15, 0, g)
    mkBoxT(12, 4.4, 5.4, wallM, 0, 2.5, 0, g, 3)
    baseTrim(g, 12, 5.4, 0.58, '#b9a98a')
    mkBox(12.95, 0.16, 6.25, matTrim, 0, 4.66, 0, g)
    mkHip(12.9, 6.2, 2.3, '#d9552f', 0, 4.7, 0, g)
    mkBoxT(3.8, 6.2, 3.4, plasterM('#fffaf0'), 0, 3.4, 2.1, g, 3)
    mkHip(4.6, 4.2, 2.3, '#f2a900', 0, 6.5, 2.1, g)
    mkCyl(0.05, 0.05, 2.0, 6, std('#cfd6dc'), 0, 9.9, 2.1, g)
    makeFlag('#e63946', g, 0.05, 10.55, 2.1)
    mkSphere(0.14, matGold, 0, 8.9, 2.1, g, 8)
    mkPanelMesh(schoolSign, 3.0, 0.88, 0, 5.0, 3.82, g)
    addDoor(g, 0, 3.82, 1.7, 2.8, '#0f6b4a')
    ;[-5.0, -3.2].forEach(x => addWindow(g, x, 2.6, 2.72, 1.1, 1.6, () => has(S.form.asal_sekolah)))
    ;[3.2, 5.0].forEach(x => addWindow(g, x, 2.6, 2.72, 1.1, 1.6, () => has(S.form.npsn)))
    ;[-1, 1].forEach(s => mkCyl(0.26, 0.26, 3.2, 12, plasterM('#fff6e6'), s * 2.1, 1.9, 4.0, g))
    mkBox(4.4, 0.18, 1.4, matStone, 0, 0.09, 4.5, g)
    tagSchool.sprite.position.set(stepX(2) - 4.2, 8.4, Z_BUILD + 1.0)
  }

  // ── 3. Rumah ──
  let pinGroup: TT.Group | null = null
  {
    const g = buildingGroup(3)
    const wallM = plasterM('#ffe4a8')
    mkBox(8.0, 0.3, 5.9, matStone, 0, 0.15, 0, g)
    mkBoxT(7.4, 3.7, 5.2, wallM, 0, 2.15, 0, g, 3)
    baseTrim(g, 7.4, 5.2, 0.58, '#c4a97a')
    mkGable(8.8, 6.6, 2.7, '#c8553d', wallM, 0, 4.0, 0, g)
    mkBoxT(0.9, 2.4, 0.9, plasterM('#c98a6a'), 2.6, 5.4, -0.8, g, 3)
    mkBox(1.14, 0.2, 1.14, std('#7e2f1e'), 2.6, 6.7, -0.8, g)
    addDoor(g, 0, 2.62, 1.4, 2.6, '#7b4b2a')
    addWindow(g, -2.5, 2.3, 2.62, 1.5, 1.4, () => has(S.form.alamat, S.form.alamat_kota))
    addWindow(g, 2.5, 2.3, 2.62, 1.5, 1.4, () => has(S.form.no_hp))
    ;[-1, 1].forEach(s => mkCyl(0.15, 0.15, 2.7, 10, matTrim, s * 1.3, 1.65, 3.6, g))
    mkBoxT(3.4, 0.2, 1.7, woodM('#e0b274'), 0, 3.1, 3.0, g, 2)
    mkBox(3.6, 0.2, 1.6, matStone, 0, 0.1, 3.5, g)
    // pin lokasi 3D
    const pin = new T.Group()
    const pinM = new T.MeshStandardMaterial({ color: '#e5392b', roughness: 0.35, metalness: 0.2, emissive: new T.Color('#c0261b'), emissiveIntensity: 0.25 })
    const cone = new T.Mesh(new T.ConeGeometry(0.62, 1.7, 20), pinM)
    cone.rotation.x = Math.PI
    cone.position.y = 0.85
    cone.castShadow = true
    pin.add(cone)
    const head = new T.Mesh(new T.SphereGeometry(0.75, 24, 18), pinM)
    head.position.y = 1.95
    head.castShadow = true
    pin.add(head)
    pin.add(new T.Mesh(new T.SphereGeometry(0.3, 14, 10), new T.MeshBasicMaterial({ color: '#ffffff' })).translateY(1.95).translateZ(0.5))
    pin.scale.setScalar(0.75)
    pin.position.set(0, 7.2, 0)
    g.add(pin)
    pinGroup = pin
    tagCity.sprite.position.set(stepX(3), 10.7, Z_BUILD)
  }

  // ── 4. Rumah orang tua ──
  const father = makePerson(T, 'father')
  const mother = makePerson(T, 'mother')
  const hearts: { sp: TT.Sprite; off: number; x: number }[] = []
  {
    const g = buildingGroup(4)
    const wallM = plasterM('#cfe3ff')
    mkBox(8.8, 0.3, 5.9, matStone, 0, 0.15, 0, g)
    mkBoxT(8.4, 3.7, 5.2, wallM, 0, 2.15, 0, g, 3)
    baseTrim(g, 8.4, 5.2, 0.58, '#9fb2cc')
    mkGable(9.6, 6.6, 2.8, '#3a6fd6', wallM, 0, 4.0, 0, g)
    addDoor(g, 0, 2.62, 1.4, 2.6, '#1f4e9a')
    addWindow(g, -3.0, 2.3, 2.62, 1.5, 1.4, () => has(S.form.nama_ayah))
    addWindow(g, 3.0, 2.3, 2.62, 1.5, 1.4, () => has(S.form.nama_ibu))
    mkBox(3.0, 0.16, 1.4, std('#f0f0f0'), 0, 0.1, 3.5, g)
    father.root.position.set(-2.4, 0, 4.4)
    father.root.rotation.y = 0.25
    mother.root.position.set(2.4, 0, 4.4)
    mother.root.rotation.y = -0.25
    g.add(father.root, mother.root)
    father.setProps(false, false)
    mother.setProps(false, false)
    const heartTex = texHeart(T)
    for (let i = 0; i < 4; i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false, fog: false }))
      sp.scale.set(0.8, 0.8, 1)
      g.add(sp)
      hearts.push({ sp, off: i / 4, x: -1.8 + i * 1.2 })
    }
    tagFather.sprite.position.set(stepX(4) - 2.4, 4.6, Z_BUILD + 4.4)
    tagMother.sprite.position.set(stepX(4) + 2.4, 4.6, Z_BUILD + 4.4)
  }

  // ── 5. Kantor pendaftaran ──
  const checkPanel = makePanel(T, 768, 600)
  const ppdbSign = makePanel(T, 512, 150)
  const officeLights: TT.Mesh[] = []
  {
    const g = buildingGroup(5)
    mkBox(10.8, 0.3, 5.9, matStone, 0, 0.15, 0, g)
    mkBoxT(10.4, 4.4, 5.4, plasterM('#e6f6f2'), 0, 2.5, 0, g, 3)
    baseTrim(g, 10.4, 5.4, 0.58, '#8fb3ad')
    mkBox(11.35, 0.16, 6.35, matTrim, 0, 4.66, 0, g)
    mkHip(11.3, 6.3, 2.2, '#0e8f8a', 0, 4.7, 0, g)
    mkBox(4.9, 3.9, 0.14, std('#ffffff'), -2.5, 2.5, 2.74, g)
    mkPanelMesh(checkPanel, 4.6, 3.59, -2.5, 2.5, 2.83, g)
    addDoor(g, 3.4, 2.72, 1.8, 2.8, '#0e8f8a')
    mkPanelMesh(ppdbSign, 3.0, 0.88, 3.4, 4.0, 2.78, g)
    mkCyl(0.06, 0.06, 7.2, 6, std('#cfd6dc'), 5.9, 3.6, 3.1, g)
    makeFlag('#f2b705', g, 5.95, 6.6, 3.1)
    mkBox(4.4, 0.18, 1.4, matStone, 3.4, 0.09, 3.5, g)
    // lampu perayaan di atap (menyala saat sukses)
    for (let k = -4; k <= 4; k++) {
      const bulb = new T.Mesh(
        new T.SphereGeometry(0.15, 8, 6),
        new T.MeshStandardMaterial({ color: '#ffe08a', emissive: new T.Color('#ffd23f'), emissiveIntensity: 0 }),
      )
      bulb.position.set(k * 1.2, 4.55, 2.95 - Math.abs(k) * 0.03)
      g.add(bulb)
      officeLights.push(bulb)
    }
  }

  // ═════════ KARAKTER SANTRI ═════════
  const student = makePerson(T, 'student')
  scene.add(student.root)

  // ═════════ KONFETI ═════════
  const CONF = 160
  const confetti = new T.InstancedMesh(
    new T.PlaneGeometry(0.28, 0.44),
    new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }),
    CONF,
  )
  const confData = Array.from({ length: CONF }, () => ({
    ox: (rand() - 0.5) * 36,
    oz: -12 + rand() * 20,
    off: rand() * 18,
    sp: 3 + rand() * 3,
    rot: rand() * 6,
    rs: 2 + rand() * 4,
    sw: rand() * 6,
  }))
  {
    const palette = ['#F2B705', '#0F6B4A', '#EF4444', '#0EA5C6', '#FFFFFF', '#F78FB3']
    const col = new T.Color()
    for (let i = 0; i < CONF; i++) confetti.setColorAt(i, col.set(palette[i % palette.length]))
    if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true
  }
  confetti.visible = false
  confetti.frustumCulled = false
  scene.add(confetti)


  // ═════════ STATE DUNIA ═════════
  let charX = stopX(init.step)
  let phase = 0
  let faceY = 0.45
  const walk = { active: false, from: charX, to: charX, elapsed: 0, dur: 1, dir: 1 as 1 | -1 }
  let walkIdSeen = init.walkId
  let typingUntil = -1
  let lastTick = -1
  let time = 0
  let idleClock = 0
  let night = init.isDark ? 1 : 0
  let camX = charX
  let blend = 0
  let yaw = 0
  let yawTarget = 0
  let pinned = false // pointer sedang menggeser

  const camPos = new T.Vector3()
  const camLook = new T.Vector3()
  const tmpA = new T.Vector3()
  const tmpB = new T.Vector3()

  // ── Interaksi: geser (orbit ringan), ketuk karakter, sorot kursor ──
  type ActorKey = 'student' | 'father' | 'mother'
  const actors: Record<ActorKey, Rig> = { student, father, mother }
  const actorKeys: ActorKey[] = ['student', 'father', 'mother']
  const boostUntil: Record<ActorKey, number> = { student: -1, father: -1, mother: -1 }
  const tapCount: Record<ActorKey, number> = { student: 0, father: 0, mother: 0 }
  const bubble = makeBubble(T)
  scene.add(bubble.sprite)
  let bubbleOwner: ActorKey = 'student'
  let hoverKey: ActorKey | null = null
  const pointer = { x: 0, y: 0, last: -99 }
  let viewW = 1
  let viewH = 1
  const wpos = new T.Vector3()
  const ppos = new T.Vector3()

  const sayAs = (key: ActorKey, text: string, dur = 3.6) => {
    bubbleOwner = key
    bubble.say(text, time, dur)
  }

  // karakter mana (jika ada) yang berada di titik layar ini
  const hitActor = (cx: number, cy: number): ActorKey | null => {
    const r = canvas.getBoundingClientRect()
    const mx = cx - r.left
    const my = cy - r.top
    for (const key of actorKeys) {
      actors[key].root.getWorldPosition(wpos)
      ppos.copy(wpos).project(camera)
      if (ppos.z > 1) continue
      const fx = (ppos.x * 0.5 + 0.5) * r.width
      const fy = (-ppos.y * 0.5 + 0.5) * r.height
      ppos.copy(wpos)
      ppos.y += NPC_HEIGHT + 0.1
      ppos.project(camera)
      const ty = (-ppos.y * 0.5 + 0.5) * r.height
      const hh = fy - ty
      if (hh < 6) continue
      if (Math.abs(mx - fx) <= hh * 0.34 + 10 && my >= ty - 10 && my <= fy + 10) return key
    }
    return null
  }

  const setHover = (key: ActorKey | null) => {
    if (key === hoverKey) return
    if (hoverKey) actors[hoverKey].setHover?.(false)
    hoverKey = key
    if (key) actors[key].setHover?.(true)
    if (!pinned) canvas.style.cursor = key ? 'pointer' : 'grab'
  }

  // ucapan karakter saat diketuk (bergantian)
  const tipFor = (key: ActorKey): string => {
    const id = !S.isEn
    const n = tapCount[key]++
    if (key === 'father') {
      return (id ? ['Semoga sukses, Nak! 🤲', 'Bapak bangga padamu 💚'] : ['Good luck, dear! 🤲', "Dad's proud of you 💚"])[n % 2]
    }
    if (key === 'mother') {
      return (id ? ['Hati-hati ya, Nak 💕', 'Ibu doakan yang terbaik 🤲'] : ['Take care, dear 💕', 'Mom prays for you 🤲'])[n % 2]
    }
    if (S.success) return id ? 'Alhamdulillah, berhasil! 🎉' : 'Alhamdulillah, done! 🎉'
    const list = [
      id ? "Assalamu'alaikum! 👋" : 'Hello there! 👋',
      MESSAGES[S.step].text[id ? 'id' : 'en'],
      id ? 'Semangat ya, sedikit lagi! 💪' : "Keep going, you're almost there! 💪",
      id ? 'Ketuk aku lagi, hehe 😄' : 'Tap me again, hehe 😄',
    ]
    return list[n % list.length]
  }
  const tap = (key: ActorKey) => {
    const rig = actors[key]
    if (rig.poke) rig.poke()
    else boostUntil[key] = time + 1.6 // karakter cadangan: bersorak sebentar
    sayAs(key, tipFor(key))
  }

  let dragX = 0
  let downX = 0
  let downY = 0
  let downAt = 0
  const onDown = (e: PointerEvent) => {
    pinned = true
    dragX = e.clientX
    downX = e.clientX
    downY = e.clientY
    downAt = performance.now()
    const r = canvas.getBoundingClientRect()
    pointer.x = e.clientX - r.left
    pointer.y = e.clientY - r.top
    pointer.last = time
    canvas.style.cursor = 'grabbing'
    try { canvas.setPointerCapture(e.pointerId) } catch { /* abaikan */ }
  }
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    pointer.x = e.clientX - r.left
    pointer.y = e.clientY - r.top
    pointer.last = time
    if (!pinned) {
      setHover(e.pointerType === 'mouse' ? hitActor(e.clientX, e.clientY) : null)
      return
    }
    const dx = e.clientX - dragX
    dragX = e.clientX
    yawTarget = clamp(yawTarget - dx * 0.006, -0.75, 0.75)
  }
  const onUp = (e: PointerEvent) => {
    const wasTap = pinned && Math.hypot(e.clientX - downX, e.clientY - downY) < 9 && performance.now() - downAt < 700
    pinned = false
    yawTarget = 0
    try { canvas.releasePointerCapture(e.pointerId) } catch { /* abaikan */ }
    if (wasTap) {
      const key = hitActor(e.clientX, e.clientY)
      if (key) tap(key)
    }
    canvas.style.cursor = hoverKey ? 'pointer' : 'grab'
  }
  const onLeave = () => {
    pointer.last = -99
    setHover(null)
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointerleave', onLeave)

  // ── Ukuran ──
  const resize = () => {
    const w = Math.max(host.clientWidth, 1)
    const h = Math.max(host.clientHeight, 1)
    viewW = w
    viewH = h
    renderer.setSize(w, h, false)
    const aspect = w / h
    camera.aspect = aspect
    const hHalf = Math.atan(Math.tan((38 * Math.PI) / 360) * 1.6)
    camera.fov = clamp((2 * Math.atan(Math.tan(hHalf) / aspect) * 180) / Math.PI, 30, 62)
    camera.updateProjectionMatrix()
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
  ro?.observe(host)
  resize()

  // ── Environment map (Image-Based Lighting) — kunci tampilan "Blender" ─────────
  // Langit digambar ke cubemap lalu dipakai sebagai pencahayaan ambient + pantulan lembut
  // pada semua material PBR (kaca, cat mobil, genteng, kulit karakter).
  const pmrem = new T.PMREMGenerator(renderer)
  const makeEnv = (c: typeof DAY, sunDir: [number, number, number], sunPower: number) => {
    const es = new T.Scene()
    const em = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: c.top.clone() },
        mid: { value: c.mid.clone() },
        bottom: { value: c.bottom.clone() },
        ground: { value: c.hemiG.clone().multiplyScalar(0.55) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 ground;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = mix(bottom, mid, smoothstep(-0.02, 0.18, h));
          col = mix(col, top, smoothstep(0.12, 0.8, h));
          col = mix(col, ground, smoothstep(0.0, -0.35, h));
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
    es.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), em))
    const blob = new T.Mesh(
      new T.SphereGeometry(7, 16, 12),
      new T.MeshBasicMaterial({ color: c.disc.clone().multiplyScalar(sunPower) }),
    )
    blob.position.set(sunDir[0] * 40, sunDir[1] * 40, sunDir[2] * 40)
    es.add(blob)
    const rt = pmrem.fromScene(es, 0.03)
    es.traverse(o => {
      const m = o as TT.Mesh
      m.geometry?.dispose()
      ;(m.material as TT.Material | undefined)?.dispose()
    })
    return rt
  }
  const sunDirN = new T.Vector3(24, 44, 36).normalize()
  const envDay = makeEnv(DAY, [sunDirN.x, sunDirN.y, sunDirN.z], 9)
  const envNight = makeEnv(NIGHT, [sunDirN.x, sunDirN.y, sunDirN.z], 2.2)
  let envUsed = 0

  // ── Terapkan warna siang / malam ──
  const applyEnv = (n: number) => {
    const envNow = n > 0.5 ? 2 : 1
    if (envNow !== envUsed) {
      envUsed = envNow
      scene.environment = (n > 0.5 ? envNight : envDay).texture
    }
    ;(scene as unknown as { environmentIntensity: number }).environmentIntensity = lerp(0.7, 0.4, n)
    skyU.top.value.lerpColors(DAY.top, NIGHT.top, n)
    skyU.mid.value.lerpColors(DAY.mid, NIGHT.mid, n)
    skyU.bottom.value.lerpColors(DAY.bottom, NIGHT.bottom, n)
    skyU.sunCol.value.lerpColors(DAY.disc, NIGHT.disc, n).multiplyScalar(lerp(1, 0.75, n))
    ;(scene.fog as TT.Fog).color.lerpColors(DAY.fog, NIGHT.fog, n)
    waterU.uFogColor.value.copy((scene.fog as TT.Fog).color)
    waterU.uNight.value = n
    hemi.color.lerpColors(DAY.hemiS, NIGHT.hemiS, n)
    hemi.groundColor.lerpColors(DAY.hemiG, NIGHT.hemiG, n)
    hemi.intensity = lerp(DAY.hemiI, NIGHT.hemiI, n)
    sun.color.lerpColors(DAY.sun, NIGHT.sun, n)
    sun.intensity = lerp(DAY.sunI, NIGHT.sunI, n)
    renderer.toneMappingExposure = lerp(DAY.exposure, NIGHT.exposure, n)
    starMat.opacity = clamp((n - 0.2) / 0.8, 0, 1)
    lampHeadMat.emissiveIntensity = n * 2.4
    lampGlows.forEach(m => { m.opacity = n * 0.55 })
    bungGlass.emissiveIntensity = n * 1.5
    reefMats.forEach(m => m.color.setScalar(lerp(1, 0.2, n)))
    gullMats.forEach(m => { m.opacity = 1 - n })
    cloudMats.forEach(m => {
      m.opacity = lerp(0.95, 0.22, n)
      m.color.setRGB(lerp(1, 0.55, n), lerp(1, 0.62, n), lerp(1, 0.82, n))
    })
    panelMeshes.forEach(p => {
      const m = p.material as TT.MeshBasicMaterial
      m.color.setScalar(lerp(1, 0.72, n))
    })
  }
  applyEnv(night)

  // ── Segarkan panel (kartu santri, papan, label) ──
  const refreshPanels = (caret: boolean) => {
    const f = S.form
    const act = S.activeField
    const lang = S.isEn ? 'en' : 'id'
    const cardKey = [
      lang, f.nama_lengkap, f.nik, f.nisn, f.tempat_lahir, f.tanggal_lahir, f.jenis_kelamin,
      act && FIELD_STEP[act] === 1 ? act : '', act && FIELD_STEP[act] === 1 ? caret : '',
    ].join('|')
    redraw(idPanel, cardKey, (g, w, h) => drawIdCard(g, w, h, f, act && FIELD_STEP[act] === 1 ? act : null, caret, S.isEn))
    redraw(checkPanel, `${lang}|${S.success}|${S.comp[1]}${S.comp[2]}${S.comp[3]}${S.comp[4]}`, (g, w, h) =>
      drawChecklist(g, w, h, S.comp, S.success, S.isEn))
    redraw(schoolSign, lang, (g, w, h) => drawSign(g, w, h, S.isEn ? 'SCHOOL' : 'SMP/MTs', '#0f6b4a', '#ffffff'))
    redraw(ppdbSign, 'ppdb', (g, w, h) => drawSign(g, w, h, 'PPDB', '#0b6f6b', '#ffffff'))
    tagSchool.setText(tr(f.asal_sekolah, 24))
    tagCity.setText(tr(f.alamat_kota, 22))
    tagFather.setText(tr(f.nama_ayah, 14))
    tagMother.setText(tr(f.nama_ibu, 14))
    tagMe.setText(S.step === 1 || S.step === 5 ? '' : tr(f.nama_lengkap, 16))
  }
  refreshPanels(true)

  // ── Mulai berjalan ──
  const startWalk = (toX: number, dur: number) => {
    walk.from = charX
    walk.to = toX
    walk.dir = toX >= charX ? 1 : -1
    walk.elapsed = 0
    walk.dur = reduceMotion ? 0.05 : Math.max(dur, 0.2)
    walk.active = Math.abs(toX - charX) > 0.01
  }

  // ── Satu langkah waktu ──
  const tick = (dt: number) => {
    time += dt
    waterU.uTime.value = reduceMotion ? 0 : time
    windU.value = reduceMotion ? 0 : time

    if (walk.active) {
      walk.elapsed += dt
      const k = clamp(walk.elapsed / walk.dur, 0, 1)
      charX = lerp(walk.from, walk.to, easeInOut(k))
      phase += dt * 9.5
      if (k >= 1) {
        walk.active = false
        charX = walk.to
        idleClock = 0
        if (!S.success && MESSAGES[S.step]) sayAs('student', MESSAGES[S.step].title[S.isEn ? 'en' : 'id'], 3)
      }
    } else {
      idleClock += dt
    }

    // pose karakter utama
    const typing = time < typingUntil
    let pose: RigPose = S.pose
    if (S.success) pose = 'cheer'
    else if (walk.active) pose = 'walk'
    else if (typing || S.loading) pose = 'write'
    else if (pose === 'walk') pose = 'hold'
    if (!student.poke && time < boostUntil.student) pose = 'cheer'
    student.setProps(pose === 'write', pose === 'write' || pose === 'hold')
    const targetFace = walk.active ? (walk.dir === 1 ? Math.PI / 2 : -Math.PI / 2) : S.success ? 0 : 0.45
    faceY = damp(faceY, targetFace, 9, dt)
    student.root.position.set(charX, SIDEWALK_H, Z_WALK)
    student.root.rotation.y = faceY
    // pandangan mengikuti kursor / sentuhan terakhir
    if (student.look) {
      let lx = 0
      let ly = 0
      if (time - pointer.last < 4) {
        wpos.copy(student.root.position).project(camera)
        const sx = (wpos.x * 0.5 + 0.5) * viewW
        const sy = (-wpos.y * 0.5 + 0.5) * viewH
        lx = (pointer.x - sx) / (viewW * 0.45)
        ly = -(pointer.y - sy + 70) / (viewH * 0.45)
      }
      student.look(lx, ly)
    }
    student.face?.(camera)
    student.update(dt, time, pose, phase, night)

    // orang tua melambai
    const parentPose = (k: 'father' | 'mother'): RigPose =>
      time < boostUntil[k] ? 'cheer' : S.step === 4 || S.success ? (k === 'father' ? 'wave' : 'waveB') : 'hold'
    father.update(dt, time, parentPose('father'), 0, night)
    mother.update(dt, time, parentPose('mother'), 0, night)
    hearts.forEach(h => {
      const p = (time * 0.35 + h.off) % 1
      h.sp.position.set(h.x, 4.2 + p * 2.8, 4.4)
      ;(h.sp.material as TT.SpriteMaterial).opacity = (Math.sin(p * Math.PI) * 0.95) * (S.step === 4 || S.success ? 1 : 0.0)
    })

    // label di atas kepala
    tagMe.sprite.position.set(charX, SIDEWALK_H + 3.55, Z_WALK)

    // gelembung ucapan mengikuti pembicaranya
    if (bubble.sprite.visible) {
      actors[bubbleOwner].root.getWorldPosition(wpos)
      bubble.sprite.position.set(wpos.x, wpos.y + (bubbleOwner === 'student' ? 4.05 : 5.15), wpos.z)
      bubble.update(time)
    }

    // pin berayun
    if (pinGroup) {
      const pp = pinGroup as TT.Group
      pp.position.y = 7.2 + Math.sin(time * 2.4) * 0.3
      pp.rotation.y = time * 0.9
    }

    // bendera, awan, perahu, camar
    flags.forEach(f => f.update(time))
    if (!reduceMotion) {
      clouds.forEach(c => {
        c.sp.position.x = -900 + wrapMod(c.base + 900 + time * c.speed * 3, 1800)
      })
      bobbers.forEach(b => {
        b.g.position.y = b.y + Math.sin(time * 1.3 + b.ph) * 0.05 * b.amp
        b.g.rotation.z = Math.sin(time * 1.1 + b.ph) * 0.03
        b.g.rotation.x = Math.cos(time * 0.9 + b.ph) * 0.02
      })
    }
    gulls.forEach(gl => {
      const a = time * gl.sp0 + gl.ph
      gl.sp.position.set(camX + gl.ox + Math.cos(a) * gl.r, gl.y + Math.sin(a * 1.7) * 2, gl.oz + Math.sin(a) * gl.r * 0.6)
      const flap = reduceMotion ? 1 : 0.5 + 0.5 * Math.abs(Math.sin(time * 5 + gl.ph * 3))
      gl.sp.scale.set(3.6, 1.8 * flap + 0.3, 1)
    })

    // jendela menyala
    winSlots.forEach(w => {
      const base = night * 0.5
      const target = w.lit() ? lerp(0.95, 1.6, night) : base
      w.v = damp(w.v, target, 6, dt)
      w.mat.emissiveIntensity = w.v
    })
    officeLights.forEach((b, i) => {
      const m = b.material as TT.MeshStandardMaterial
      const target = S.success ? 1.6 + Math.sin(time * 6 + i) * 0.9 : 0
      m.emissiveIntensity = damp(m.emissiveIntensity, target, 8, dt)
    })

    // mobil: bergerak di dunia, dibungkus di sekitar kamera
    const L = 96
    cars.forEach(c => {
      const wx = c.x0 + c.dir * c.speed * (reduceMotion ? 0 : time)
      c.g.position.x = camX + wrapMod(wx - camX + L / 2, L) - L / 2
    })

    // konfeti
    confetti.visible = S.success
    if (S.success) {
      for (let i = 0; i < CONF; i++) {
        const d = confData[i]
        const y = 17 - wrapMod(time * d.sp + d.off, 18)
        dummy.position.set(camX + d.ox + Math.sin(time * 1.3 + d.sw) * 0.8, y, d.oz)
        dummy.rotation.set(time * d.rs + d.rot, time * d.rs * 0.7, d.rot)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        confetti.setMatrixAt(i, dummy.matrix)
      }
      confetti.instanceMatrix.needsUpdate = true
    }

    // siang / malam
    const nTarget = S.isDark ? 1 : 0
    if (Math.abs(night - nTarget) > 0.002) {
      night = damp(night, nTarget, 3, dt)
      applyEnv(night)
    }

    // label & kartu (tiap 0.25 dt)
    if (time - lastTick > 0.25) {
      lastTick = time
      refreshPanels(Math.floor(time * 2) % 2 === 0)
    }

    // ── Kamera sinematik ──
    camX = damp(camX, charX, walk.active ? 3.4 : 2.2, dt)
    let want = 0
    if (viewMode === 'top') want = 1
    else if (viewMode === 'side') want = 0
    else want = !walk.active && Math.floor(idleClock / 5.5) % 2 === 1 ? 1 : 0
    blend = damp(blend, want, 1.9, dt)
    yaw = damp(yaw, yawTarget, pinned ? 14 : 3, dt)

    const e = easeInOut(clamp(blend, 0, 1))
    camLook.set(
      camX + lerp(SIDE_POSE.look[0], TOP_POSE.look[0], e),
      lerp(SIDE_POSE.look[1], TOP_POSE.look[1], e),
      lerp(SIDE_POSE.look[2], TOP_POSE.look[2], e),
    )
    camPos.set(
      camX + lerp(SIDE_POSE.pos[0], TOP_POSE.pos[0], e),
      lerp(SIDE_POSE.pos[1], TOP_POSE.pos[1], e),
      lerp(SIDE_POSE.pos[2], TOP_POSE.pos[2], e),
    )
    tmpA.copy(camPos).sub(camLook)
    const cs = Math.cos(yaw)
    const sn = Math.sin(yaw)
    tmpB.set(tmpA.x * cs + tmpA.z * sn, tmpA.y, -tmpA.x * sn + tmpA.z * cs)
    camera.position.copy(camLook).add(tmpB)
    if (!reduceMotion) {
      camera.position.x += Math.sin(time * 0.35) * 0.18
      camera.position.y += Math.sin(time * 0.27) * 0.08
    }
    camera.lookAt(camLook)

    // matahari / bayangan mengikuti kamera
    sun.position.set(camX + 24, 44, 30)
    sun.target.position.set(camX, 0, -6)
    sun.target.updateMatrixWorld()
    sky.position.copy(camera.position)
    stars.position.copy(camera.position)
  }

  // ── Loop render ──
  let raf = 0
  let last = 0
  let running = false
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
    last = now
    tick(dt)
    renderer.render(scene, camera)
  }
  const setRunning = (r: boolean) => {
    if (r && !running) {
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    } else if (!r && running) {
      running = false
      cancelAnimationFrame(raf)
    }
  }

  const onLost = (e: Event) => {
    e.preventDefault()
    setRunning(false)
  }
  canvas.addEventListener('webglcontextlost', onLost)

  // satu frame awal agar langsung tampil
  tick(0.016)
  renderer.render(scene, camera)

  return {
    setState(s: SceneState) {
      const prev = S
      S = s
      if (s.walkId !== walkIdSeen) {
        walkIdSeen = s.walkId
        startWalk(stopX(s.step), s.walkDur)
      }
      if (s.success && !prev.success) sayAs('student', `${MSG_SUCCESS.title[s.isEn ? 'en' : 'id']} 🎉`, 4.5)
      if (s.activeField && s.activeField !== prev.activeField) typingUntil = time + 1.1
      if (s.pose === 'write') typingUntil = Math.max(typingUntil, time + 1.1)
      refreshPanels(true)
    },
    setView(v: ViewMode) {
      viewMode = v
      idleClock = 0
    },
    setRunning,
    dispose() {
      setRunning(false)
      ro?.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      const disposed = new Set<unknown>()
      scene.traverse(o => {
        const m = o as TT.Mesh
        if (m.geometry && !disposed.has(m.geometry)) {
          disposed.add(m.geometry)
          m.geometry.dispose()
        }
        const mat = m.material as TT.Material | TT.Material[] | undefined
        const list = Array.isArray(mat) ? mat : mat ? [mat] : []
        list.forEach(mm => {
          if (disposed.has(mm)) return
          disposed.add(mm)
          const anyMat = mm as TT.Material & { map?: TT.Texture | null }
          if (anyMat.map && !disposed.has(anyMat.map)) {
            disposed.add(anyMat.map)
            anyMat.map.dispose()
          }
          mm.dispose()
        })
      })
      ;[idPanel, checkPanel, schoolSign, ppdbSign].forEach(p => p.tex.dispose())
      ;[tPlaster, tTile, tWood, tThatch, coneThatch, detailTex, cloudTex, reefTex, gullTex, glowTex].forEach(t => t.dispose())
      envDay.dispose()
      envNight.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      if (canvas.parentElement === host) host.removeChild(canvas)
    },
  }
}


// ══════════════════════════════════════════════════════════════════════════════
//  Komponen React
// ══════════════════════════════════════════════════════════════════════════════
const MK_CSS = `
.mk-root { -webkit-tap-highlight-color: transparent; }
@keyframes mk-dot { 0%,80%,100% { opacity: .25; } 40% { opacity: 1; } }
@keyframes mk-pop { from { opacity: 0; transform: translateY(-6px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes mk-shimmer { 0% { background-position: -240px 0; } 100% { background-position: 240px 0; } }
.mk-btn { appearance: none; border: 0; cursor: pointer; font: inherit; line-height: 1; }
.mk-btn:focus-visible { outline: 2px solid #4ADE98; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .mk-root * { animation: none !important; transition: none !important; } }
`

const VIEW_ORDER: ViewMode[] = ['auto', 'side', 'top']

// Penyebab kegagalan 3D: dibedakan supaya pesan di layar menunjuk langkah perbaikan yang tepat
type FailInfo = { kind: 'module' | 'webgl' | 'other'; detail: string }

function classifyError(err: unknown): FailInfo {
  const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err)
  const low = detail.toLowerCase()
  if (
    low.includes('cannot find module') ||
    low.includes("can't resolve") ||
    low.includes('failed to fetch dynamically imported') ||
    low.includes('loading chunk') ||
    low.includes('importing a module script failed')
  ) return { kind: 'module', detail }
  if (low.includes('webgl') || low.includes('context')) return { kind: 'webgl', detail }
  return { kind: 'other', detail }
}

function failMessage(kind: FailInfo['kind'], isEn: boolean): string {
  if (kind === 'module')
    return isEn
      ? 'The "three" package could not be loaded. Run "npm i three", then restart the dev server (npm run dev).'
      : 'Paket "three" belum bisa dimuat. Jalankan "npm i three", lalu restart server dev (npm run dev).'
  if (kind === 'webgl')
    return isEn
      ? 'WebGL is unavailable. Turn on hardware acceleration in the browser settings, then reload.'
      : 'WebGL tidak tersedia. Aktifkan "akselerasi perangkat keras" di pengaturan browser, lalu muat ulang.'
  return isEn
    ? 'The 3D view failed to start. You can still fill in the form below.'
    : 'Tampilan 3D gagal dimulai. Anda tetap bisa mengisi formulir di bawah.'
}

export default function RegistrationMascot({
  step,
  success = false,
  loading = false,
  isDark = false,
  isEn = false,
  form,
  lastField = null,
  typeTick = 0,
  defaultView = 'auto',
}: Props) {
  const f: MascotForm = form ?? {}
  const safeStep = Math.min(Math.max(step, 1), 5)

  // ── Perjalanan: logika yang sama seperti sebelumnya ──────────────────────────
  const [shown, setShown] = useState(safeStep)
  const [walking, setWalking] = useState(false)
  const [dur, setDur] = useState(0)
  const [walkId, setWalkId] = useState(0)
  const [prevStep, setPrevStep] = useState(safeStep)

  // Reaksi terhadap perubahan prop `step` dilakukan SAAT RENDER (pola resmi React
  // "adjusting state when a prop changes"), bukan di dalam useEffect.
  if (safeStep !== prevStep) {
    const hops = Math.abs(safeStep - prevStep)
    setPrevStep(safeStep)
    setShown(safeStep)
    setDur(Math.min(2.8 + (hops - 1) * 0.9, 6))
    setWalking(true)
    setWalkId(n => n + 1)
  }

  useEffect(() => {
    if (!walking) return
    const tm = setTimeout(() => setWalking(false), dur * 1000 + 60)
    return () => clearTimeout(tm)
  }, [walking, walkId, dur])

  // ── Mengetik: karakter menulis sebentar setiap ada perubahan isian ───────────
  const [typing, setTyping] = useState(false)
  const [prevTick, setPrevTick] = useState(typeTick)

  if (typeTick !== prevTick) {
    setPrevTick(typeTick)
    setTyping(true)
  }

  useEffect(() => {
    if (!typing) return
    const tm = setTimeout(() => setTyping(false), 1100)
    return () => clearTimeout(tm)
  }, [typing, typeTick])

  const activeField =
    lastField && FIELD_STEP[lastField] === safeStep && !walking && !success ? lastField : null

  const comp: Record<number, boolean> = {
    1: has(f.nama_lengkap, f.nik, f.nisn, f.tempat_lahir, f.tanggal_lahir),
    2: has(f.asal_sekolah, f.npsn),
    3: has(f.alamat, f.alamat_kota, f.alamat_kecamatan, f.alamat_rt_rw, f.no_hp),
    4: has(f.nama_ayah, f.nama_ibu, f.pekerjaan_ayah, f.pekerjaan_ibu, f.no_hp_ortu),
  }

  const lang = isEn ? 'en' : 'id'
  const msg = success
    ? MSG_SUCCESS
    : loading
      ? MSG_LOADING
      : walking
        ? WALK_MESSAGES[shown]
        : MESSAGES[safeStep]

  const poseKey: PoseKey = success
    ? 'cheer'
    : walking
      ? 'walk'
      : typing || loading
        ? 'write'
        : safeStep <= 2
          ? 'hold'
          : safeStep === 3
            ? 'point'
            : 'wave'

  const scene: SceneState = {
    step: shown,
    walkId,
    walkDur: dur || 2.4,
    pose: poseKey,
    success,
    loading,
    isDark,
    isEn,
    form: f,
    activeField,
    comp,
  }

  // ── Dunia 3D ─────────────────────────────────────────────────────────────────
  const hostRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<World | null>(null)
  const sceneRef = useRef<SceneState>(scene)
  const viewRef = useRef<ViewMode>(defaultView)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState<FailInfo | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [view, setView] = useState<ViewMode>(defaultView)

  // simpan keadaan terbaru & kirim ke dunia 3D setiap render (dunia hanya memproses selisihnya)
  useEffect(() => {
    sceneRef.current = scene
    worldRef.current?.setState(scene)
  })

  useEffect(() => {
    let cancelled = false
    let world: World | null = null
    let io: IntersectionObserver | null = null
    let onVis: (() => void) | null = null

    const boot = async () => {
      try {
        const T = await import('three')
        const host = hostRef.current
        if (cancelled || !host) return
        world = createWorld(T, host, sceneRef.current, viewRef.current)
        worldRef.current = world

        let inView = true
        const sync = () => world?.setRunning(inView && !document.hidden)
        if (typeof IntersectionObserver !== 'undefined') {
          io = new IntersectionObserver(entries => {
            inView = entries.some(en => en.isIntersecting)
            sync()
          }, { threshold: 0.01 })
          io.observe(host)
        }
        onVis = sync
        document.addEventListener('visibilitychange', onVis)
        sync()
        setReady(true)
      } catch (err) {
        // tampilkan penyebab sebenarnya (juga di console browser) agar mudah didiagnosis
        console.error('[RegistrationMascot] gagal memulai 3D:', err)
        hostRef.current?.replaceChildren()
        if (!cancelled) setFailed(classifyError(err))
      }
    }
    boot()

    return () => {
      cancelled = true
      io?.disconnect()
      if (onVis) document.removeEventListener('visibilitychange', onVis)
      world?.dispose()
      worldRef.current = null
    }
  }, [attempt])

  const chooseView = (v: ViewMode) => {
    viewRef.current = v
    setView(v)
    worldRef.current?.setView(v)
  }

  const hud = {
    bg: isDark ? 'rgba(12,20,16,.62)' : 'rgba(255,255,255,.74)',
    border: isDark ? 'rgba(255,255,255,.14)' : 'rgba(15,60,40,.12)',
    text: isDark ? '#CFE0D6' : '#1B2E25',
  }

  return (
    <div
      className="mk-root"
      style={{ overflow: 'hidden' }}
    >
      <style>{MK_CSS}</style>

      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 350,
          background: isDark
            ? 'linear-gradient(#10254a 0%, #223f68 40%, #0b2a4a 40%, #0d3f5c 62%, #14281d 62%, #14281d 100%)'
            : 'linear-gradient(#2f7fd6 0%, #bfe3f4 40%, #38c9c9 40%, #7fe0d0 62%, #8cc86a 62%, #7fc06b 100%)',
          overflow: 'hidden',
        }}
      >
        {/* kanvas WebGL ditempel ke elemen ini */}
        <div ref={hostRef} role="img" aria-label={isEn ? '3D registration journey map' : 'Peta 3D perjalanan pendaftaran'} style={{ position: 'absolute', inset: 0 }} />

        {!ready && !failed && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.35) 50%, rgba(255,255,255,0) 100%)',
              backgroundSize: '240px 100%',
              backgroundRepeat: 'no-repeat',
              animation: 'mk-shimmer 1.2s linear infinite',
            }}
          />
        )}

        {failed && (
          <div
            role="alert"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: 20,
              textAlign: 'center',
              color: isDark ? '#EEF5F1' : '#14231C',
              background: isDark ? 'rgba(12,20,16,.62)' : 'rgba(255,255,255,.66)',
            }}
          >
            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, lineHeight: 1.5, maxWidth: 300 }}>
              {failMessage(failed.kind, isEn)}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: 10.5,
                lineHeight: 1.4,
                maxWidth: 300,
                opacity: 0.75,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                wordBreak: 'break-word',
              }}
            >
              {failed.detail.slice(0, 160)}
            </p>
            <button
              type="button"
              className="mk-btn"
              onClick={() => {
                setFailed(null)
                setReady(false)
                setAttempt(n => n + 1)
              }}
              style={{ padding: '8px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: '#0F6B4A', color: '#FFFFFF' }}
            >
              {isEn ? 'Try again' : 'Coba lagi'}
            </button>
          </div>
        )}

        {/* pemilih sudut kamera */}
        {/* ── Lapisan sinematik + kontrol melayang ── */}
        <>
            {/* vinyet halus + gradasi atas/bawah agar menyatu dengan header & kartu */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                background: [
                  'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 58%, rgba(8,24,16,.30) 100%)',
                  'linear-gradient(to bottom, rgba(255,255,255,.10) 0%, rgba(255,255,255,0) 14%)',
                  'linear-gradient(to top, rgba(8,24,16,.30) 0%, rgba(8,24,16,0) 26%)',
                ].join(','),
              }}
            />

            {/* chip lokasi langkah saat ini */}
            {ready && (
              <div
                key={`loc-${safeStep}`}
                style={{
                  position: 'absolute',
                  left: 14,
                  top: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 13px 7px 8px',
                  borderRadius: 999,
                  background: hud.bg,
                  border: `1px solid ${hud.border}`,
                  boxShadow: '0 6px 18px rgba(0,0,0,.18)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  animation: 'mk-pop .35s ease both',
                  maxWidth: 'calc(100% - 100px)',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 24,
                    height: 24,
                    minWidth: 24,
                    borderRadius: '50%',
                    background: success ? '#16A36A' : '#0F6B4A',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s-7-6.1-7-11a7 7 0 1 1 14 0c0 4.9-7 11-7 11Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 800, color: hud.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {LOC_LABEL[safeStep][lang]}
                  {(loading || walking) && !success && (
                    <span aria-hidden="true">
                      {[0, 1, 2].map(i => (
                        <span key={i} style={{ animation: 'mk-dot 1.2s infinite', animationDelay: `${i * 0.2}s` }}>.</span>
                      ))}
                    </span>
                  )}
                </span>
              </div>
            )}

            {/* tombol ganti sudut kamera (siklus: Otomatis → Samping → Atas) */}
            {ready && (
              <div
                style={{
                  position: 'absolute',
                  right: 14,
                  bottom: 46,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    padding: '5px 10px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    color: hud.text,
                    background: hud.bg,
                    border: `1px solid ${hud.border}`,
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                  }}
                >
                  {VIEW_LABEL[view][lang]}
                </span>
                <button
                  type="button"
                  className="mk-btn"
                  aria-label={`${isEn ? 'Camera angle' : 'Sudut kamera'}: ${VIEW_LABEL[view][lang]}`}
                  onClick={() => chooseView(VIEW_ORDER[(VIEW_ORDER.indexOf(view) + 1) % VIEW_ORDER.length])}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: hud.bg,
                    color: isDark ? '#4ADE98' : '#0F6B4A',
                    border: `1px solid ${hud.border}`,
                    boxShadow: '0 6px 18px rgba(0,0,0,.2)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                  }}
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 11 21 3l-8 18-2.2-7.8L3 11Z" />
                  </svg>
                </button>
              </div>
            )}
        </>
      </div>

      {/* Teks status hanya untuk pembaca layar */}
      <div
        aria-live="polite"
        style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}
      >
        {msg.title[lang]}. {msg.text[lang]}
      </div>
    </div>
  )
}