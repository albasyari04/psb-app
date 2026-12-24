'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import type { CSSProperties, ReactElement, ReactNode, MouseEvent as ReactMouseEvent } from 'react'
import Image from 'next/image'
import Link  from 'next/link'
import styles from './dashboard.module.css'
import { useSettings } from '@/contexts/SettingsContext'

/* ════════════════════════════════════════════════════════════════
   TYPES
   ════════════════════════════════════════════════════════════════ */
interface Props {
  fullName      : string
  avatarInitial : string
  avatarUrl     : string | null
}

interface JadwalItem {
  id               : string
  label            : string
  tanggal          : string
  tanggal_mulai    : string | null
  tanggal_selesai  : string | null
  status           : string
  warna            : string
  urutan?          : number
}

interface PembayaranItem {
  id     : string
  judul  : string
  jumlah : number
  status : 'lunas' | 'belum_lunas' | string
}

interface PembayaranData {
  total : number
  items : PembayaranItem[]
}

interface LaporanItem {
  id         : string
  judul      : string
  tipe       : 'bulanan' | 'tahunan' | 'khusus' | string
  deskripsi  : string | null
  file_url   : string | null
  created_at : string | null
}

interface Announcement {
  id           : string
  judul        : string
  tipe         : 'Penting' | 'Informasi' | 'Info' | 'Peringatan'
  konten       : string
  tanggal      : string
  lampiran_url : string | null
  lampiran_nama: string | null
  created_at   : string
}

interface PeraturanItem {
  id        : string
  judul     : string
  deskripsi : string
  kategori  : string
  tanggal   : string
  icon      : string
}

// ── Notifikasi ──────────────────────────────────────────────────
interface NotifItem {
  id         : string
  title      : string
  message    : string
  type       : string
  is_read    : boolean
  created_at : string | null
}

/* ════════════════════════════════════════════════════════════════
   CONSTANTS
   ════════════════════════════════════════════════════════════════ */
const HERO_SLIDES = [
  {
    eyebrow   : 'Rutinan Ahad Legi',
    titleBold : 'Ngaji Hikam,',
    titleLight: 'bersama K.H Thobroni Hanani',
    href      : '/siswa/galeri',
    image     : '/image/galeri/ngaji.jpeg',
  },
  {
    eyebrow   : 'Ziarah Wali Songo',
    titleBold : 'Sowan Ploso ',
    titleLight: 'K.H Nurul Huda \nDjazuli',
    href      : '/siswa/galeri',
    image     : '/image/galeri/Sowan ndalem kesepuhan K.H Nurul Huda Dzajuli.jpeg',
  },
  {
    eyebrow   : 'Masyayikh Ploso',
    titleBold : 'Halal Bihalal,',
    titleLight: 'Gus Kautsar & \nGus Fahim Ploso',
    href      : '/siswa/galeri',
    image     : '/image/galeri/ngaji1.jpeg',
  },
] as const

// Icon Pembayaran: tagihan.png (hitam, dijadikan putih lewat CSS .iconToWhite)
const PAY_ICON = '/icons/tagihan.png'

// Akses Cepat: icon baru (public/icons/*-santri.png) + warna tile bundar per menu.
// Pengumuman belum punya icon baru → tetap memakai icon lama.
const QUICK_ITEMS = [
  { href: '/siswa/jadwal',     labelKey: 'menu_jadwal',     subKey: 'menu_jadwal_sub',     icon: '/icons/jadwal-icon-santri.png', tint: '#DBEAFE' },
  { href: '/siswa/berkas',     labelKey: 'menu_berkas',     subKey: 'menu_berkas_sub',     icon: '/icons/berkas-icon-santri.png', tint: '#BFDBFE' },
  { href: '/siswa/pembayaran', labelKey: 'menu_pembayaran', subKey: 'menu_pembayaran_sub', icon: PAY_ICON,                 tint: '#A7F3D0' },
  { href: '/siswa/laporan',    labelKey: 'menu_laporan',    subKey: 'menu_laporan_sub',    icon: '/icons/laporan-santri.png',     tint: '#FDE68A' },
  { href: '/siswa/pengumuman', labelKey: 'menu_pengumuman', subKey: 'menu_pengumuman_sub', icon: '/icons/pengumuman.png',         tint: '#FBCFE8' },
  { href: '/siswa/chat',       labelKey: 'menu_chat',       subKey: 'menu_chat_sub',       icon: '/icons/chat-icon-santri.png',   tint: '#DDD6FE' },
] as const

const TIPE_CONFIG: Record<string, { pill: string }> = {
  Penting   : { pill: styles.pillPenting },
  Informasi : { pill: styles.pillInformasi },
  Info      : { pill: styles.pillInfo },
  Peringatan: { pill: styles.pillPeringatan },
}

const KATEGORI_PERATURAN_CONFIG: Record<string, string> = {
  'Tata Tertib': styles.pillInfo,
  'Larangan'   : styles.pillPeringatan,
  'Kewajiban'  : styles.pillPenting,
  'Informasi'  : styles.pillInformasi,
  'Sanksi'     : styles.pillDanger,
  'Aturan'     : styles.pillKetentuan,
  'Wali Santri': styles.pillEtika,
}

