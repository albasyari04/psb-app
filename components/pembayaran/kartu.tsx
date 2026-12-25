'use client'

import Image from 'next/image'

// Nomor diambil dari halaman pembayaran sebelumnya
export const METODE = {
  bri: {
    nama: 'Bank BRI',
    gambar: '/image/BRI.png',
    belakang: '/image/bagian-belakang-bri.png',
    nomor: '5613 0104 4986 539',
    atasNama: 'Ahmad Agus Munif',
  },
  dana: {
    nama: 'DANA',
    gambar: '/image/dana.png',
    belakang: '/image/bagian-belakang-dana.png',
    nomor: '0878 1455 9628',
    atasNama: 'Ahmad Agus Munif',
  },
} as const
export type MetodeId = keyof typeof METODE

export const palet = (gelap: boolean) => ({
  bg: gelap ? '#061C16' : '#FBF8EF',
  surface: gelap ? '#0C2A21' : '#FFFFFF',
  text: gelap ? '#F6F1E1' : '#0B3B2E',
  muted: gelap ? '#9DB8AC' : '#647A70',
  line: gelap ? '#1D4437' : '#EBE1C4',
  emerald: '#0B6B4F',
  deep: '#064635',
  gold: '#D9BC7A',
  ivory: '#FBF8EF',
})

export const rupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)

interface Props { id: MetodeId; balik: boolean; onClick: () => void; tegak?: boolean }

export function KartuFlip({ id, balik, onClick, tegak }: Props) {
  const m = METODE[id]
  return (
    <button type="button" onClick={onClick} aria-label={`Balik kartu ${m.nama}`} aria-pressed={balik}
      className={`kartu ${tegak ? 'tegak' : ''}`}>
      <span className="putar" style={{ transform: `rotateY(${balik ? 180 : 0}deg)` }}>
        {/* Sisi depan */}
        <span className="sisi">
          <span className="foto">
            <Image src={m.gambar} alt={m.nama} fill sizes="400px" priority style={{ objectFit: 'cover', transform: 'scale(1.012)' }} />
          </span>
        </span>

        {/* Sisi belakang: gambar dari public/image */}
        <span className="sisi belakang">
          <span className="gambar-belakang">
            <Image src={m.belakang} alt={`Belakang kartu ${m.nama}`} fill sizes="400px" style={{ objectFit: 'cover' }} />
          </span>
        </span>
      </span>
      <style jsx global>{`
        .kartu { display:block; width:100%; aspect-ratio:1609/977; padding:0; border:0; background:none; perspective:1200px; cursor:pointer; }
        .kartu.tegak { width:220px; height:362px; aspect-ratio:auto; }
        .kartu:focus-visible { outline:3px solid #D9BC7A; outline-offset:4px; border-radius:18px; }
        .putar { display:block; position:relative; width:100%; height:100%; transform-style:preserve-3d; transition:transform .7s cubic-bezier(.3,1.3,.5,1); }
        .sisi { position:absolute; inset:0; backface-visibility:hidden; -webkit-backface-visibility:hidden; }
        .foto { position:absolute; inset:0; overflow:hidden; border-radius:5% / 8%; box-shadow:0 18px 30px rgba(6,70,53,.28); }
        .tegak .foto { inset:auto; left:50%; top:50%; width:362px; height:220px; transform:translate(-50%,-50%) rotate(90deg); }
        .belakang { transform:rotateY(180deg); background:#03130F; }
        .gambar-belakang { position:absolute; inset:0; overflow:hidden; border-radius:5% / 8%; box-shadow:0 18px 30px rgba(6,70,53,.28); }
        .tegak .gambar-belakang { inset:auto; left:50%; top:50%; width:362px; height:220px; transform:translate(-50%,-50%) rotate(90deg); }
        @media (prefers-reduced-motion: reduce) { .putar { transition:none; } }
      `}</style>
    </button>
  )
}