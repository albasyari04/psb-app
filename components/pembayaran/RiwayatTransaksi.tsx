'use client'

import { Clock3, CreditCard, Check, X } from 'lucide-react'
import { rupiah } from './kartu'

export interface Transaksi { id: string; judul: string; jumlah: number; status: string; detail?: string; metode?: string | null; tanggal?: string | null }

const tgl = (v: string | null | undefined, opsi: Intl.DateTimeFormatOptions, lokal: string) =>
  v ? new Date(v).toLocaleDateString(lokal, opsi) : '-'

export function RiwayatTransaksi({ items, gelap, isEn }: { items: Transaksi[]; gelap: boolean; isEn: boolean }) {
  const t = (id: string, en: string) => (isEn ? en : id)
  const lokal = isEn ? 'en-GB' : 'id-ID'
  const bulan = (v?: string | null) => tgl(v, { month: 'long', year: 'numeric' }, lokal)
  const bulanIni = bulan(new Date().toISOString())
  const menunggu = items.filter((x) => x.detail === 'menunggu')
  const lain = items.filter((x) => x.detail !== 'menunggu')
  const jumlah = (d: Transaksi[]) => d.reduce((s, x) => s + (x.jumlah ?? 0), 0)

  const grup = [
    { nama: t('Menunggu Verifikasi', 'Awaiting Verification'), data: menunggu, total: jumlah(menunggu) },
    ...Array.from(new Set(lain.map((x) => bulan(x.tanggal)))).map((b) => {
      const data = lain.filter((x) => bulan(x.tanggal) === b)
      return { nama: b === bulanIni ? t('Bulan Ini', 'This Month') : b, data, total: jumlah(data.filter((x) => x.status === 'lunas')) }
    }),
  ].filter((g) => g.data.length > 0)

  return (
    <div className={`riwayat ${gelap ? 'gelap' : ''}`}>
      {grup.map((g) => (
        <section key={g.nama}>
          <div className="rw-kepala"><h2>{g.nama}</h2><b>{rupiah(g.total)}</b></div>
          <ul>
            {g.data.map((x) => {
              const s = x.status === 'lunas' ? 'lunas' : x.detail === 'ditolak' ? 'ditolak' : 'menunggu'
              const Ikon = s === 'lunas' ? Check : s === 'ditolak' ? X : Clock3
              const label = s === 'lunas' ? t('Lunas', 'Paid') : s === 'ditolak' ? t('Ditolak', 'Rejected') : t('Diproses', 'Pending')
              return (
                <li key={x.id}>
                  <span className="rw-ikon"><Ikon size={20} strokeWidth={2} /></span>
                  <span className="rw-teks">
                    <b>{x.judul}</b>
                    <small>{tgl(x.tanggal, { day: 'numeric', month: 'short', year: 'numeric' }, lokal)}
                      {x.tanggal && ` • ${new Date(x.tanggal).toLocaleTimeString(lokal, { hour: '2-digit', minute: '2-digit' })}`}</small>
                  </span>
                  <span className="rw-kanan">
                    <b>{rupiah(x.jumlah)}</b>
                    <small className={`rw-lencana ${s}`}>
                      <CreditCard size={11} />{x.metode === 'DANA' ? 'DANA' : x.metode?.includes('BRI') ? 'BRI' : ''} {label}
                    </small>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <style jsx global>{`
        .riwayat { --teks:#14231C; --redup:#6B7F74; --garis:#E7EEE9; --kotak:#FFFFFF; --aksen:#0F6B4A; color:var(--teks); }
        .riwayat.gelap { --teks:#EEF5F1; --redup:#8FA89B; --garis:#22332B; --kotak:#15201B; --aksen:#4ADE98; }
        .riwayat section { margin-top:22px; }
        .rw-kepala { display:flex; justify-content:space-between; align-items:center; gap:10px; }
        .rw-kepala h2 { margin:0; font-size:17px; font-weight:800; }
        .rw-kepala b { font-size:15px; color:var(--aksen); }
        .riwayat ul { list-style:none; margin:6px 0 0; padding:0; }
        .riwayat li { display:flex; align-items:center; gap:12px; padding:14px 0; border-bottom:1px solid var(--garis); }
        /* sama dengan ikon menu di halaman Profil */
        .rw-ikon { flex:none; display:flex; align-items:center; justify-content:center; width:44px; height:44px; border-radius:50%; background:radial-gradient(circle at 32% 24%, #4b8a76 0%, #235347 52%, #153d32 100%); box-shadow:inset 0 1.5px 1.5px rgba(255,255,255,0.30), inset 0 -3px 4px rgba(0,0,0,0.30), 0 3px 8px rgba(18,48,42,0.28); color:#fff; }
        .rw-teks { flex:1; min-width:0; display:flex; flex-direction:column; gap:4px; }
        .rw-teks b { font-size:14px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .riwayat small { font-size:11.5px; color:var(--redup); }
        .rw-kanan { flex:none; display:flex; flex-direction:column; align-items:flex-end; gap:5px; }
        .rw-kanan b { font-size:14px; font-weight:600; }
        .riwayat .rw-lencana { display:inline-flex; align-items:center; gap:4px; padding:3px 7px; border-radius:6px; font-size:10px; font-weight:800; color:#fff; }
        .rw-lencana.lunas { background:#15803D; }
        .rw-lencana.menunggu { background:#A87C24; }
        .rw-lencana.ditolak { background:#C2410C; }
      `}</style>
    </div>
  )
}