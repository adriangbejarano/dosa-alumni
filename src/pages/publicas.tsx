import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
import { Cargando, Pildoras, franjasFoto, inclinar, revelarCaja, sinMovimiento } from '../efectos'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { CICLOS, ETAPAS, errorES, supabase } from '../lib'

const INICIO = { alumni: '/app', empresa: '/empresa', admin: '/admin' } as const

function Cabecera() {
  const { perfil } = useAuth()
  return (
    <header className="top" style={{ position: 'sticky' }}>
      <div className="in">
        <Link to="/" className="marca"><img src="/logo-rojo-fill.svg" alt="Salesianos Domingo Savio" /><span className="tag">ALUMNI</span></Link>
        <div style={{ flex: 1 }} />
        {perfil?.estado === 'aprobado'
          ? <Link className="btn b-rojo b-mini" to={INICIO[perfil.rol]}>Ir a mi área →</Link>
          : <div className="fila"><Link className="btn b-linea b-mini" to="/entrar">Entrar</Link><Link className="btn b-rojo b-mini" to="/registro">Unirme</Link></div>}
      </div>
    </header>
  )
}

function Pie() {
  return (
    <footer className="pie"><div className="in">
      <span>© {new Date().getFullYear()} Salesianos Santo Domingo Savio · C/ Santo Domingo Savio, 2 · 28017 Madrid</span>
      <span className="fila"><a href="https://salesianosdosa.com/aviso-legal/">Aviso legal</a><a href="https://salesianosdosa.com/politica-de-privacidad/">Privacidad</a><a href="https://salesianosdosa.com">salesianosdosa.com</a></span>
    </div></footer>
  )
}

