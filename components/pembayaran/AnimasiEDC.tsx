'use client'

// Mesin EDC 3D (CSS murni): badan bertumpuk, struk keluar, kartu tap, centang
const BADAN = Array.from({ length: 16 }, (_, i) => i + 1)
const PRINTER = Array.from({ length: 9 }, (_, i) => i * 2)

export function AnimasiEDC({ metode }: { metode: string }) {
  return (
    <div className="edc" role="img" aria-label="Mesin EDC mencetak struk">
      <div className="edc-bayang" />
      <div className="edc-apung">
        <div className="edc-mesin">
          {BADAN.map((i) => (
            <i key={i} className="lapis" style={{ transform: `translateZ(${-i * 2}px)`, background: i < 6 ? '#1F2624' : i === 6 ? '#8E9793' : '#E9E9E4' }} />
          ))}
          <div className="lapis muka">
            <div className="layar">
              <svg viewBox="0 0 60 44" width="62"><path d="M12 23l12 12 25-27" fill="none" stroke="#16A34A" strokeWidth="9" strokeLinejoin="round" /></svg>
            </div>
            <div className="tombol">
              {Array.from({ length: 12 }, (_, i) => <b key={i} className={i === 11 ? 'ok' : ''} />)}
            </div>
          </div>
          {PRINTER.map((z) => (
            <i key={z} className="printer" style={{ transform: `translateZ(${z}px)`, background: z === 16 ? '#2B3431' : '#141917' }} />
          ))}
          <div className="celah" />
          <div className="struk3d"><span /><span /><span /><span /></div>
        </div>
        <div className="kartu3d">
          <em /><strong>{metode}</strong>
          <svg viewBox="0 0 24 24" width="22"><path d="M5 9a5 5 0 010 6M9 6a10 10 0 010 12M13 3a15 15 0 010 18" fill="none" stroke="#3F3316" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </div>
      </div>
      <style jsx global>{`
        .edc { position:relative; width:300px; max-width:100%; height:300px; margin:0 auto; perspective:1100px; }
        .edc-apung { position:absolute; inset:0; transform-style:preserve-3d; animation:edc-apung 3s 2.4s ease-in-out infinite; }
        .edc-mesin { position:absolute; left:calc(50% - 62px); top:55px; width:130px; height:214px; transform-style:preserve-3d; animation:edc-masuk .8s cubic-bezier(.2,.9,.3,1.2) both; transform:rotateX(52deg) rotateZ(48deg); }
        .edc-mesin .lapis { position:absolute; inset:0; border-radius:24px; }
        .edc-mesin .muka { background:linear-gradient(150deg,#333C39,#151A18); transform:translateZ(0); box-shadow:inset 0 0 0 3px #3F4945; }
        .layar { position:absolute; left:14px; right:14px; top:52px; height:66px; display:flex; align-items:center; justify-content:center; border-radius:9px; background:#FDFDF9; }
        .layar path { stroke-dasharray:62; animation:edc-centang .45s 1.35s ease-out both; }
        .tombol { position:absolute; left:18px; right:18px; bottom:14px; display:grid; grid-template-columns:repeat(3,1fr); gap:7px 8px; }
        .tombol b { height:12px; border-radius:5px; background:#F4F4EF; box-shadow:0 2px 0 #8B9490; }
        .tombol b.ok { background:#22C55E; box-shadow:0 2px 0 #15803D; }
        .printer { position:absolute; left:5px; right:5px; top:4px; height:40px; border-radius:18px; }
        .celah { position:absolute; left:18px; right:18px; top:22px; height:6px; border-radius:4px; background:#000; transform:translateZ(17px); }
        .struk3d { position:absolute; left:23px; width:84px; height:112px; top:-87px; transform-origin:bottom center; transform:translateZ(18px) rotateX(-48deg); background:linear-gradient(#FFFFFF,#F1EEE4); border-radius:12px 12px 0 0; padding:18px 12px; box-sizing:border-box; animation:edc-struk 1.2s 1.5s cubic-bezier(.2,.8,.2,1) both; }
        .struk3d span { display:block; height:4px; margin-bottom:10px; border-radius:3px; background:#B9C6BF; }
        .struk3d span:nth-child(even) { width:65%; }
        .kartu3d { position:absolute; left:14px; top:70px; width:148px; height:92px; border-radius:11px; background:linear-gradient(135deg,#F3DFAE,#C9A55C 55%,#E8CF92); box-shadow:-4px 5px 0 #9C7B35, -14px 22px 24px rgba(20,30,25,.28); transform:translateZ(90px) rotateX(38deg) rotateZ(-22deg); animation:edc-kartu 1.3s .35s cubic-bezier(.3,.8,.3,1) both; }
        .kartu3d em { position:absolute; left:14px; top:34px; width:24px; height:18px; border-radius:4px; background:#FBF3DA; }
        .kartu3d strong { position:absolute; right:12px; bottom:9px; font-size:15px; font-style:italic; color:#3F3316; }
        .kartu3d svg { position:absolute; right:10px; top:9px; }
        .edc-bayang { position:absolute; left:18%; right:14%; bottom:14px; height:38px; border-radius:50%; background:rgba(20,35,28,.22); filter:blur(16px); }
        @keyframes edc-masuk { from { opacity:0; transform:translateY(60px) rotateX(70deg) rotateZ(10deg) } to { opacity:1; transform:rotateX(52deg) rotateZ(48deg) } }
        @keyframes edc-kartu { 0% { opacity:0; transform:translate3d(-90px,-80px,200px) rotateX(10deg) rotateZ(-60deg) } 65% { opacity:1; transform:translate3d(34px,26px,70px) rotateX(48deg) rotateZ(-12deg) } 100% { opacity:1; transform:translateZ(90px) rotateX(38deg) rotateZ(-22deg) } }
        @keyframes edc-centang { from { stroke-dashoffset:62 } to { stroke-dashoffset:0 } }
        @keyframes edc-struk { from { height:0; top:25px; padding-top:0; padding-bottom:0; opacity:0 } 10% { opacity:1 } to { height:112px; top:-87px; opacity:1 } }
        @keyframes edc-apung { 50% { transform:translateY(-8px) } }
        .struk3d { overflow:hidden; }
        @media (prefers-reduced-motion: reduce) { .edc *, .edc-apung { animation:none !important } }
      `}</style>
    </div>
  )
}