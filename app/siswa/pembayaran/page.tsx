'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { TombolAksi } from '../../../components/pembayaran/TombolAksi'
import { HeaderHalaman, TINGGI_HEADER } from '../../../components/pembayaran/HeaderHalaman'
import { RiwayatTransaksi, Transaksi } from '../../../components/pembayaran/RiwayatTransaksi'
import { useSettings } from '@/contexts/SettingsContext'
import { KartuFlip, METODE, MetodeId, palet } from '@/components/pembayaran/kartu'


const IDS = Object.keys(METODE) as MetodeId[]

export default function SiswaPembayaranPage() {
  const { status } = useSession()
  const router = useRouter()
  const { theme, language } = useSettings()
  const c = palet(theme === 'dark')
  const t = (id: string, en: string) => (language === 'en' ? en : id)

  const [data, setData] = useState<{ items: Transaksi[] }>({ items: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [aktif, setAktif] = useState(0)
  const [balik, setBalik] = useState<MetodeId | null>(null)
  const [pilih, setPilih] = useState<MetodeId | null>(null)
  const rel = useRef<HTMLDivElement>(null)

  const muat = useCallback(async () => {
    setLoading(true); setError(false)
    try {
      const res = await fetch('/api/siswa/pembayaran/ringkasan')
      if (!res.ok) throw new Error()
      const json = await res.json()
      setData(json.data ?? { items: [] })
    } catch { setError(true) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    if (status === 'authenticated') muat()
  }, [status, router, muat])

  const geser = () => {
    const el = rel.current
    if (!el) return
    const i = Math.min(IDS.length - 1, Math.max(0, Math.round(el.scrollLeft / 244)))
    if (i !== aktif) {
      setAktif(i); setBalik(null)
      if (pilih !== IDS[i]) setPilih(null)
    }
  }
  const keKartu = (i: number) => rel.current?.scrollTo({ left: i * 244, behavior: 'smooth' })

  const id = IDS[aktif]

  return (
    <div style={{ minHeight: '100vh', background: c.bg, color: c.text, fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <HeaderHalaman judul={t('Pembayaran', 'Payment')} sub={t('Pilih metode pembayaran', 'Choose a payment method')}
        href="/siswa/dashboard" gelap={theme === 'dark'} isEn={language === 'en'} />
      <main style={{ maxWidth: 430, margin: '0 auto', padding: `${TINGGI_HEADER + 16}px 0 190px` }}>

        <div style={{ textAlign: 'center', margin: '8px 18px 18px' }} aria-live="polite">
          <h2 style={{ margin: 0, fontSize: 26 }}>{METODE[id].nama}</h2>
          <p style={{ margin: '4px 0 0', color: c.muted, fontSize: 13 }}>{t('Ketuk kartu untuk memilih, geser untuk ganti', 'Tap to choose, swipe to change')}</p>
        </div>

        <div style={{ position: 'relative' }}>
        {[-1, 1].map((arah) => (
          <button key={arah} type="button" className={`panah ${arah < 0 ? 'kiri' : 'kanan'}`}
            disabled={aktif + arah < 0 || aktif + arah >= IDS.length} onClick={() => keKartu(aktif + arah)}
            aria-label={arah < 0 ? t('Kartu sebelumnya', 'Previous card') : t('Kartu berikutnya', 'Next card')}>
            {arah < 0 ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />}
          </button>
        ))}
        <div ref={rel} onScroll={geser} className="rel">
          {IDS.map((k, i) => (
            <div key={k} className="slot" style={{ opacity: i === aktif ? 1 : 0.45, transform: `scale(${i === aktif ? 1 : 0.88})` }}>
              <KartuFlip id={k} tegak balik={balik === k}
                onClick={() => {
                  setPilih(k)
                  if (i === aktif) setBalik(balik === k ? null : k)
                  else keKartu(i)
                }} />
            </div>
          ))}
        </div>

        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, margin: '10px 0 16px' }}>
          {IDS.map((k, i) => (
            <button key={k} type="button" aria-label={METODE[k].nama} onClick={() => keKartu(i)}
              style={{ width: i === aktif ? 22 : 7, height: 7, padding: 0, border: 0, borderRadius: 9, background: i === aktif ? c.gold : c.line, transition: 'width .3s' }} />
          ))}
        </div>

        <div style={{ padding: '0 18px' }}>
          {loading && <p style={{ fontSize: 13, color: c.muted }}>{t('Memuat riwayat…', 'Loading history…')}</p>}
          {error && <p style={{ fontSize: 13 }}>{t('Gagal mengambil data.', 'Failed to load.')} <button type="button" onClick={muat} className="teks">{t('Coba lagi', 'Retry')}</button></p>}
          {!loading && !error && data.items.length === 0 && <p style={{ fontSize: 13, color: c.muted }}>{t('Belum ada transaksi.', 'No transactions yet.')}</p>}
          {!loading && !error && <RiwayatTransaksi items={data.items} gelap={theme === 'dark'} isEn={language === 'en'} />}
        </div>
      </main>

      {pilih && (
        <div className="bar">
          <TombolAksi label={`${t('Bayar dengan', 'Pay with')} ${METODE[pilih].nama}`}
            onClick={() => router.push(`/siswa/pembayaran/bayar?metode=${pilih}`)} />
        </div>
      )}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800&display=swap');
        * { box-sizing:border-box; }
        .rel { display:flex; gap:24px; overflow-x:auto; scroll-snap-type:x mandatory; padding:8px calc(50% - 110px) 24px; scrollbar-width:none; }
        .slot { flex:0 0 220px; scroll-snap-align:center; transition:opacity .3s, transform .3s; }
        .panah { position:absolute; top:calc(50% - 26px); z-index:5; display:flex; align-items:center; justify-content:center; width:36px; height:36px; padding:0; border-radius:50%; border:1px solid #D9BC7A; background:${c.surface}; color:#15803D; box-shadow:0 6px 14px rgba(6,70,53,.18); cursor:pointer; animation:ajak-kanan 1s ease-in-out infinite alternate; }
        .panah.kiri { left:max(8px, calc(50% - 154px)); animation-name:ajak-kiri; }
        .panah.kanan { right:max(8px, calc(50% - 154px)); }
        .panah:disabled { opacity:.3; animation:none; cursor:default; }
        @keyframes ajak-kanan { to { translate:5px 0 } }
        @keyframes ajak-kiri { to { translate:-5px 0 } }
        @media (prefers-reduced-motion: reduce) { .panah { animation:none } }
        .bar { position:fixed; left:50%; bottom:calc(100px + env(safe-area-inset-bottom, 0px)); transform:translateX(-50%); width:min(100% - 36px, 394px); z-index:1000; animation:naik .3s ease-out; }
        @keyframes naik { from { opacity:0; translate:0 16px } }
        .teks { border:0; background:none; color:#1F9D73; font-weight:800; cursor:pointer; padding:8px 0; }
      `}</style>
    </div>
  )
}