export function Landing() {
  const [tab, setTab] = useState<'alumni' | 'empresas'>('alumni')
  const raiz = useRef<HTMLDivElement>(null)
  const intro = useRef<gsap.core.Timeline | null>(null)
  const [listo, setListo] = useState(false)
  const acabar = useCallback(() => setListo(true), [])
  useEffect(() => { if (listo) intro.current?.play() }, [listo])
  useEffect(() => {
    if (sinMovimiento()) return
    let quitarTilt = () => {}
    const ctx = gsap.context(() => {
      const t = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } })
      intro.current = t
      t.add(revelarCaja(raiz.current!.querySelector('.hero .kicker')!), 0)
      t.from('.hero h1 .ln > *', { yPercent: 105, duration: 1, stagger: .12 }, '-=.2')
        .from('.hero p, .hero .fila, .hero .badges span', { y: 18, opacity: 0, duration: .6, stagger: .06 }, '-=.6')
        .from('.retratos .ret', { y: 120, opacity: 0, rotate: () => gsap.utils.random(-6, 6), duration: 1, stagger: .1, ease: 'back.out(1.3)' }, '-=.6')
      gsap.utils.toArray<HTMLElement>('.retratos img').forEach((img, i) => t.add(franjasFoto(img), 1.1 + i * .12))
      t.from('.hero .pildoras', { scaleX: 0, transformOrigin: 'left', duration: .6, ease: 'power3.out', stagger: .1 }, 1)
        .from('.mock .flota', { scale: .7, opacity: 0, duration: .6, stagger: .15, ease: 'back.out(2)' }, '-=.4')
      gsap.to('.mock .flota', { y: -8, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut', stagger: .5 })
      gsap.utils.toArray<HTMLElement>('.retratos .ret').forEach((img, i) => gsap.to(img, { yPercent: [-6, 6, -10, 4][i], ease: 'none', scrollTrigger: { trigger: '.mock', start: 'top bottom', end: 'bottom top', scrub: true } }))
      const cinta = gsap.to('.cinta .pista', { xPercent: -50, duration: 32, ease: 'none', repeat: -1 })
      ScrollTrigger.create({ onUpdate: s => { gsap.to(cinta, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 400, 4), duration: .2, overwrite: true, onComplete: () => { gsap.to(cinta, { timeScale: 1, duration: 1 }) } }) } })
      gsap.utils.toArray<HTMLElement>('.aparece').forEach(el => gsap.from(el, { y: 50, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } }))
      gsap.utils.toArray<HTMLElement>('.cifra b').forEach(b => {
        const n = Number(b.dataset.n), o = { v: b.dataset.y ? 1900 : 0 }
        const pinta = () => { const v = Math.round(o.v); b.textContent = (b.dataset.pre || '') + (b.dataset.y ? v : v.toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)) + (b.dataset.suf || '') }
        pinta(); gsap.to(o, { v: n, duration: 1.8, ease: 'power2.out', onUpdate: pinta, scrollTrigger: { trigger: b, start: 'top 88%' } })
      })
      gsap.utils.toArray<HTMLElement>('.par').forEach(par => {
        gsap.timeline({ scrollTrigger: { trigger: par, start: 'top 82%' } })
          .fromTo(par.querySelector('.viejo'), { '--s': 0 }, { '--s': 1, duration: .6, ease: 'power2.inOut' })
          .to(par.querySelector('.viejo'), { opacity: .45, duration: .3 }, '<.3')
          .from(par.querySelector('.nuevo'), { y: 24, opacity: 0, duration: .6, ease: 'power3.out' }, '<')
      })
      gsap.utils.toArray<HTMLElement>('main .kicker, .franja .kicker').forEach(k => revelarCaja(k, 0, true))
      gsap.from('.cierre h2 .ln > *', { yPercent: 105, duration: 1, stagger: .1, ease: 'power4.out', scrollTrigger: { trigger: '.cierre', start: 'top 75%' } })
    }, raiz)
    quitarTilt = inclinar('.retratos .ret, .mock .flota, .panel .flota', raiz.current!)
    return () => { quitarTilt(); ctx.revert() }
  }, [])
  return (
    <div ref={raiz}>
      <Cargando alAcabar={acabar} />
      <Cabecera />
      <section className="hero"><div className="in">
        <div className="fila" style={{ gap: 14 }}><span className="kicker">🎓 La red de antiguos alumnos de DOSA</span><Pildoras /><Pildoras color="var(--tinta)" n={8} /></div>
        <h1 className="mt"><span className="ln"><span>Tu casa</span></span><span className="ln"><em>sigue abierta.</em></span></h1>
        <p>Empleo, ventajas, eventos y la gente con la que creciste. DOSA Alumni es la red de antiguos alumnos de Salesianos Santo Domingo Savio.</p>
        <div className="fila mt">
          <Link className="btn b-rojo" to="/registro">Unirme a DOSA Alumni</Link>
          <Link className="btn b-linea" to="/registro?tipo=empresa">Soy empresa</Link>
        </div>
        <div className="badges mt">
          <span>💼 Bolsa de empleo</span><span>🎁 Ventajas exclusivas</span><span>📅 Eventos y reencuentros</span><span>👥 Directorio</span>
        </div>
        <div className="mock mt2" style={{ maxWidth: 940, margin: '50px auto 0' }}>
          <div className="retratos">{['fp-dam', 'fp-marketing', 'fp-teleco', 'fp-diseno'].map(f => <div className="ret" key={f}><img src={'/' + f + '.jpg'} alt="" /></div>)}</div>
          <div className="flota f1" style={{ left: '-2%', bottom: '22%', transform: 'rotate(-3deg)' }}><span className="ico">💼</span><div style={{ textAlign: 'left' }}><b>Técnico/a de mantenimiento</b><small>Empresa colaboradora · Madrid</small></div></div>
          <div className="flota" style={{ right: '-2%', top: '40%', transform: 'rotate(2deg)' }}><span className="ico">⭐</span><div style={{ textAlign: 'left' }}><b>¡Te han preseleccionado!</b><small>Desarrollador/a junior · DAM</small></div></div>
          <div className="flota f3" style={{ left: '34%', bottom: '-6%' }}><span className="ico">🎉</span><div style={{ textAlign: 'left' }}><b>Encuentro Alumni</b><small>Patio del cole · ¡apúntate!</small></div></div>
        </div>
      </div></section>

      <div className="cinta" aria-hidden="true"><div className="pista">{[0, 1].map(k => <span key={k}>{['Marketing y Publicidad', 'DAM', 'Mecatrónica', 'Telecomunicaciones', 'Soldadura y Calderería', 'Mecanizado', 'Guía en el Medio Natural', 'SMR', 'Instalaciones Eléctricas', 'TSEAS', 'Diseño en Fabricación Mecánica', 'Construcciones Metálicas', 'Mantenimiento Electromecánico'].map(c => <i key={c}>{c}</i>)}</span>)}</div></div>

      <section className="franja aparece">
        <div className="fila" style={{ gap: 14 }}><span className="kicker">Desde 1947</span><Pildoras color="var(--tinta)" n={8} /></div>
        <div className="cifras mt">
          <div className="cifra"><b data-n="1947" data-y="1">1947</b><span>Doce chavales y dos balones: así empezó la casa</span></div>
          <div className="cifra"><b data-n="1400" data-pre="+">+1.400</b><span>Alumnos en el cole hoy</span></div>
          <div className="cifra"><b data-n="18">18</b><span>Ciclos de Formación Profesional</span></div>
          <div className="cifra"><b data-n="0" data-suf=" €">0 €</b><span>Lo que cuesta unirse</span></div>
        </div>
      </section>

      <section className="franja aparece" style={{ textAlign: 'center' }}>
        <h2 className="h2">Una red pensada para <span className="r">los dos lados</span></h2>
        <p className="lead" style={{ margin: '14px auto 0' }}>Antiguos alumnos que buscan su siguiente paso y empresas que buscan buena gente formada en DOSA.</p>
        <div className="tabs mt"><button className={tab === 'alumni' ? 'on' : ''} onClick={() => setTab('alumni')}>🎓 Para alumni</button><button className={tab === 'empresas' ? 'on' : ''} onClick={() => setTab('empresas')}>🏢 Para empresas</button></div>
        <div className="panel mt" style={{ textAlign: 'left' }}>
          {tab === 'alumni' ? (
            <div className="g2" style={{ alignItems: 'center' }}>
              <div>
                <span className="kicker">Alumni</span>
                <h2 className="h2 mt1">Tu cole te sigue <span className="r">echando una mano</span></h2>
                <p className="lead mt1">Ofertas de empleo y prácticas de empresas que conocen nuestra FP, ventajas solo para alumni y una comunidad para reencontrarte con tu promoción.</p>
                <div className="fila mt"><span className="chip rojo">💼 Ofertas para tu ciclo</span><span className="chip rojo">📄 Tu CV, listo para enviar</span><span className="chip rojo">🎁 Descuentos</span><span className="chip rojo">📅 Eventos</span></div>
                <Link className="btn b-rojo mt" to="/registro">Crear mi cuenta</Link>
              </div>
              <div className="g2" style={{ gap: 12 }}>
                {[['💼', 'Empleo', 'Ofertas filtradas por tu ciclo'], ['📨', 'Candidaturas', 'Sigue el estado de cada una'], ['🎁', 'Ventajas', 'Formación y descuentos'], ['👥', 'Directorio', 'Encuentra a tu promoción']].map(([e, t, p]) => (
                  <div key={t} className="flota" style={{ flexDirection: 'column', alignItems: 'flex-start' }}><span className="ico">{e}</span><b>{t}</b><small>{p}</small></div>))}
              </div>
            </div>
          ) : (
            <div className="g2" style={{ alignItems: 'center' }}>
              <div>
                <span className="kicker">Empresas</span>
                <h2 className="h2 mt1">Talento formado <span className="r">en nuestros talleres</span></h2>
                <p className="lead mt1">Publica ofertas de empleo o prácticas, recibe candidaturas de antiguos alumnos con su CV y gestiona el proceso desde un único panel.</p>
                <div className="fila mt"><span className="chip rojo">📝 Publica en minutos</span><span className="chip rojo">🎯 Por ciclo formativo</span><span className="chip rojo">📄 CV en PDF</span><span className="chip rojo">✅ Sin coste</span></div>
                <Link className="btn b-rojo mt" to="/registro?tipo=empresa">Registrar mi empresa</Link>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                {[['1', 'Registra tu empresa', 'El equipo de DOSA valida el alta.'], ['2', 'Publica tus ofertas', 'Indica a qué ciclos van dirigidas.'], ['3', 'Recibe candidaturas', 'Revisa CV y marca a quién preseleccionas.']].map(([n, t, p]) => (
                  <div key={n} className="flota"><span className="num">{n}</span><div><b>{t}</b><small>{p}</small></div></div>))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="franja">
        <span className="kicker">Para empresas</span>
        <h2 className="h2 mt1">Contrata a gente <span className="r">que ya conoces</span></h2>
        <div className="antes mt">
          {[['Publicar en un portal y recibir 300 CV', 'Candidatos de tu sector, filtrados por ciclo'], ['Entrevistar a ciegas', 'Perfil, mensaje y CV en PDF en un clic'], ['Pagar por cada anuncio', 'Gratis para empresas colaboradoras'], ['Correos sueltos y hojas de cálculo', 'Un panel para todo el proceso']].map(([a, b]) => (
            <div className="par" key={a}><span className="viejo">{a}</span><span className="flecha">→</span><span className="nuevo">{b}</span></div>))}
        </div>
      </section>

      <section className="franja cierre" style={{ paddingTop: 0 }}>
        <div className="panel rojo g2" style={{ alignItems: 'center' }}>
          <div>
            <h2 className="h2"><span className="ln"><span>Una vez de DOSA,</span></span><span className="ln"><span>siempre de DOSA ❤️</span></span></h2>
            <p className="lead mt1">Buenos cristianos y honrados ciudadanos… y también buenos profesionales. Únete y sigue creciendo con nosotros.</p>
          </div>
          <div className="fila" style={{ justifyContent: 'flex-end' }}><Link className="btn b-blanco" to="/registro">Unirme</Link><Link className="btn b-linea" to="/entrar">Ya tengo cuenta</Link></div>
        </div>
      </section>

      <section className="franja faq" style={{ paddingTop: 0, maxWidth: 860 }}>
        <h2 className="h2" style={{ textAlign: 'center', marginBottom: 26 }}>Preguntas frecuentes</h2>
        <details><summary>¿Quién puede unirse?</summary><p>Cualquier antiguo alumno o alumna de Salesianos Santo Domingo Savio, sobre todo de Formación Profesional. Revisamos cada alta para que la red sea solo de gente de DOSA.</p></details>
        <details><summary>¿Cuánto cuesta?</summary><p>Nada. DOSA Alumni es gratuito para antiguos alumnos y para las empresas que publican ofertas.</p></details>
        <details><summary>¿Quién ve mi CV y mis datos?</summary><p>Tu CV solo lo ven las empresas a cuyas ofertas te apuntas y el equipo de DOSA. En el directorio solo apareces si tú lo activas.</p></details>
        <details><summary>¿Cuánto tarda la validación?</summary><p>Normalmente unos pocos días laborables. Te avisaremos por correo y, mientras, podrás completar tu perfil.</p></details>
      </section>
      <Pie />
    </div>
  )
}

function MarcoAuth({ titulo, children }: { titulo: ReactNode; children: ReactNode }) {
  return (
    <div className="auth">
      <div className="lado">
        <Link to="/"><img src="/logo-blanco-fill.svg" alt="Salesianos Domingo Savio" /></Link>
        <div>
          <span className="kicker" style={{ color: '#cbbfc1' }}>DOSA Alumni</span>
          <h1 style={{ fontSize: 'clamp(40px,4.6vw,64px)', marginTop: 16 }}>Una vez de DOSA,<br />siempre de DOSA.</h1>
        </div>
        <small style={{ opacity: .8 }}>Salesianos Santo Domingo Savio · Madrid</small>
      </div>
      <div className="caja"><div>
        <h2 className="h2" style={{ marginBottom: 20 }}>{titulo}</h2>
        {children}
      </div></div>
    </div>
  )
}

export function Login() {
  const { perfil, session } = useAuth()
  const nav = useNavigate()
  const loc = useLocation() as { state?: { desde?: string } }
  const [email, setEmail] = useState(''), [clave, setClave] = useState('')
  const [err, setErr] = useState(''), [env, setEnv] = useState(false)
  if (session && perfil) return <Navigate to={perfil.estado === 'aprobado' ? (loc.state?.desde || INICIO[perfil.rol]) : '/pendiente'} replace />
  async function enviar(e: FormEvent) {
    e.preventDefault(); setErr(''); setEnv(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: clave })
    setEnv(false)
    if (error) setErr(errorES(error.message)); else nav('/entrar', { replace: true, state: loc.state })
  }
  return (
    <MarcoAuth titulo={<>¡Hola de <span className="r">nuevo</span>! 👋</>}>
      <form className="form" onSubmit={enviar}>
        <label className="campo">Correo electrónico<input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label>
        <label className="campo">Contraseña<input type="password" required value={clave} onChange={e => setClave(e.target.value)} autoComplete="current-password" /></label>
        {err && <div className="aviso">{err}</div>}
        <button className="btn b-rojo" disabled={env}>{env ? 'Entrando…' : 'Entrar'}</button>
        <div className="entre" style={{ fontSize: 14 }}><Link to="/recuperar">¿Has olvidado la contraseña?</Link><Link to="/registro" className="r"><b>Crear cuenta</b></Link></div>
      </form>
    </MarcoAuth>
  )
}

export function Registro() {
  const params = new URLSearchParams(useLocation().search)
  const [tipo, setTipo] = useState<'alumni' | 'empresa'>(params.get('tipo') === 'empresa' ? 'empresa' : 'alumni')
  const [f, setF] = useState<Record<string, string>>({ etapa: 'FP Grado Superior' })
  const [rgpd, setRgpd] = useState(false)
  const [err, setErr] = useState(''), [ok, setOk] = useState(false), [env, setEnv] = useState(false)
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function enviar(e: FormEvent) {
    e.preventDefault(); setErr('')
    if ((f.clave || '').length < 8) return setErr('La contraseña debe tener al menos 8 caracteres.')
    if (f.clave !== f.clave2) return setErr('Las contraseñas no coinciden.')
    setEnv(true)
    const meta = tipo === 'alumni'
      ? { rol: 'alumni', nombre: f.nombre, apellidos: f.apellidos, telefono: f.telefono, etapa: f.etapa, ciclo: f.ciclo, promocion: f.promocion }
      : { rol: 'empresa', nombre: f.nombre, apellidos: f.apellidos, telefono: f.telefono, razon_social: f.razon_social, cif: f.cif, sector: f.sector, web: f.web, ciudad: f.ciudad, cargo: f.cargo }
    const { error } = await supabase.auth.signUp({ email: (f.email || '').trim(), password: f.clave, options: { data: meta, emailRedirectTo: location.origin + '/entrar' } })
    setEnv(false)
    if (error) setErr(errorES(error.message)); else setOk(true)
  }

  if (ok) return (
    <MarcoAuth titulo={<>¡Casi <span className="r">estás</span>! 📬</>}>
      <div className="aviso ok">Te hemos enviado un correo para confirmar tu dirección. Después, el equipo de DOSA revisará tu alta y te daremos acceso.</div>
      <Link className="btn b-linea mt" to="/entrar">Ir a entrar</Link>
    </MarcoAuth>
  )

  const ciclos = CICLOS[f.etapa] || []
  return (
    <MarcoAuth titulo={<>Únete a <span className="r">DOSA Alumni</span></>}>
      <div className="seg" style={{ marginBottom: 20 }}>
        <button type="button" className={tipo === 'alumni' ? 'on' : ''} onClick={() => setTipo('alumni')}>🎓 Soy antiguo alumno/a</button>
        <button type="button" className={tipo === 'empresa' ? 'on' : ''} onClick={() => setTipo('empresa')}>🏢 Soy empresa</button>
      </div>
      <form className="form" onSubmit={enviar}>
        {tipo === 'empresa' && <>
          <div className="g2"><label className="campo">Empresa<input type="text" required value={f.razon_social || ''} onChange={set('razon_social')} /></label>
            <label className="campo">CIF<input type="text" required value={f.cif || ''} onChange={set('cif')} /></label></div>
          <div className="g2"><label className="campo">Sector<input type="text" value={f.sector || ''} onChange={set('sector')} /></label>
            <label className="campo">Ciudad<input type="text" value={f.ciudad || ''} onChange={set('ciudad')} /></label></div>
          <label className="campo">Web<input type="url" placeholder="https://" value={f.web || ''} onChange={set('web')} /></label>
        </>}
        <div className="g2"><label className="campo">{tipo === 'empresa' ? 'Nombre de contacto' : 'Nombre'}<input type="text" required value={f.nombre || ''} onChange={set('nombre')} autoComplete="given-name" /></label>
          <label className="campo">Apellidos<input type="text" required value={f.apellidos || ''} onChange={set('apellidos')} autoComplete="family-name" /></label></div>
        {tipo === 'empresa' && <label className="campo">Cargo<input type="text" value={f.cargo || ''} onChange={set('cargo')} /></label>}
        {tipo === 'alumni' && <>
          <div className="g2"><label className="campo">Etapa que terminaste<select value={f.etapa} onChange={e => setF({ ...f, etapa: e.target.value, ciclo: '' })}>{ETAPAS.map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="campo">Año de salida<input type="number" min={1950} max={2030} required value={f.promocion || ''} onChange={set('promocion')} /></label></div>
          {ciclos.length > 1 && <label className="campo">Ciclo o modalidad<select required value={f.ciclo || ''} onChange={set('ciclo')}><option value="">Elige…</option>{ciclos.map(x => <option key={x}>{x}</option>)}</select></label>}
        </>}
        <div className="g2"><label className="campo">Correo electrónico<input type="email" required value={f.email || ''} onChange={set('email')} autoComplete="email" /></label>
          <label className="campo">Teléfono <small>(opcional)</small><input type="tel" value={f.telefono || ''} onChange={set('telefono')} /></label></div>
        <div className="g2"><label className="campo">Contraseña<input type="password" required minLength={8} value={f.clave || ''} onChange={set('clave')} autoComplete="new-password" /></label>
          <label className="campo">Repite la contraseña<input type="password" required value={f.clave2 || ''} onChange={set('clave2')} autoComplete="new-password" /></label></div>
        <label className="check"><input type="checkbox" checked={rgpd} onChange={e => setRgpd(e.target.checked)} required />
          <span>He leído la <a className="r" href="https://salesianosdosa.com/politica-de-privacidad/" target="_blank" rel="noreferrer">política de privacidad</a> y acepto que Salesianos Santo Domingo Savio trate mis datos para gestionar DOSA Alumni{tipo === 'alumni' ? ' y, si me apunto a una oferta, los comparta con esa empresa' : ''}.</span></label>
        {err && <div className="aviso">{err}</div>}
        <button className="btn b-rojo" disabled={env || !rgpd}>{env ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        <p style={{ fontSize: 14, color: 'var(--gris)', margin: 0 }}>¿Ya tienes cuenta? <Link to="/entrar" className="r"><b>Entra</b></Link></p>
      </form>
    </MarcoAuth>
  )
}

export function Recuperar() {
  const [email, setEmail] = useState(''), [ok, setOk] = useState(false), [err, setErr] = useState('')
  async function enviar(e: FormEvent) {
    e.preventDefault(); setErr('')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + '/nueva-clave' })
    if (error) setErr(errorES(error.message)); else setOk(true)
  }
  return (
    <MarcoAuth titulo={<>Recuperar <span className="r">contraseña</span></>}>
      {ok ? <div className="aviso ok">Si el correo está registrado, recibirás un enlace para crear una contraseña nueva.</div> : (
        <form className="form" onSubmit={enviar}>
          <label className="campo">Correo electrónico<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
          {err && <div className="aviso">{err}</div>}
          <button className="btn b-rojo">Enviar enlace</button>
        </form>)}
      <p style={{ fontSize: 14 }}><Link to="/entrar">← Volver</Link></p>
    </MarcoAuth>
  )
}

export function NuevaClave() {
  const [c, setC] = useState(''), [ok, setOk] = useState(false), [err, setErr] = useState('')
  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (c.length < 8) return setErr('La contraseña debe tener al menos 8 caracteres.')
    const { error } = await supabase.auth.updateUser({ password: c })
    if (error) setErr(errorES(error.message)); else setOk(true)
  }
  return (
    <MarcoAuth titulo={<>Nueva <span className="r">contraseña</span></>}>
      {ok ? <><div className="aviso ok">¡Listo! Ya puedes usar tu nueva contraseña.</div><Link className="btn b-rojo mt" to="/entrar">Entrar</Link></> : (
        <form className="form" onSubmit={enviar}>
          <label className="campo">Nueva contraseña<input type="password" required value={c} onChange={e => setC(e.target.value)} autoComplete="new-password" /></label>
          {err && <div className="aviso">{err}</div>}
          <button className="btn b-rojo">Guardar</button>
        </form>)}
    </MarcoAuth>
  )
}

