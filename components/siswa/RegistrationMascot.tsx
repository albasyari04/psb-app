'use client'
// components/siswa/RegistrationMascot.tsx
//
// Maskot santri beranimasi (SVG + CSS, tanpa library tambahan).
// Pose berganti sesuai langkah formulir (1–5), plus pose perayaan saat sukses.
//
// Pemakaian:
//   <RegistrationMascot step={step} success={!!successMsg} loading={loading} isDark={isDark} isEn={isEn} />

import React from 'react'

type Props = {
  step: number
  success?: boolean
  loading?: boolean
  isDark?: boolean
  isEn?: boolean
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

// Konfeti deterministik (tanpa Math.random → aman untuk hydration)
const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  x: 10 + ((i * 53) % 296),
  delay: (i % 9) * 0.17,
  dur: 1.7 + (i % 5) * 0.25,
  color: ['#F2B705', '#0F6B4A', '#EF4444', '#0EA5C6', '#FFFFFF'][i % 5],
}))

const MK_CSS = `
.mk-root svg { display: block; width: 100%; height: auto; }

@keyframes mk-bob   { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes mk-jump  { 0%,100% { transform: translateY(0); } 30% { transform: translateY(-24px); } 50% { transform: translateY(0); } 62% { transform: translateY(-8px); } 75% { transform: translateY(0); } }
@keyframes mk-blink { 0%,90%,100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }

@keyframes mk-write  { from { transform: rotate(-64deg); } to { transform: rotate(-72deg); } }
@keyframes mk-hold   { from { transform: rotate(-48deg); } to { transform: rotate(-57deg); } }
@keyframes mk-point  { from { transform: rotate(-95deg); } to { transform: rotate(-104deg); } }
@keyframes mk-wave   { from { transform: rotate(-145deg); } to { transform: rotate(-172deg); } }
@keyframes mk-cheerR { from { transform: rotate(-150deg); } to { transform: rotate(-176deg); } }
@keyframes mk-cheerL { from { transform: rotate(150deg); } to { transform: rotate(176deg); } }
@keyframes mk-idleL  { from { transform: rotate(4deg); } to { transform: rotate(9deg); } }

.mk-bob  { animation: mk-bob 2.8s ease-in-out infinite; }
.mk-jump { animation: mk-jump 1.1s ease-in-out infinite; }
.mk-blink { transform-box: fill-box; transform-origin: center; animation: mk-blink 4s infinite; }

.mk-a-write  { animation: mk-write .45s ease-in-out infinite alternate; }
.mk-a-hold   { animation: mk-hold 2.2s ease-in-out infinite alternate; }
.mk-a-point  { animation: mk-point 1s ease-in-out infinite alternate; }
.mk-a-wave   { animation: mk-wave .45s ease-in-out infinite alternate; }
.mk-a-cheerR { animation: mk-cheerR .35s ease-in-out infinite alternate; }
.mk-a-cheerL { animation: mk-cheerL .35s ease-in-out infinite alternate; }
.mk-a-idleL  { animation: mk-idleL 3s ease-in-out infinite alternate; }

@keyframes mk-pop {
  from { opacity: 0; transform: scale(.5) translateY(10px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}
.mk-pop { transform-box: fill-box; transform-origin: 50% 100%; animation: mk-pop .5s cubic-bezier(.2,1.4,.4,1) both; }

@keyframes mk-draw { 0% { stroke-dashoffset: 1; } 45%,100% { stroke-dashoffset: 0; } }
.mk-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: mk-draw 3.2s ease-in-out infinite; }
.mk-draw-done { stroke-dasharray: 1; stroke-dashoffset: 0; }

@keyframes mk-flag { 0%,100% { transform: skewY(0deg) scaleX(1); } 50% { transform: skewY(-8deg) scaleX(.9); } }
.mk-flag { transform-box: fill-box; transform-origin: left center; animation: mk-flag 1.2s ease-in-out infinite; }

@keyframes mk-hop { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-11px); } }
.mk-hop { animation: mk-hop 1s ease-in-out infinite; }

@keyframes mk-ripple { 0% { transform: scale(.4); opacity: .8; } 100% { transform: scale(1.25); opacity: 0; } }
.mk-ripple { transform-box: fill-box; transform-origin: center; animation: mk-ripple 1.6s ease-out infinite; }

@keyframes mk-dash { to { stroke-dashoffset: -16; } }
.mk-route { animation: mk-dash 1s linear infinite; }

@keyframes mk-heart {
  0%   { opacity: 0; transform: translateY(8px) scale(.6); }
  30%  { opacity: 1; }
  100% { opacity: 0; transform: translateY(-18px) scale(1.15); }
}
.mk-heart { animation: mk-heart 2.4s ease-out infinite; }

@keyframes mk-twinkle { 0%,100% { opacity: .2; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.1); } }
.mk-twinkle { animation: mk-twinkle 1.6s ease-in-out infinite; }

@keyframes mk-cloud { from { transform: translateX(-10px); } to { transform: translateX(14px); } }
.mk-cloud { animation: mk-cloud 12s ease-in-out infinite alternate; }

@keyframes mk-glow { 0%,100% { opacity: .22; } 50% { opacity: .38; } }
.mk-glow { animation: mk-glow 3s ease-in-out infinite; }

@keyframes mk-confetti {
  0%   { transform: translateY(0) rotate(0deg); opacity: 1; }
  100% { transform: translateY(210px) rotate(540deg); opacity: .9; }
}
.mk-confetti { transform-box: fill-box; transform-origin: center; animation: mk-confetti 2s linear infinite; }

@keyframes mk-dot { 0%,80%,100% { opacity: .25; } 40% { opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .mk-root * { animation: none !important; }
  .mk-draw { stroke-dashoffset: 0; }
}
`

