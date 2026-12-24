'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { BIAYA } from '../../../../components/pembayaran/biaya'
import { PilihTagihan } from '../../../../components/pembayaran/PilihTagihan'
import { TombolAksi } from '../../../../components/pembayaran/TombolAksi'
import { HeaderHalaman, TINGGI_HEADER } from '../../../../components/pembayaran/HeaderHalaman'
import { AnimasiEDC } from '../../../../components/pembayaran/AnimasiEDC'
import { useSettings } from '@/contexts/SettingsContext'
import { KartuFlip, METODE, MetodeId, palet, rupiah } from '@/components/pembayaran/kartu'

type Biaya = {
  no: number;
  jenis: string;
  jumlah: string;
  nominal: number;
  kategori: string;
}

export default function Page() {
  return <Suspense fallback={null}><Konfirmasi /></Suspense>
}

function Konfirmasi() {
  const { status } = useSession()
  const router = useRouter()
  const { theme, language } = useSettings()
  const c = palet(theme === 'dark')
  const t = (id: string, en: string) => (language === 'en' ? en : id)
  const id: MetodeId = useSearchParams().get('metode') === 'dana' ? 'dana' : 'bri'
  const m = METODE[id]

  const [no, setNo] = useState(0)
  const [sudah, setSudah] = useState(false)
  const [error, setError] = useState('')
  const [balik, setBalik] = useState(false)
  const [tahap, setTahap] = useState<'cek' | 'proses' | 'siap'>('cek')
  const [salin, setSalin] = useState(false)
  const item = BIAYA.find((b: Biaya) => b.no === no)

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  const bayar = async () => {
    if (!item || tahap === 'proses') return
    setTahap('proses'); setError('')
    try {
      const [res] = await Promise.all([
        fetch('/api/siswa/pembayaran', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ biaya_no: item.no, metode_pembayaran: m.nama }),
        }),
        new Promise((r) => setTimeout(r, 1200)),
      ])
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error || t('Gagal mengirim pembayaran.', 'Failed to send payment.'))
      }
      setTahap('siap')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Terjadi kesalahan.', 'Something went wrong.'))
      setTahap('cek')
    }
  }

  const salinNomor = async () => {
    try { await navigator.clipboard.writeText(m.nomor.replace(/\s/g, '')); setSalin(true) } catch { setSalin(false) }
  }

  const baris = [
    [t('Kartu', 'Card'), m.nama],
    [t('Nomor tujuan', 'Send to'), m.nomor],
    [t('Penerima', 'Recipient'), m.atasNama],
    [t('Total hari ini', 'Total today'), item ? rupiah(item.nominal) : '-'],
  ]

  return (
    <div style={{ minHeight: '100vh', background: c.bg, color: c.text, fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      {tahap !== 'siap' && (
        <HeaderHalaman judul={t('Konfirmasi pembayaran', 'Confirm payment')} sub={t('Transfer, lalu konfirmasi', 'Transfer, then confirm')}
          href="/siswa/pembayaran" gelap={theme === 'dark'} isEn={language === 'en'} />
      )}
      <main style={{ maxWidth: 430, margin: '0 auto', padding: `${tahap === 'siap' ? 16 : TINGGI_HEADER + 16}px 18px 130px` }}>
        {tahap !== 'siap' ? (
          <>
            <KartuFlip id={id} balik={balik} onClick={() => setBalik(!balik)} />
            <PilihTagihan value={no} disabled={tahap === 'proses'} gelap={theme === 'dark'} isEn={language === 'en'}
              onChange={(n) => { setNo(n); setSudah(false); setError('') }} />
            <dl style={{ margin: '12px 0', padding: '4px 16px', background: c.surface, borderRadius: 18, border: `1px solid ${c.line}` }}>
              {baris.map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', fontSize: 14 }}>
                  <dt style={{ color: c.muted }}>{k}</dt><dd style={{ margin: 0, fontWeight: 800, textAlign: 'right' }}>{v}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={salinNomor} style={{ background: 'none', border: 0, padding: 0, color: '#1F9D73', fontWeight: 800, cursor: 'pointer' }}>
              {salin ? t('Nomor tersalin', 'Copied') : t('Salin nomor tujuan', 'Copy number')}
            </button>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '14px 0', fontSize: 14 }}>
              <input type="checkbox" checked={sudah} disabled={tahap === 'proses'} onChange={(e) => setSudah(e.target.checked)} style={{ width: 18, height: 18, accentColor: c.emerald }} />
              {t('Saya sudah mentransfer sesuai total', 'I have transferred the total')}
            </label>
            {error && <p role="alert" style={{ color: '#C2410C', fontSize: 13 }}>{error}</p>}
            <button type="button" className={`aksi ${tahap === 'proses' ? 'pil' : ''}`}
              disabled={!item || !sudah || status !== 'authenticated' || tahap === 'proses'} onClick={bayar}>
              {tahap === 'proses' ? <span className="titik" /> : t('Konfirmasi pembayaran', 'Confirm payment')}
            </button>
            {tahap === 'proses' && <p role="status" style={{ textAlign: 'center', color: c.muted, fontSize: 12 }}>{t('Mengirim pembayaran…', 'Sending payment…')}</p>}
          </>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <AnimasiEDC metode={m.nama} />
            <h1 style={{ margin: '8px 0 4px', fontSize: 24 }}>{t('Pembayaran terkirim', 'Payment sent')}</h1>
            <p style={{ color: c.muted, fontSize: 13 }}>{t('Menunggu verifikasi admin.', 'Waiting for admin verification.')}</p>
            <p style={{ fontSize: 26, fontWeight: 800, margin: '12px 0 4px' }}>{item && rupiah(item.nominal)}</p>
            <p style={{ margin: '0 0 4px', fontSize: 14 }}>{item?.jenis}</p>
            <p style={{ margin: '0 0 20px', fontSize: 13, color: c.muted }}>{m.nama}, {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
            <TombolAksi label={t('Selesai', 'Done')} onClick={() => router.replace('/siswa/pembayaran')} />
          </div>
        )}
      </main>
      <style jsx global>{`
        .aksi { display:block; width:100%; height:54px; margin:0 auto; border-radius:30px; border:1px solid #D9BC7A; background:#064635; color:#F3DFAE; font-family:inherit; font-weight:800; font-size:15px; cursor:pointer; transition:width .35s; }
        .aksi:disabled:not(.pil) { opacity:.55; }
        .aksi.pil { width:110px; }
        .titik { display:inline-block; width:14px; height:14px; border-radius:50%; background:#F3DFAE; animation:geser .7s ease-in-out infinite alternate; }
        @keyframes geser { from { transform:translateX(-22px) } to { transform:translateX(22px) } }
        @media (prefers-reduced-motion: reduce) { .titik { animation:none } }
      `}</style>
    </div>
  )
}