const LAPORAN_TIPE_CONFIG: Record<string, {
  labelKey: 'laporan_tipe_bulanan' | 'laporan_tipe_tahunan' | 'laporan_tipe_khusus'
  badge: string
}> = {
  bulanan: { labelKey: 'laporan_tipe_bulanan', badge: styles.laporanBadgeBulanan },
  tahunan: { labelKey: 'laporan_tipe_tahunan', badge: styles.laporanBadgeTahunan },
  khusus : { labelKey: 'laporan_tipe_khusus',  badge: styles.laporanBadgeKhusus },
}

// ── Notifikasi: ikon per jenis (ikon dari /public/icons) ───────────────────
const NOTIF_ICON_BELL       = '/icons/lonceng-icon.png'
const NOTIF_ICON_WALLET     = '/icons/wallet.png'
const NOTIF_ICON_LAPORAN    = '/icons/laporan-icon-santri.png'
const NOTIF_ICON_PENGUMUMAN = '/icons/pengumuman.png'

type NotifKind = 'transaksi' | 'laporan' | 'pengumuman' | 'chat' | 'jadwal' | 'pendaftaran' | 'info'

const NOTIF_TRANSAKSI_KEYWORDS = ['pembayaran', 'tagihan', 'transfer', 'spp', 'bayar']

/** Tentukan jenis notifikasi dari isi teks, lalu dari field type */
function getNotifKind(n: NotifItem): NotifKind {
  const text = `${n.title} ${n.message}`.toLowerCase()
  if (NOTIF_TRANSAKSI_KEYWORDS.some((kw) => text.includes(kw))) return 'transaksi'
  if (text.includes('pengumuman')) return 'pengumuman'
  if (text.includes('laporan'))    return 'laporan'
  if (n.type === 'chat' || n.type === 'jadwal' || n.type === 'pendaftaran') return n.type
  return 'info'
}

function renderNotifIcon(kind: NotifKind): ReactElement {
  switch (kind) {
    case 'transaksi':
      return <Image src={NOTIF_ICON_WALLET} alt="" width={64} height={64} draggable={false} className={`${styles.notifIconImg} ${styles.iconToWhite}`} />
    case 'laporan':
      return <Image src={NOTIF_ICON_LAPORAN} alt="" width={64} height={64} draggable={false} className={`${styles.notifIconImg} ${styles.notifIconImgLg}`} />
    case 'pengumuman':
      return <Image src={NOTIF_ICON_PENGUMUMAN} alt="" width={64} height={64} draggable={false} className={`${styles.notifIconImg} ${styles.iconToWhite}`} />
    case 'chat':        return <IconNotifChat />
    case 'jadwal':      return <IconNotifCalendar />
    case 'pendaftaran': return <IconNotifBell />
    default:            return <IconNotifInfo />
  }
}

