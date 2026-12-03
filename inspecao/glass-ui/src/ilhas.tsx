/* Ilhas de vidro: liga o GlassLayer do Liquid Glass UI (kit/, cópia literal, MIT) aos elementos
   que o app já desenha em HTML puro. Cada elemento vira "host" (data-glass-host) e recebe a
   camada de vidro por um portal React: o HTML, os eventos e o estado do app não são tocados.
   Os valores do cartão vêm de glass-card.tsx (CARD_OPTICS / DARK) e do botão de glass-button.tsx. */
import { createElement, StrictMode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { GlassLayer, type GlassOptics } from '../kit/glass-layer'

type Cfg = { material: 'clear' | 'tinted'; kind: 'card' | 'button' | 'shell'; tint?: number }

/* ---- o que vira vidro (seletores do app) ---- */
const CARDS = 'main .gcard, main .card, main .kpi, main .fbox, main .ex-sit, main .acid, main .ex-strip, .pop, .mbox, .pal-box, .lg-card'
const BUTTONS_CLEAR = '.btn.alt, .btn.sm, .menu, .tema, .sino, .cfg, .eu, .busca, .voltar, .ftog, .seg button, .stbtns button, .qa button, .ans button, .ex-tabs button, .stcards button, .ex-fsel select, .acbox button'
const BUTTONS_TINTED = '.btn, .fchip'
const SHELL = '.nav-in, #drawer, .top'

/* ---- valores de glass-card.tsx ---- */
const CARD_OPTICS: GlassOptics = {
  bendMode: 'radial', borderColor: '#000000', borderAlpha: 0, borderWidth: 0.95, outlineColor: '#000000', outlineAlpha: 0, outlineWidth: 0.1,
  frostMix: 1, frostEdge: 1, saturation: 1.5, refraction: 1, bendDepth: 0.7, bendCurve: 12, dispersion: 0, magnify: 0, light: 0, cursorLight: false, shadow: 0,
}
const cssVar = (n: string, d: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d
const isDark = () => matchMedia('(prefers-color-scheme: dark)').matches ? document.documentElement.dataset.theme !== 'light' : document.documentElement.dataset.theme === 'dark'

function cfgOf(el: HTMLElement): Cfg | null {
  if (el.matches(SHELL)) return { material: 'clear', kind: 'shell' }
  const noShell = !!el.closest('.top, #drawer, .nav, .trilha')
  if (el.matches(BUTTONS_CLEAR)) {
    const sel = noShell || el.matches('[aria-pressed="true"], [aria-current="page"], .on')
    return { material: sel ? 'tinted' : 'clear', kind: 'button' }
  }
  if (el.matches(BUTTONS_TINTED)) return { material: 'tinted', kind: 'button' }
  if (el.matches(CARDS)) return { material: 'clear', kind: 'card' }
  return null
}

let seq = 0
const ids = new WeakMap<HTMLElement, number>()
const idOf = (e: HTMLElement) => { let i = ids.get(e); if (!i) ids.set(e, (i = ++seq)); return i }
function Camada({ host, cfg }: { host: HTMLElement; cfg: Cfg }) {
  const dark = isDark()
  const azul = cssVar('--shell-azul', dark ? '#0E4A7E' : '#0F5FA8')
  const optics: GlassOptics | undefined = cfg.kind === 'shell'
    ? { ...CARD_OPTICS, tintColor: azul, dark: { tintColor: azul, tint: 0.9, borderColor: '#ffffff', borderAlpha: 0.25, outlineColor: '#000000', outlineAlpha: 0.1 } }
    : cfg.kind === 'card'
    ? { ...CARD_OPTICS, dark: { tintColor: cssVar('--card', '#1F3652'), tint: 0.62, borderColor: '#ffffff', borderAlpha: 0.3, outlineColor: '#000000', outlineAlpha: 0.17 } }
    : undefined
  return createPortal(
    <GlassLayer
      material={cfg.material}
      tint={cfg.kind === 'card' ? (dark ? 0.62 : 0.8) : cfg.kind === 'shell' ? 0.9 : 0.6}
      blur={cfg.kind === 'button' ? 0 : 3}
      swell={cfg.kind === 'button'}
      pull={cfg.kind === 'button'}
      optics={optics}
    />, host, 'lg')
}

function Ilhas() {
  const [hosts, setHosts] = useState<[HTMLElement, Cfg][]>([])
  useEffect(() => {
    let t = 0
    const varre = () => {
      const all = [...document.querySelectorAll<HTMLElement>([CARDS, BUTTONS_CLEAR, BUTTONS_TINTED, SHELL].join(','))]
      const lista: [HTMLElement, Cfg][] = []
      for (const el of all) {
        if (el.closest('[data-glass-skip]')) continue
        const c = cfgOf(el); if (!c) continue
        el.setAttribute('data-glass-host', '')
        lista.push([el, c])
      }
      setHosts(lista)
    }
    const agenda = () => { clearTimeout(t); t = window.setTimeout(varre, 90) }
    const mo = new MutationObserver(agenda)
    mo.observe(document.body, { childList: true })
    const app = document.getElementById('app'); if (app) mo.observe(app, { childList: true })
    const dr = document.getElementById('drawer'); if (dr) mo.observe(dr, { childList: true })
    const th = new MutationObserver(agenda); th.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    document.addEventListener('click', agenda, true)
    varre()
    return () => { mo.disconnect(); th.disconnect(); document.removeEventListener('click', agenda, true) }
  }, [])
  return <>{hosts.map(([h, c]) => <Camada key={idOf(h) + c.material} host={h} cfg={c} />)}</>
}

/* "Vidro precisa de fundo": formas planas de cor (DOM puro, sem gradiente) atrás do conteúdo. */
function fundo() {
  if (document.getElementById('gl-fundo')) return
  const f = document.createElement('div'); f.id = 'gl-fundo'; f.setAttribute('aria-hidden', 'true')
  f.innerHTML = '<i style="left:-6vw;top:-8vh;width:46vw;height:46vw;background:var(--gl-f1)"></i><i style="right:-10vw;top:12vh;width:38vw;height:38vw;background:var(--gl-f2)"></i><i style="left:30vw;bottom:-18vh;width:42vw;height:42vw;background:var(--gl-f3)"></i><b style="left:-10vw;top:46vh;width:130vw;height:9vh;background:var(--gl-f4)"></b>'
  document.body.prepend(f)
}
export function montaIlhas() {
  if (document.documentElement.dataset.glassUi) return
  const cv = document.createElement('canvas')
  if (!cv.getContext('webgl2') || matchMedia('(prefers-reduced-transparency: reduce)').matches) return   // sem WebGL2: fica o vidro em CSS
  document.documentElement.dataset.glassUi = '1'
  fundo()
  const raiz = document.createElement('div'); raiz.id = 'glass-ilhas'; raiz.hidden = true; document.body.append(raiz)
  createRoot(raiz).render(createElement(StrictMode, null, createElement(Ilhas)))
}
;(window as any).montaIlhas = montaIlhas
setTimeout(montaIlhas, 1800)