// Satu anggota lengan: berputar dari titik bahu (0,0), panjang ±37
function Limb({
  className,
  sleeve,
  edge,
  skin,
  children,
}: {
  className: string
  sleeve: string
  edge: string
  skin: string
  children?: React.ReactNode
}) {
  return (
    <g className={className} style={{ transformOrigin: '0px 0px' }}>
      <line x1="0" y1="0" x2="0" y2="30" stroke={edge} strokeWidth="15" strokeLinecap="round" />
      <line x1="0" y1="0" x2="0" y2="30" stroke={sleeve} strokeWidth="12.5" strokeLinecap="round" />
      <circle cx="0" cy="37" r="6.5" fill={skin} />
      {children}
    </g>
  )
}

export default function RegistrationMascot({
  step,
  success = false,
  loading = false,
  isDark = false,
  isEn = false,
}: Props) {
  const c = isDark
    ? {
        skyTop: '#163027', skyBottom: '#0F1F19', mosque: '#244A3C',
        groundTop: '#1F4636', groundBottom: '#14301F', cloud: 'rgba(255,255,255,.07)',
        cardTop: '#22362D', cardBottom: '#182A22', cardStroke: '#2F4A3E', line: '#5E7569',
        border: '#22332B', surface: '#15201B', text: '#EEF5F1', muted: '#8FA89B', primaryText: '#4ADE98',
        shadow: 'none',
      }
    : {
        skyTop: '#EAF6EF', skyBottom: '#CDE8D9', mosque: '#B5D9C4',
        groundTop: '#A9DBBE', groundBottom: '#86C7A3', cloud: 'rgba(255,255,255,.85)',
        cardTop: '#FFFFFF', cardBottom: '#EAF3EE', cardStroke: '#CFE0D6', line: '#9CB8A9',
        border: '#E7EEE9', surface: '#FFFFFF', text: '#14231C', muted: '#6B7F74', primaryText: '#0F6B4A',
        shadow: '0 1px 2px rgba(15,60,40,.04), 0 10px 28px rgba(15,60,40,.06)',
      }

  const safeStep = Math.min(Math.max(step, 1), 5)
  const msg = success ? MSG_SUCCESS : loading ? MSG_LOADING : MESSAGES[safeStep]
  const lang = isEn ? 'en' : 'id'

  const armR = success
    ? 'mk-a-cheerR'
    : loading || safeStep === 1
      ? 'mk-a-write'
      : safeStep === 2
        ? 'mk-a-hold'
        : safeStep === 3
          ? 'mk-a-point'
          : 'mk-a-wave'
  const armL = success ? 'mk-a-cheerL' : 'mk-a-idleL'
  const bodyAnim = success ? 'mk-jump' : 'mk-bob'
  const showPen = !success && (loading || safeStep === 1)
  const propStep = success ? 5 : safeStep
  const done = success

  const SKIN = '#EBB588'
  const SLEEVE = '#F4FAF6'
  const SLEEVE_EDGE = '#C9DFD2'

  return (
    <div
      className="mk-root"
      style={{
        background: c.surface,
        border: `1px solid ${c.border}`,
        borderRadius: 22,
        overflow: 'hidden',
        boxShadow: c.shadow,
      }}
    >
      <style>{MK_CSS}</style>

      <svg viewBox="0 20 320 160" role="img" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="mk-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.skyTop} />
            <stop offset="1" stopColor={c.skyBottom} />
          </linearGradient>
          <linearGradient id="mk-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.groundTop} />
            <stop offset="1" stopColor={c.groundBottom} />
          </linearGradient>
          <radialGradient id="mk-skin" cx="0.35" cy="0.3" r="0.85">
            <stop offset="0" stopColor="#FBD5B0" />
            <stop offset="1" stopColor="#E2A574" />
          </radialGradient>
          <linearGradient id="mk-shirt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#D6EBDF" />
          </linearGradient>
          <linearGradient id="mk-peci" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3A3A3A" />
            <stop offset="1" stopColor="#0B0B0B" />
          </linearGradient>
          <linearGradient id="mk-card" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.cardTop} />
            <stop offset="1" stopColor={c.cardBottom} />
          </linearGradient>
          <linearGradient id="mk-pin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FF7A66" />
            <stop offset="1" stopColor="#D93025" />
          </linearGradient>
          <linearGradient id="mk-roof" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#13845C" />
            <stop offset="1" stopColor="#0A4F37" />
          </linearGradient>
        </defs>

        {/* ── Latar ── */}
        <rect x="0" y="0" width="320" height="190" fill="url(#mk-sky)" />

        {/* Matahari / bulan */}
        <circle className="mk-glow" cx="284" cy="38" r="24" fill="#F2B705" />
        <circle cx="284" cy="38" r="13" fill="#F2B705" />

        {/* Awan */}
        <g className="mk-cloud" fill={c.cloud}>
          <ellipse cx="52" cy="44" rx="20" ry="7" />
          <ellipse cx="68" cy="39" rx="14" ry="7" />
        </g>
        <g className="mk-cloud" fill={c.cloud} style={{ animationDelay: '-5s' }}>
          <ellipse cx="206" cy="34" rx="16" ry="5.5" />
          <ellipse cx="218" cy="30" rx="11" ry="5.5" />
        </g>

        {/* Siluet masjid */}
        <g fill={c.mosque} opacity="0.75">
          <rect x="150" y="122" width="100" height="40" />
          <path d="M162 122 Q162 94 200 94 Q238 94 238 122 Z" />
          <rect x="199" y="82" width="2" height="13" />
          <circle cx="200" cy="80" r="2.4" />
          <rect x="140" y="102" width="8" height="60" />
          <path d="M138 102 L144 88 L150 102 Z" />
          <rect x="252" y="102" width="8" height="60" />
          <path d="M250 102 L256 88 L262 102 Z" />
        </g>

        {/* Tanah */}
        <path d="M0 162 Q80 150 160 160 T320 158 V190 H0 Z" fill="url(#mk-ground)" />

        {/* Bayangan karakter */}
        <ellipse cx="110" cy="171" rx="40" ry="6" fill="rgba(0,0,0,.18)" />

        {/* ── Properti per langkah (kanan) ── */}
        <g key={`prop-${propStep}`} className="mk-pop">
          {propStep === 1 && (
            <g transform="rotate(-2 225 132)">
              <rect x="182" y="106" width="90" height="56" rx="9" fill="rgba(0,0,0,.12)" transform="translate(2 3)" />
              <rect x="180" y="104" width="90" height="56" rx="9" fill="url(#mk-card)" stroke={c.cardStroke} />
              <path d="M180 113 a9 9 0 0 1 9 -9 h72 a9 9 0 0 1 9 9 v5 h-90 Z" fill="#0F6B4A" />
              <text x="225" y="115" textAnchor="middle" fontSize="7" fontWeight="700" fill="#FFFFFF" letterSpacing=".6">
                {isEn ? 'STUDENT ID' : 'KARTU SANTRI'}
              </text>
              <circle cx="254" cy="138" r="11" fill="#CFE9DB" />
              <circle cx="254" cy="135" r="4" fill={SKIN} />
              <path d="M246 148 Q254 139 262 148" fill="#0F6B4A" />
              {[128, 138, 148].map((y, i) => (
                <line
                  key={y}
                  className={done ? 'mk-draw-done' : 'mk-draw'}
                  pathLength={1}
                  x1="192" y1={y} x2={i === 2 ? 224 : 238} y2={y}
                  stroke={c.line} strokeWidth="3" strokeLinecap="round"
                  style={{ animationDelay: `${i * 0.35}s` }}
                />
              ))}
            </g>
          )}

          {propStep === 2 && (
            <g>
              <rect x="196" y="118" width="72" height="42" rx="3" fill="url(#mk-card)" stroke={c.cardStroke} />
              <path d="M189 121 L232 98 L275 121 Z" fill="url(#mk-roof)" />
              <rect x="231" y="84" width="2" height="15" fill={c.line} />
              <path className="mk-flag" d="M233 84 L253 88 L233 94 Z" fill="#F2B705" />
              <rect x="224" y="138" width="16" height="22" rx="3" fill="#0F6B4A" />
              <circle cx="237" cy="150" r="1.2" fill="#F2B705" />
              <rect x="204" y="130" width="12" height="12" rx="2" fill="#BFE0CE" stroke={c.cardStroke} />
              <rect x="248" y="130" width="12" height="12" rx="2" fill="#BFE0CE" stroke={c.cardStroke} />
              <line x1="210" y1="130" x2="210" y2="142" stroke={c.cardStroke} />
              <line x1="254" y1="130" x2="254" y2="142" stroke={c.cardStroke} />
              <g className="mk-twinkle" transform="translate(190 104)" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                <path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill="#F2B705" />
              </g>
            </g>
          )}

          {propStep === 3 && (
            <g>
              {/* rute putus-putus */}
              <path
                className="mk-route"
                d="M158 164 Q190 152 220 160"
                fill="none" stroke="#0F6B4A" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round"
              />
              {/* rumah kecil */}
              <rect x="260" y="142" width="22" height="18" rx="2" fill="url(#mk-card)" stroke={c.cardStroke} />
              <path d="M257 144 L271 131 L285 144 Z" fill="url(#mk-roof)" />
              <rect x="268" y="150" width="7" height="10" rx="1.5" fill="#0F6B4A" />
              {/* riak */}
              <ellipse className="mk-ripple" cx="232" cy="159" rx="26" ry="6" fill="none" stroke="#0F6B4A" strokeWidth="2" />
              <ellipse cx="232" cy="159" rx="9" ry="2.6" fill="rgba(0,0,0,.18)" />
              {/* pin */}
              <g className="mk-hop">
                <path
                  d="M232 152 C232 152 213 130 213 118 A19 19 0 0 1 251 118 C251 130 232 152 232 152 Z"
                  fill="url(#mk-pin)"
                />
                <circle cx="232" cy="118" r="7.5" fill="#FFFFFF" />
                <ellipse cx="225" cy="110" rx="3.2" ry="5" fill="rgba(255,255,255,.35)" transform="rotate(25 225 110)" />
              </g>
            </g>
          )}

          {propStep === 4 && (
            <g>
              {/* ayah */}
              <g className="mk-bob">
                <path d="M193 162 L193 142 Q193 129 205 129 Q217 129 217 142 L217 162 Z" fill="#0F6B4A" />
                <circle cx="205" cy="117" r="11" fill="url(#mk-skin)" />
                <path d="M194.5 113 Q194.5 102 205 102 Q215.5 102 215.5 113 Q205 109.5 194.5 113 Z" fill="url(#mk-peci)" />
                <circle cx="201.5" cy="118" r="1.3" fill="#1E1E1E" />
                <circle cx="208.5" cy="118" r="1.3" fill="#1E1E1E" />
                <path d="M202 122 Q205 124.5 208 122" fill="none" stroke="#8A4B2A" strokeWidth="1.2" strokeLinecap="round" />
              </g>
              {/* ibu */}
              <g className="mk-bob" style={{ animationDelay: '-1.2s' }}>
                <path d="M238 162 L238 142 Q238 129 250 129 Q262 129 262 142 L262 162 Z" fill="#D9577A" />
                <circle cx="250" cy="117" r="13" fill="#F3E6C8" />
                <circle cx="250" cy="119" r="8.5" fill="url(#mk-skin)" />
                <circle cx="246.5" cy="119" r="1.3" fill="#1E1E1E" />
                <circle cx="253.5" cy="119" r="1.3" fill="#1E1E1E" />
                <path d="M247 123 Q250 125.5 253 123" fill="none" stroke="#8A4B2A" strokeWidth="1.2" strokeLinecap="round" />
              </g>
              {/* hati */}
              {[
                [227, 104, 0],
                [212, 92, 0.8],
                [243, 90, 1.6],
              ].map(([x, y, d], i) => (
                <g key={i} transform={`translate(${x} ${y})`}>
                  <g className="mk-heart" style={{ animationDelay: `${d}s`, transformOrigin: '0px 0px' }}>
                    <path d="M0 6 C-8 -1 -6 -8 0 -4 C6 -8 8 -1 0 6 Z" fill="#EF4444" />
                  </g>
                </g>
              ))}
            </g>
          )}

          {propStep === 5 && (
            <g>
              <rect x="198" y="100" width="68" height="64" rx="9" fill="rgba(0,0,0,.12)" transform="translate(2 3)" />
              <rect x="196" y="98" width="68" height="64" rx="9" fill="url(#mk-card)" stroke={c.cardStroke} />
              <rect x="217" y="92" width="26" height="12" rx="4" fill="#0F6B4A" />
              <circle cx="230" cy="98" r="2" fill="#F2B705" />
              {[118, 134, 150].map((y, i) => (
                <g key={y}>
                  <rect x="206" y={y - 6} width="12" height="12" rx="3" fill="none" stroke="#0F6B4A" strokeWidth="1.6" />
                  <path
                    className={done ? 'mk-draw-done' : 'mk-draw'}
                    pathLength={1}
                    d={`M208.5 ${y} l3 3.2 l5.5 -6.5`}
                    fill="none" stroke="#16A36A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                    style={{ animationDelay: `${i * 0.6}s` }}
                  />
                  <line x1="224" y1={y} x2={i === 1 ? 246 : 254} y2={y} stroke={c.line} strokeWidth="3" strokeLinecap="round" />
                </g>
              ))}
              {[
                [272, 100, 0],
                [188, 98, 0.6],
              ].map(([x, y, d], i) => (
                <g key={i} transform={`translate(${x} ${y})`}>
                  <g className="mk-twinkle" style={{ animationDelay: `${d}s`, transformOrigin: '0px 0px' }}>
                    <path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill="#F2B705" />
                  </g>
                </g>
              ))}
            </g>
          )}
        </g>

        {/* ── Karakter santri ── */}
        <g transform="translate(110 0)">
          <g className={bodyAnim}>
            {/* kaki */}
            <rect x="-21" y="148" width="17" height="21" rx="6" fill="#1F4B3A" />
            <rect x="4" y="148" width="17" height="21" rx="6" fill="#1F4B3A" />
            <ellipse cx="-12" cy="169" rx="12" ry="4.6" fill="#2B2B2B" />
            <ellipse cx="13" cy="169" rx="12" ry="4.6" fill="#2B2B2B" />

            {/* lengan kiri (di belakang badan) */}
            <g transform="translate(-27 108)">
              <Limb className={armL} sleeve={SLEEVE} edge={SLEEVE_EDGE} skin={SKIN} />
            </g>

            {/* badan (baju koko) */}
            <path d="M-30 112 Q-30 100 -18 100 L18 100 Q30 100 30 112 L32 153 Q0 159 -32 153 Z" fill="url(#mk-shirt)" />
            <path d="M14 100 L18 100 Q30 100 30 112 L32 153 Q23 155 14 156 Z" fill="rgba(15,107,74,.12)" />
            <line x1="0" y1="102" x2="0" y2="152" stroke="#BFD9CB" strokeWidth="1.4" />
            {[114, 127, 140].map(y => (
              <circle key={y} cx="0" cy={y} r="1.7" fill="#8FBCA5" />
            ))}
            <path d="M-8 100 Q0 109 8 100" fill="none" stroke="#BFD9CB" strokeWidth="1.4" />
            <rect x="-6" y="92" width="12" height="11" rx="4" fill="#D9A06F" />

            {/* kepala */}
            <ellipse cx="-29" cy="72" rx="4.6" ry="6" fill="#DCA373" />
            <ellipse cx="29" cy="72" rx="4.6" ry="6" fill="#DCA373" />
            <circle cx="0" cy="70" r="29" fill="url(#mk-skin)" />

            {/* peci */}
            <path d="M-28 62 Q-31 38 0 36 Q31 38 28 62 Q0 55 -28 62 Z" fill="url(#mk-peci)" />
            <path d="M-26 53 Q0 47 26 53" fill="none" stroke="#F2B705" strokeWidth="1.6" strokeLinecap="round" />
            <ellipse cx="-10" cy="44" rx="9" ry="3" fill="rgba(255,255,255,.16)" />

            {/* wajah */}
            <ellipse cx="-17" cy="80" rx="5" ry="3.2" fill="#FF8F8F" opacity=".45" />
            <ellipse cx="17" cy="80" rx="5" ry="3.2" fill="#FF8F8F" opacity=".45" />
            {success ? (
              <>
                <path d="M-15 75 Q-10 67 -5 75" fill="none" stroke="#1E1E1E" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M5 75 Q10 67 15 75" fill="none" stroke="#1E1E1E" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M-9 81 Q0 96 9 81 Z" fill="#8B2E2E" />
                <path d="M-4.5 88.5 Q0 85 4.5 88.5 Q0 92 -4.5 88.5 Z" fill="#E87C7C" />
              </>
            ) : (
              <>
                <g className="mk-blink">
                  <ellipse cx="-10" cy="74" rx="3.2" ry="4.3" fill="#1E1E1E" />
                  <ellipse cx="10" cy="74" rx="3.2" ry="4.3" fill="#1E1E1E" />
                  <circle cx="-9" cy="72.5" r="1.1" fill="#FFFFFF" />
                  <circle cx="11" cy="72.5" r="1.1" fill="#FFFFFF" />
                </g>
                <path d="M-14 66 Q-10 63.5 -6 65.5" fill="none" stroke="#5A3A22" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M6 65.5 Q10 63.5 14 66" fill="none" stroke="#5A3A22" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M-7 83 Q0 89.5 7 83" fill="none" stroke="#8A4B2A" strokeWidth="2" strokeLinecap="round" />
              </>
            )}

            {/* lengan kanan (di depan badan) */}
            <g transform="translate(27 108)">
              <Limb className={armR} sleeve={SLEEVE} edge={SLEEVE_EDGE} skin={SKIN}>
                {showPen && (
                  <g transform="translate(0 38) rotate(-20)">
                    <rect x="-1.6" y="-2" width="3.2" height="18" rx="1.2" fill="#F2B705" />
                    <path d="M-1.6 16 L0 21 L1.6 16 Z" fill="#333333" />
                  </g>
                )}
              </Limb>
            </g>
          </g>
        </g>

        {/* ── Konfeti saat sukses ── */}
        {success &&
          CONFETTI.map((p, i) => (
            <rect
              key={i}
              className="mk-confetti"
              x={p.x} y={10} width="5" height="9" rx="1.2"
              fill={p.color}
              style={{ animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }}
            />
          ))}
      </svg>

      {/* ── Keterangan ── */}
      <div
        aria-live="polite"
        style={{
          padding: '12px 16px 14px',
          borderTop: `1px solid ${c.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 10,
            height: 10,
            minWidth: 10,
            borderRadius: '50%',
            background: success ? '#16A36A' : '#F2B705',
            boxShadow: `0 0 0 4px ${success ? 'rgba(22,163,106,.18)' : 'rgba(242,183,5,.2)'}`,
          }}
        />
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: c.text, lineHeight: 1.3 }}>
            {msg.title[lang]}
            {loading && !success && (
              <span aria-hidden="true">
                {[0, 1, 2].map(i => (
                  <span key={i} style={{ animation: 'mk-dot 1.2s infinite', animationDelay: `${i * 0.2}s` }}>.</span>
                ))}
              </span>
            )}
          </p>
          <p style={{ margin: '2px 0 0', fontSize: 12.5, color: c.muted, fontWeight: 500, lineHeight: 1.45 }}>
            {msg.text[lang]}
          </p>
        </div>
      </div>
    </div>
  )
}