/* ════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════ */
function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n)
}
function formatTanggalShort(iso: string): string {
  try { return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) }
  catch { return iso }
}
function formatTanggalRange(start: string, end: string | null): string {
  if (!end || end === start) return formatTanggalShort(start)
  return `${formatTanggalShort(start)} – ${formatTanggalShort(end)}`
}
function hexToRgba(hex: string, alpha: number): string {
  const fallback = `rgba(22, 163, 74, ${alpha})`
  if (!hex) return fallback
  const clean = hex.replace('#', '').trim()
  if (clean.length !== 3 && clean.length !== 6) return fallback
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const num  = parseInt(full, 16)
  if (Number.isNaN(num)) return fallback
  const r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + '…' : s
}
function timeAgo(iso: string | null): string {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const m    = Math.floor(diff / 60_000)
  if (m < 1)  return 'baru saja'
  if (m < 60) return `${m} menit lalu`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} jam lalu`
  return `${Math.floor(h / 24)} hari lalu`
}

/* ════════════════════════════════════════════════════════════════
   ICONS
   ════════════════════════════════════════════════════════════════ */
function IconCardSmall() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  )
}
function IconCheckSmall() {
  return (
    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}
function IconSettings() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

// ── IKON LONCENG ──────────────────────────────────────────────────────────
function IconBell() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}
function IconClose() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

/* ── Ikon kotak notifikasi (sesuai desain pop-up) ──────────────── */
function IconNotifChat() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}
function IconNotifCard() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  )
}
function IconNotifBell() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}
function IconNotifDoc() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="16" y2="17" />
    </svg>
  )
}
function IconNotifCalendar() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}
function IconNotifInfo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  )
}
function IconChevronRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

/* ════════════════════════════════════════════════════════════════
   NOTIFICATION BELL — ikon + dropdown panel
   ════════════════════════════════════════════════════════════════ */
function NotificationBell() {
  const [open,          setOpen         ] = useState(false)
  const [notifs,        setNotifs       ] = useState<NotifItem[]>([])
  const [unreadCount,   setUnreadCount  ] = useState(0)
  const [loading,       setLoading      ] = useState(true)
  const btnRef   = useRef<HTMLButtonElement>(null)

  /* Fetch notifikasi */
  const fetchNotifs = useCallback(async () => {
    try {
      const res  = await fetch('/api/notifications?limit=20')
      const json = await res.json()
      if (res.ok) {
        setNotifs(json.data ?? [])
        setUnreadCount(json.unreadCount ?? 0)
      }
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [])

  /* Mount + polling 30 detik */
  useEffect(() => {
    fetchNotifs()
    const id = setInterval(fetchNotifs, 30_000)
    return () => clearInterval(id)
  }, [fetchNotifs])

  /* Tutup panel saat klik backdrop (di luar panel) */
  const handleBackdropClick = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) setOpen(false)
  }, [])

  /* Tandai satu sudah dibaca */
  const markRead = useCallback(async (id: string) => {
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
    await fetch('/api/notifications', {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ id }),
    }).catch(() => { /* silent */ })
  }, [])

  /* Tandai semua sudah dibaca */
  const markAllRead = useCallback(async () => {
    setNotifs(prev => prev.map(n => ({ ...n, is_read: true })))
    setUnreadCount(0)
    await fetch('/api/notifications', {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ markAllRead: true }),
    }).catch(() => { /* silent */ })
  }, [])

  const handleOpen = () => {
    setOpen(o => !o)
    if (!open) fetchNotifs() // refresh saat buka
  }

  return (
    <div className={styles.notifWrap}>
      {/* ── Tombol lonceng ── */}
      <button
        ref={btnRef}
        type="button"
        className={styles.iconBtn}
        onClick={handleOpen}
        aria-label="Notifikasi"
        aria-expanded={open}
      >
        <IconBell />
        {unreadCount > 0 && (
          <span className={styles.notifBadge}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* ── Modal panel (overlay tengah, sesuai desain) ── */}
      {open && (
        <div
          className={styles.notifBackdrop}
          onClick={handleBackdropClick}
          role="dialog"
          aria-modal="true"
          aria-label="Panel Notifikasi"
        >
          <div className={styles.notifPanel}>
            {/* Header */}
            <div className={styles.notifPanelHeader}>
              <div className={styles.notifPanelHeaderLeft}>
                <span className={styles.notifPanelIconWrap}>
                  <Image src={NOTIF_ICON_BELL} alt="" width={64} height={64} draggable={false} className={styles.notifPanelIconImg} />
                  {unreadCount > 0 && <span className={styles.notifPanelIconDot} aria-hidden />}
                </span>
                <div className={styles.notifPanelHeaderText}>
                  <span className={styles.notifPanelTitle}>Notifikasi</span>
                  {unreadCount > 0 && (
                    <span className={styles.notifPanelSubtitle}>
                      {unreadCount} belum dibaca
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className={styles.notifCloseBtn}
                onClick={() => setOpen(false)}
                aria-label="Tutup panel notifikasi"
              >
                <IconClose />
              </button>
            </div>

            {/* Tandai semua dibaca (baris terpisah, tampil hanya jika ada yg belum dibaca) */}
            {unreadCount > 0 && (
              <div className={styles.notifMarkAllRow}>
                <button type="button" className={styles.notifMarkAllBtn} onClick={markAllRead}>
                  Tandai semua dibaca
                </button>
              </div>
            )}

            {/* Body */}
            <div className={styles.notifList}>
              {loading ? (
                <div className={styles.notifEmpty}>
                  <div className={styles.miniSkeleton} style={{ padding: '0.5rem 1rem' }}>
                    {[1, 2, 3].map(i => <div key={i} className={styles.skelBar} style={{ width: `${60 + i * 10}%` }} />)}
                  </div>
                </div>
              ) : notifs.length === 0 ? (
                <div className={styles.notifEmpty}>
                  <span style={{ fontSize: '1.8rem' }}>🔔</span>
                  <p className={styles.notifEmptyText}>Belum ada notifikasi</p>
                </div>
              ) : (
                notifs.map(n => {
                  const kind = getNotifKind(n)
                  return (
                    <button
                      key={n.id}
                      type="button"
                      className={`${styles.notifItem} ${!n.is_read ? styles.notifItemUnread : ''}`}
                      onClick={() => { if (!n.is_read) markRead(n.id) }}
                    >
                      <span className={styles.notifIcon}>
                        {renderNotifIcon(kind)}
                      </span>

                      <div className={styles.notifItemBody}>
                        <p className={styles.notifItemTitle}>{n.title}</p>
                        <p className={styles.notifItemMsg}>{n.message}</p>
                      </div>

                      <div className={styles.notifItemMeta}>
                        <span className={styles.notifItemTime}>{timeAgo(n.created_at)}</span>
                        {!n.is_read && <span className={styles.notifUnreadDot} aria-label="Belum dibaca" />}
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {/* Footer */}
            <div className={styles.notifPanelFooterWrap}>
              <Link href="/siswa/notifikasi" className={styles.notifPanelFooter} onClick={() => setOpen(false)}>
                Lihat semua notifikasi <IconChevronRight />
              </Link>

              <Link href="/siswa/pengaturan/notifikasi" className={styles.notifSettingsRow} onClick={() => setOpen(false)}>
                <span className={styles.notifSettingsIconWrap}>
                  <IconSettings />
                </span>
                <div className={styles.notifSettingsText}>
                  <span className={styles.notifSettingsTitle}>Pengaturan Notifikasi</span>
                  <span className={styles.notifSettingsSub}>Kelola preferensi dan pengingat kamu</span>
                </div>
                <span className={styles.notifSettingsChevron}><IconChevronRight /></span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   HERO BANNER — carousel dengan auto-rotate
   ════════════════════════════════════════════════════════════════ */
function HeroBanner() {
  const { t } = useSettings()
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % HERO_SLIDES.length), 6000)
    return () => clearInterval(id)
  }, [])

  const slide = HERO_SLIDES[index]

  return (
    <div className={styles.heroBannerWrap}>
      <div className={styles.heroBannerContent}>
        <div>
          <span className={styles.heroBannerEyebrow}>{slide.eyebrow}</span>
          <h2 className={styles.heroBannerTitle}>
            <span className={styles.heroTitleBold}>{slide.titleBold}</span>
            <span className={styles.heroTitleLight}>{slide.titleLight}</span>
          </h2>
        </div>
        <Link href={slide.href} className={styles.heroBannerBtn}>
          {t('dashboard_hero_cta')}
          <span className={styles.heroBannerBtnIcon} aria-hidden>→</span>
        </Link>
      </div>
      <div className={styles.heroBannerImageWrap}>
        <Image src={slide.image} alt={slide.eyebrow} fill className={styles.heroBannerImg} priority key={index} />
      </div>
      <div className={styles.heroBannerDots}>
        {HERO_SLIDES.map((_, i) => (
          <button key={i} type="button" aria-label={`Slide ${i + 1}`}
            className={`${styles.heroBannerDot} ${i === index ? styles.heroBannerDotActive : ''}`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   JADWAL TERDEKAT
   ════════════════════════════════════════════════════════════════ */
// Icon header kartu ringkasan — gaya sama persis dengan Akses Cepat
function MiniIcon({ src, tint }: { src: string; tint: string }) {
  return (
    <div className={styles.miniCardIconTile} style={{ '--tile': tint } as CSSProperties}>
      <Image src={src} alt="" width={52} height={52} sizes="24px" draggable={false} className={`${styles.miniCardIconImg} ${src === PAY_ICON ? styles.iconToWhite : ''}`} />
    </div>
  )
}

function JadwalHariIniCard({ items, loading }: { items: JadwalItem[]; loading: boolean }) {
  const { t } = useSettings()
  return (
    <div className={styles.miniCard}>
      <div className={styles.miniCardHeader}>
        <MiniIcon src="/icons/jadwal-icon-santri.png" tint="#DBEAFE" />
        <div className={styles.miniCardHeadText}>
          <p className={styles.miniCardTitle}>{t('dashboard_jadwal_title')}</p>
          <Link href="/siswa/jadwal" className={styles.miniCardLink}>{t('dashboard_jadwal_link')}</Link>
        </div>
      </div>
      {loading ? (
        <div className={styles.miniSkeleton}>
          {[1, 2, 3, 4].map(i => <div key={i} className={styles.skelBar} style={{ width: `${60 + i * 8}%` }} />)}
        </div>
      ) : items.length === 0 ? (
        <p className={styles.timelineEmpty}>{t('dashboard_jadwal_empty')}</p>
      ) : (
        <ol className={styles.timeline}>
          {items.map((it, idx) => (
            <li key={it.id ?? idx} className={styles.timelineItem}>
              <div className={styles.timelineDotCol}>
                <span className={styles.timelineDot} style={{ background: it.warna || undefined }} />
                {idx < items.length - 1 && <span className={styles.timelineLine} />}
              </div>
              <div className={styles.timelineContent}>
                <p className={styles.timelineLabel}>{it.label}</p>
                <span className={styles.timelineTime}>
                  {it.tanggal_mulai
                    ? formatTanggalRange(it.tanggal_mulai, it.tanggal_selesai)
                    : formatTanggalShort(it.tanggal)}
                </span>
                {it.status && (
                  <span className={styles.jadwalStatusBadge}
                    style={{ color: it.warna || 'var(--green)', background: hexToRgba(it.warna, 0.14) }}>
                    {it.status}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {!loading && (
        <Link href="/siswa/jadwal" className={`${styles.miniCardFooter} ${styles.miniCardFooterJadwal}`}>
          <IconNotifCalendar />
          <span>Lihat Kalender</span>
        </Link>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   PEMBAYARAN
   ════════════════════════════════════════════════════════════════ */
const PAY_PREVIEW_COUNT = 3

function PembayaranCard({ data, loading }: { data: PembayaranData; loading: boolean }) {
  const { t } = useSettings()
  const preview = data.items.slice(0, PAY_PREVIEW_COUNT)
  const sisa    = data.items.length - preview.length

  return (
    <div className={styles.miniCard}>
      <div className={styles.miniCardHeader}>
        <MiniIcon src={PAY_ICON} tint="#A7F3D0" />
        <div className={styles.miniCardHeadText}>
          <p className={styles.miniCardTitle}>{t('dashboard_payment_title')}</p>
          <Link href="/siswa/pembayaran" className={styles.miniCardLink}>{t('dashboard_payment_link')}</Link>
        </div>
      </div>

      {loading ? (
        <div className={styles.miniSkeleton}>
          {[1, 2, 3, 4].map(i => <div key={i} className={styles.skelBar} style={{ width: `${55 + i * 9}%` }} />)}
        </div>
      ) : (
        <>
          <p className={styles.payCaption}>{t('dashboard_payment_caption')}</p>
          <div className={styles.payAmountRow}>
            <span className={styles.payAmount}>Rp {formatRupiah(data.total)}</span>
            <div className={styles.payIconWrap}>
              <div className={styles.payIconBg}><IconCardSmall /></div>
              <div className={styles.payIconBadge}><IconCheckSmall /></div>
            </div>
          </div>
          <Link href="/siswa/pembayaran/bayar" className={styles.payBtn}>{t('dashboard_payment_cta')}</Link>

          {preview.length === 0 ? (
            <p className={styles.payEmpty}>{t('dashboard_payment_empty')}</p>
          ) : (
            <div className={styles.payList}>
              {preview.map(item => (
                <div key={item.id} className={styles.payItem}>
                  <div className={styles.payItemText}>
                    <p className={styles.payItemTitle}>{item.judul}</p>
                    <p className={styles.payItemAmount}>Rp {formatRupiah(item.jumlah)}</p>
                  </div>
                  <span className={`${styles.payBadge} ${item.status === 'lunas' ? styles.payBadgeLunas : styles.payBadgeBelumLunas}`}>
                    {item.status === 'lunas' ? t('dashboard_payment_lunas') : t('dashboard_payment_belum_lunas')}
                  </span>
                </div>
              ))}
              {sisa > 0 && <p className={styles.payMore}>+{sisa} tagihan lainnya</p>}
            </div>
          )}
        </>
      )}

      {!loading && (
        <Link href="/siswa/pembayaran" className={`${styles.miniCardFooter} ${styles.miniCardFooterPembayaran}`}>
          <IconNotifCard />
          <span>Riwayat Pembayaran</span>
        </Link>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   LAPORAN TERBARU
   ════════════════════════════════════════════════════════════════ */
function LaporanCard({ data, loading }: { data: LaporanItem[]; loading: boolean }) {
  const { t } = useSettings()
  return (
    <div className={styles.miniCard}>
      <div className={styles.miniCardHeader}>
        <MiniIcon src="/icons/laporan-santri.png" tint="#FDE68A" />
        <div className={styles.miniCardHeadText}>
          <p className={styles.miniCardTitle}>{t('dashboard_laporan_title')}</p>
          <Link href="/siswa/laporan" className={styles.miniCardLink}>{t('dashboard_laporan_link')}</Link>
        </div>
      </div>
      {loading ? (
        <div className={styles.miniSkeleton}>
          {[1, 2, 3].map(i => <div key={i} className={styles.skelBar} style={{ width: `${55 + i * 9}%` }} />)}
        </div>
      ) : data.length === 0 ? (
        <p className={styles.laporanMiniEmpty}>{t('dashboard_laporan_empty')}</p>
      ) : (
        <div className={styles.laporanMiniList}>
          {data.map(item => {
            const cfg = LAPORAN_TIPE_CONFIG[item.tipe] ?? { labelKey: 'laporan_tipe_khusus' as const, badge: styles.laporanBadgeKhusus }
            return (
              <Link key={item.id} href={`/siswa/laporan/${item.id}`} className={styles.laporanMiniItem}>
                <p className={styles.laporanMiniTitle}>{item.judul}</p>
                <div className={styles.laporanMiniMeta}>
                  <span className={styles.laporanMiniDate}>{item.created_at ? formatTanggalShort(item.created_at) : '-'}</span>
                  <span className={`${styles.laporanMiniBadge} ${cfg.badge}`}>{t(cfg.labelKey)}</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
      {!loading && (
        <Link href="/siswa/laporan" className={`${styles.miniCardFooter} ${styles.miniCardFooterLaporan}`}>
          <IconNotifDoc />
          <span>Lihat Laporan</span>
        </Link>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   PENGUMUMAN
   ════════════════════════════════════════════════════════════════ */
function isImageUrl(url: string) { return /\.(png|jpe?g|webp|gif)$/i.test(url) }

function AnnouncementCard({ item, onClick }: { item: Announcement; onClick: (a: Announcement) => void }) {
  const cfg = TIPE_CONFIG[item.tipe] ?? TIPE_CONFIG.Informasi
  const hasPhoto = !!item.lampiran_url && isImageUrl(item.lampiran_url)
  return (
    <button type="button" className={styles.annCard} onClick={() => onClick(item)} aria-label={`Buka pengumuman: ${item.judul}`}>
      <div
        className={`${styles.annThumb} ${!hasPhoto ? styles.annThumbTile : ''}`}
        style={!hasPhoto ? ({ '--tile': '#FBCFE8' } as CSSProperties) : undefined}
      >
        {hasPhoto
          ? <Image src={item.lampiran_url as string} alt="" fill sizes="46px" className={styles.annThumbImg} />
          : <Image src="/icons/pengumuman.png" alt="Pengumuman" fill sizes="46px" className={styles.annThumbIcon} />
        }
      </div>
      <div className={styles.annBody}>
        <div className={styles.annTopRow}>
          <p className={styles.annTitle}>{item.judul}</p>
          <span className={styles.annDate}>{formatTanggalShort(item.tanggal)}</span>
        </div>
        <p className={styles.annPreview}>{truncate(item.konten, 90)}</p>
        <div className={styles.annBadgeRow}>
          <span className={`${styles.annBadge} ${cfg.pill}`}>{item.tipe}</span>
        </div>
      </div>
    </button>
  )
}

function AnnouncementModal({ item, onClose }: { item: Announcement; onClose: () => void }) {
  const { t } = useSettings()
  const cfg   = TIPE_CONFIG[item.tipe] ?? TIPE_CONFIG.Informasi

  function handleBackdrop(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div className={styles.modalBackdrop} onClick={handleBackdrop} role="dialog" aria-modal="true">
      <div className={styles.modalSheet}>
        <div className={styles.modalHandle} />
        <div className={styles.modalHeader}>
          <span className={`${styles.annBadge} ${cfg.pill}`}>{item.tipe}</span>
          <button className={styles.modalClose} onClick={onClose} aria-label={t('dashboard_close')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <h2 className={styles.modalTitle}>{item.judul}</h2>
        <div className={styles.modalDateRow}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>{formatTanggalShort(item.tanggal)}</span>
        </div>
        <div className={styles.modalDivider} />
        <p className={styles.modalContent}>{item.konten}</p>
        {item.lampiran_url && (
          <a href={item.lampiran_url} target="_blank" rel="noopener noreferrer" className={styles.modalAttachment}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span>{item.lampiran_nama || t('dashboard_open_attachment')}</span>
            <span className={styles.modalAttachmentArrow}>↗</span>
          </a>
        )}
        <button className={styles.modalCloseBtn} onClick={onClose}>{t('dashboard_close')}</button>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   PERATURAN CARD
   ════════════════════════════════════════════════════════════════ */
function PeraturanCard({ item }: { item: PeraturanItem }) {
  const pillClass = KATEGORI_PERATURAN_CONFIG[item.kategori] ?? styles.pillInfo
  return (
    <Link href="/siswa/peraturan" className={styles.peraturanCard} aria-label={`Buka peraturan: ${item.judul}`}>
      <div className={styles.peraturanCardImage}>
        <div className={styles.peraturanCardImageInner}>
          <Image src={item.icon} alt={item.judul} fill className={styles.peraturanCardImageImg} />
        </div>
      </div>
      <div className={styles.peraturanCardBody}>
        <p className={styles.peraturanCardTitle}>{item.judul}</p>
        <p className={styles.peraturanCardPreview}>{truncate(item.deskripsi, 48)}</p>
        <div className={styles.peraturanCardFooter}>
          <span className={`${styles.peraturanCardBadge} ${pillClass}`}>{item.kategori}</span>
          <span className={styles.peraturanCardDate}>{formatTanggalShort(item.tanggal)}</span>
        </div>
      </div>
    </Link>
  )
}

/* ════════════════════════════════════════════════════════════════
   ACTIVITY CAROUSEL — kartu tengah + peek kiri/kanan + tombol geser
   ════════════════════════════════════════════════════════════════ */
function ActivityCarousel({ children, count }: { children: ReactNode; count: number }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [active,  setActive ] = useState(0)
  const [atStart, setAtStart] = useState(true)
  const [atEnd,   setAtEnd  ] = useState(false)
  const [moved,   setMoved  ] = useState(false)

  const update = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    if (max <= 0) {
      setAtStart(true); setAtEnd(true); setActive(0)
      return
    }
    const pos = el.scrollLeft
    setActive(Math.round((pos / max) * (count - 1)))
    setAtStart(pos <= 4)
    setAtEnd(pos >= max - 4)
    if (pos > 4) setMoved(true)
  }, [count])

  // Pantau perubahan ukuran elemen scroll. Callback observer dipanggil
  // dari luar effect (saat pertama diamati dan tiap ukuran berubah),
  // sehingga tidak ada setState yang dijalankan langsung di dalam effect.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const ro = new ResizeObserver(() => update())
    ro.observe(el)
    return () => ro.disconnect()
  }, [update])

  const scrollByCard = useCallback((dir: 1 | -1) => {
    const el = scrollRef.current
    if (!el) return
    const card = el.firstElementChild as HTMLElement | null
    const step = card ? card.offsetWidth + 12 : el.clientWidth * 0.8 // 12px = gap 0.75rem
    el.scrollBy({ left: dir * step, behavior: 'smooth' })
  }, [])

  return (
    <div className={styles.activityWrap}>
      <div ref={scrollRef} className={styles.activityScroll} onScroll={update}>
        {children}
      </div>

      {!atStart && (
        <>
          <div className={`${styles.activityFade} ${styles.activityFadeLeft}`} aria-hidden="true" />
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Geser ke kartu sebelumnya"
            className={`${styles.activityNav} ${styles.activityPrev}`}
          >
            <IconChevronRight />
          </button>
        </>
      )}

      {!atEnd && (
        <>
          <div className={`${styles.activityFade} ${styles.activityFadeRight}`} aria-hidden="true" />
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Geser ke kartu berikutnya"
            className={`${styles.activityNav} ${styles.activityNext} ${moved ? '' : styles.activityNextHint}`}
          >
            <IconChevronRight />
          </button>
        </>
      )}

      <div className={styles.activityDots} aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className={`${styles.activityDot} ${i === active ? styles.activityDotActive : ''}`}
          />
        ))}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════════════ */
export default function DashboardClient({ fullName, avatarInitial, avatarUrl }: Props) {
  const { t } = useSettings()
  const [jadwal,           setJadwal          ] = useState<JadwalItem[]>([])
  const [jadwalLoading,    setJadwalLoading   ] = useState(true)
  const [pembayaran,       setPembayaran      ] = useState<PembayaranData>({ total: 0, items: [] })
  const [pembayaranLoading,setPembayaranLoading] = useState(true)
  const [laporan,          setLaporan         ] = useState<LaporanItem[]>([])
  const [laporanLoading,   setLaporanLoading  ] = useState(true)
  const [announcements,    setAnnouncements   ] = useState<Announcement[]>([])
  const [annLoading,       setAnnLoading      ] = useState(true)
  const [selectedAnn,      setSelectedAnn     ] = useState<Announcement | null>(null)

  // ── Live avatar: fetch terbaru dari API agar sinkron setelah upload foto ──
  const { update: updateSession } = useSession()
  const [liveAvatarUrl, setLiveAvatarUrl] = useState<string | null>(avatarUrl)

  useEffect(() => {
    async function fetchAvatar() {
      try {
        const res  = await fetch('/api/siswa/profile')
        const json = await res.json()
        if (res.ok && json.profile?.avatar_url) {
          setLiveAvatarUrl(json.profile.avatar_url)
          // Sync ke session agar server component ikut ter-refresh
          await updateSession({ avatar_url: json.profile.avatar_url })
        }
      } catch (e) {
        console.error('Gagal sync avatar di dashboard:', e)
      }
    }
    fetchAvatar()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [peraturan] = useState<PeraturanItem[]>([
    { id: '1', judul: 'Etika',                          deskripsi: 'Menghormati dewan masyayikh, asatidz, kepengurusan dan sesama santri serta tamu.',           kategori: 'Tata Tertib', tanggal: '2026-06-15', icon: '/icons/etika-icon.png' },
    { id: '2', judul: 'Larangan Membawa HP',            deskripsi: 'Santri dilarang membawa alat elektronik tanpa izin pengurus.',                               kategori: 'Larangan',    tanggal: '2026-06-08', icon: '/icons/larangan membawa hp icon.png' },
    { id: '3', judul: 'Kewajiban Mengikuti Jamaah',     deskripsi: 'Seluruh santri wajib mengikuti sholat berjamaah dan kegiatan pondok.',                       kategori: 'Kewajiban',   tanggal: '2026-06-01', icon: '/icons/kewajiban jamaah icon.png' },
    { id: '4', judul: 'Sanksi Pelanggaran Berat',       deskripsi: 'Pelanggaran berat dikenai sanksi sesuai ketentuan pengurus pondok.',                         kategori: 'Sanksi',      tanggal: '2026-05-24', icon: '/icons/sanksi.png' },
    { id: '5', judul: 'Larangan Merokok',               deskripsi: 'Merokok hanya di perbolehkan bagi santri yang sudah ber umur 18 tahun.',                     kategori: 'Larangan',    tanggal: '2026-05-18', icon: '/icons/larangan-merokok-icon.png' },
    { id: '6', judul: 'Ketentuan',                      deskripsi: 'Ketentuan yang ada berlaku bagi semua santri Pondok Pesantren Al Istiqomah.',                kategori: 'Aturan',      tanggal: '2026-05-18', icon: '/icons/ketentuan-berlaku-icon.png' },
    { id: '7', judul: 'Etika Bertamu',                  deskripsi: 'Tamu wajib melapor ke kantor sebelum menemui putra nya.',                                    kategori: 'Wali Santri', tanggal: '2026-05-02', icon: '/icons/etika-bertamu-icon.png' },
  ])

  useEffect(() => {
    async function load() {
      try {
        const res  = await fetch('/api/siswa/jadwal')
        const json = await res.json()
        if (res.ok) {
          const mapped: JadwalItem[] = (json.data ?? []).slice(0, 5).map((row: Record<string, unknown>) => ({
            id             : row.id as string,
            label          : (row.label    ?? '') as string,
            tanggal        : (row.tanggal  ?? '') as string,
            tanggal_mulai  : (row.tanggal_mulai  ?? null) as string | null,
            tanggal_selesai: (row.tanggal_selesai ?? null) as string | null,
            status         : (row.status   ?? '') as string,
            warna          : (row.warna    ?? '#16a34a') as string,
            urutan         : row.urutan as number | undefined,
          }))
          setJadwal(mapped)
        }
      } catch (e) { console.error('Gagal memuat jadwal:', e) }
      finally      { setJadwalLoading(false) }
    }
    load()
  }, [])

  useEffect(() => {
    async function load() {
      try {
        const res  = await fetch('/api/siswa/pembayaran/ringkasan')
        const json = await res.json()
        if (res.ok) setPembayaran(json.data ?? { total: 0, items: [] })
      } catch (e) { console.error('Gagal memuat ringkasan pembayaran:', e) }
      finally      { setPembayaranLoading(false) }
    }
    load()
  }, [])

  useEffect(() => {
    async function load() {
      try {
        const res  = await fetch('/api/siswa/laporan/ringkasan')
        const json = await res.json()
        if (res.ok) setLaporan(json.data ?? [])
      } catch (e) { console.error('Gagal memuat ringkasan laporan:', e) }
      finally      { setLaporanLoading(false) }
    }
    load()
  }, [])

  useEffect(() => {
    async function load() {
      try {
        const res  = await fetch('/api/siswa/announcements?limit=3')
        const json = await res.json()
        if (res.ok) setAnnouncements(json.data ?? [])
      } catch (e) { console.error('Gagal memuat pengumuman:', e) }
      finally      { setAnnLoading(false) }
    }
    load()
  }, [])

  return (
    <div className={styles.shell}>

      {/* ══ TOP HEADER ══════════════════════════════════════════════════ */}
      <header className={styles.topHeader}>
        <div className={styles.topHeaderLeft}>
          <div className={styles.avatarWrap}>
            {liveAvatarUrl ? (
              <Image src={liveAvatarUrl} alt={fullName} width={52} height={52}
                className={styles.avatarImg} referrerPolicy="no-referrer" unoptimized />
            ) : (
              <span className={styles.avatarInitialText}>{avatarInitial}</span>
            )}
          </div>
          <div className={styles.greetWrap}>
            <p className={styles.greetText}>{t('dashboard_greeting')}</p>
            <h1 className={styles.greetName}>{fullName}</h1>
            <p className={styles.greetSchool}>{t('dashboard_school')}</p>
          </div>
        </div>

        {/* ── Kanan: lonceng + settings ── */}
        <div className={styles.topHeaderRight}>
          {/* ✅ NOTIF: tombol lonceng notifikasi */}
          <NotificationBell />

          <Link href="/siswa/pengaturan" className={styles.iconBtn} aria-label={t('settings_title')}>
            <IconSettings />
          </Link>
        </div>
      </header>

      {/* Spacer: mengisi ruang yang ditinggalkan header karena position:fixed */}
      <div className={styles.topHeaderSpacer} aria-hidden="true" />

      {/* ══ PAGE BODY ═══════════════════════════════════════════════════ */}
      <div className={styles.pageBody}>
        <HeroBanner />

        {/* Akses Cepat — icon baru di dalam tile bundar berwarna */}
        <div className={styles.sectionWrap}>
          <div className={styles.sectionRow}>
            <p className={styles.sectionTitle}>{t('dashboard_quick_access')}</p>
            <Link href="/siswa/menu" className={styles.sectionLink}>{t('dashboard_see_all')}</Link>
          </div>
          <div className={styles.quickGrid}>
            {QUICK_ITEMS.map(({ href, labelKey, subKey, icon, tint }) => (
              <Link key={labelKey} href={href} className={styles.quickCard}>
                <div
                  className={styles.quickIconTile}
                  style={{ '--tile': tint } as CSSProperties}
                >
                  <Image
                    src={icon}
                    alt={t(labelKey)}
                    width={52}
                    height={52}
                    sizes="40px"
                    draggable={false}
                    className={`${styles.quickIconImage} ${icon === PAY_ICON ? styles.iconToWhite : ''}`}
                  />
                </div>
                <span className={styles.quickLabel}>{t(labelKey)}</span>
                <span className={styles.quickSub}>{t(subKey)}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Ringkasan Aktivitas — carousel horizontal: Jadwal / Pembayaran / Laporan */}
        <div className={styles.sectionWrap}>
          <div className={styles.sectionRow}>
            <p className={styles.sectionTitle}>Ringkasan Aktivitas</p>
            <Link href="/siswa/menu" className={styles.sectionLink}>Lihat Semua →</Link>
          </div>
          <ActivityCarousel count={3}>
            <JadwalHariIniCard items={jadwal}          loading={jadwalLoading}     />
            <PembayaranCard    data={pembayaran}       loading={pembayaranLoading} />
            <LaporanCard       data={laporan}          loading={laporanLoading}    />
          </ActivityCarousel>
        </div>

        {/* Pengumuman Terbaru */}
        <div className={styles.sectionWrap}>
          <div className={styles.sectionRow}>
            <p className={styles.sectionTitle}>{t('dashboard_announcement')}</p>
            <Link href="/siswa/pengumuman" className={styles.sectionLink}>{t('dashboard_see_all')}</Link>
          </div>
          {annLoading ? (
            <div className={styles.announcementList}>
              {[1, 2].map(i => (
                <div key={i} className={styles.annSkeletonCard}>
                  <div className={styles.miniSkeleton}>
                    <div className={styles.skelBar} style={{ width: '60%' }} />
                    <div className={styles.skelBar} style={{ width: '90%' }} />
                    <div className={styles.skelBar} style={{ width: '75%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : announcements.length === 0 ? (
            <div className={styles.annEmpty}>
              <span className={styles.annEmptyIcon}>📭</span>
              <p className={styles.annEmptyText}>{t('dashboard_no_announcement')}</p>
            </div>
          ) : (
            <div className={styles.announcementList}>
              {announcements.map(ann => (
                <AnnouncementCard key={ann.id} item={ann} onClick={setSelectedAnn} />
              ))}
            </div>
          )}
        </div>

        {/* Peraturan */}
        <div className={styles.sectionWrap}>
          <div className={styles.sectionRow}>
            <p className={styles.sectionTitle}>Peraturan</p>
            <Link href="/siswa/peraturan" className={styles.sectionLink}>Lihat Semua →</Link>
          </div>
          {peraturan.length === 0 ? (
            <div className={styles.annEmpty}>
              <span className={styles.annEmptyIcon}>📋</span>
              <p className={styles.annEmptyText}>Belum ada peraturan.</p>
            </div>
          ) : (
            <div className={styles.peraturanScroll}>
              {peraturan.map(item => <PeraturanCard key={item.id} item={item} />)}
            </div>
          )}
        </div>
      </div>

      {/* Announcement Modal */}
      {selectedAnn && (
        <AnnouncementModal item={selectedAnn} onClose={() => setSelectedAnn(null)} />
      )}
    </div>
  )
}