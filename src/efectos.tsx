import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

export const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const puntero = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/* Scroll suave (Lenis) sincronizado con ScrollTrigger */
export function ScrollSuave() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (sinMovimiento()) return
    const lenis = new Lenis({ lerp: 0.1 })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
    ;(window as unknown as { lenis?: Lenis }).lenis = lenis
    return () => { gsap.ticker.remove(tick); lenis.destroy() }
  }, [])
  useEffect(() => { window.scrollTo(0, 0); ScrollTrigger.refresh() }, [pathname])
  return null
}

/* Cursor: punto rojo que sigue al ratón y crece sobre enlaces y botones */
export function Cursor() {
  useEffect(() => {
    if (sinMovimiento() || !puntero()) return
    const c = document.createElement('div'); c.className = 'cursor oculto'
    const t = document.createElement('span'); c.appendChild(t)
    document.body.appendChild(c); document.documentElement.classList.add('con-cursor')
    const x = gsap.quickTo(c, 'x', { duration: .35, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: .35, ease: 'power3' })
    const mover = (e: MouseEvent) => {
      x(e.clientX); y(e.clientY); c.classList.remove('oculto')
      const el = (e.target as HTMLElement).closest('a,button,label.check,select,summary,.card.click')
      c.classList.toggle('grande', !!el)
      t.textContent = el?.matches('.card.click') ? 'Ver' : ''
    }
    const fuera = () => c.classList.add('oculto'), dentro = () => c.classList.remove('oculto')
    addEventListener('mousemove', mover); document.addEventListener('mouseleave', fuera); document.addEventListener('mouseenter', dentro)
    return () => { removeEventListener('mousemove', mover); document.removeEventListener('mouseleave', fuera); document.removeEventListener('mouseenter', dentro); c.remove(); document.documentElement.classList.remove('con-cursor') }
  }, [])
  return null
}

/* Pantalla de carga: rejilla de puntos, porcentaje y barra roja (una vez por sesión) */
export function Cargando({ alAcabar }: { alAcabar: () => void }) {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    let visto = false
    try { visto = sessionStorage.getItem('dosa-carga') === '1' } catch { /* sin almacenamiento */ }
    if (visto || sinMovimiento()) { alAcabar(); return }
    const o = { v: 0 }
    const tl = gsap.timeline()
    tl.to(o, { v: 100, duration: 1.7, ease: 'power2.inOut', onUpdate: () => setPct(Math.round(o.v)) })
      .to('.carga .barra', { scaleX: 1, duration: 1.7, ease: 'power2.inOut' }, 0)
      .to('.carga .franja-c', { scaleY: 0, duration: .7, ease: 'expo.inOut', stagger: .06, transformOrigin: 'top' }, '+=.15')
      .to('.carga .info', { opacity: 0, duration: .2 }, '<')
      .add(() => { try { sessionStorage.setItem('dosa-carga', '1') } catch { /* nada */ } alAcabar() }, '-=.35')
      .set('.carga', { display: 'none' })
    return () => { tl.kill() }
  }, [alAcabar])
  return (
    <div className="carga" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(i => <div key={i} className="franja-c" />)}
      <div className="info">
        <span className="marca-c">SALESIANOS DOSA · ALUMNI</span>
        <span className="pct">Cargando<br /><b>{pct}%</b></span>
        <span className="pista-barra"><span className="barra" /></span>
      </div>
    </div>
  )
}

/* Píldoras en marcha: cápsula con píldoras que avanzan sin fin */
export function Pildoras({ color = 'var(--rojo)', n = 10 }: { color?: string; n?: number }) {
  return (
    <span className="pildoras" style={{ borderColor: color }} aria-hidden="true">
      <span className="pista-p">{Array.from({ length: n * 2 }, (_, i) => <i key={i} style={{ background: i % 3 === 1 ? 'transparent' : color, borderColor: color }} />)}</span>
    </span>
  )
}

/* Inclinación 3D al pasar el ratón */
export function inclinar(sel: string, raiz: HTMLElement | Document = document) {
  if (sinMovimiento() || !puntero()) return () => {}
  const els = Array.from(raiz.querySelectorAll<HTMLElement>(sel))
  const off: (() => void)[] = []
  els.forEach(el => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(el, 'rotationY', { duration: .5, ease: 'power3' })
    gsap.set(el, { transformPerspective: 800 })
    const m = (e: MouseEvent) => { const r = el.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 14); rx(-((e.clientY - r.top) / r.height - .5) * 14) }
    const l = () => { rx(0); ry(0) }
    el.addEventListener('mousemove', m); el.addEventListener('mouseleave', l)
    off.push(() => { el.removeEventListener('mousemove', m); el.removeEventListener('mouseleave', l) })
  })
  return () => off.forEach(f => f())
}

/* Revelado de caja: un bloque rojo barre el texto y lo descubre */
export function revelarCaja(el: Element, delay = 0, scroll = false) {
  const caja = document.createElement('span'); caja.className = 'caja-rev'
  ;(el as HTMLElement).classList.add('con-caja'); el.appendChild(caja)
  const tl = gsap.timeline({ delay, scrollTrigger: scroll ? { trigger: el, start: 'top 85%' } : undefined })
  tl.set(el, { '--vis': 0 })
    .fromTo(caja, { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: .45, ease: 'power3.inOut' })
    .set(el, { '--vis': 1 })
    .to(caja, { scaleX: 0, transformOrigin: 'right', duration: .45, ease: 'power3.inOut' })
  return tl
}

/* Foto que aparece en franjas horizontales */
export function franjasFoto(img: HTMLElement, delay = 0) {
  const p = img.parentElement!; const N = 6
  const capa = document.createElement('div'); capa.className = 'capa-franjas'
  for (let i = 0; i < N; i++) { const s = document.createElement('span'); capa.appendChild(s) }
  p.appendChild(capa)
  return gsap.to(capa.children, { scaleY: 0, duration: .7, ease: 'expo.inOut', stagger: { each: .05, from: 'random' }, delay, onComplete: () => capa.remove() })
}