export function Pendiente() {
  const { session, perfil, cargando, salir, recargar } = useAuth()
  useEffect(() => { const t = setInterval(recargar, 30000); return () => clearInterval(t) }, [recargar])
  if (cargando) return <div className="cargando">Cargando…</div>
  if (!session) return <Navigate to="/entrar" replace />
  if (perfil?.estado === 'aprobado') return <Navigate to={INICIO[perfil.rol]} replace />
  const txt = perfil?.estado === 'rechazado' ? 'No hemos podido validar tu alta. Si crees que es un error, escríbenos a colegio@domingosavio.com.'
    : perfil?.estado === 'bloqueado' ? 'Tu cuenta está bloqueada. Escríbenos a colegio@domingosavio.com.'
    : 'El equipo de DOSA está revisando tu alta. En cuanto la aprobemos podrás entrar con tu correo y contraseña.'
  return (
    <MarcoAuth titulo={perfil?.estado === 'pendiente' || !perfil ? <>Tu alta está <span className="r">en revisión</span> ⏳</> : <>Cuenta <span className="r">no disponible</span></>}>
      <div className={'aviso ' + (perfil?.estado === 'pendiente' ? 'info' : '')}>{txt}</div>
      {perfil?.nota_admin && <div className="aviso info mt1"><b>Nota del equipo:</b> {perfil.nota_admin}</div>}
      <div className="fila mt"><button className="btn b-rojo" onClick={recargar}>Comprobar de nuevo</button><button className="btn b-linea" onClick={salir}>Salir</button></div>
    </MarcoAuth>
  )
}
