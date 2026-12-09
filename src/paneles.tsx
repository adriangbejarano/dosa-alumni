import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { useAuth } from './auth'
import { ESTADOS_CAND, TIPOS, errorES, fecha, nombreCompleto, supabase, type Alumni, type Candidatura, type Empresa, type Evento, type Oferta, type Perfil, type Ventaja } from './lib'
import { sinMovimiento } from './efectos'

/* ---------- piezas comunes ---------- */
const ORDEN_CAND = ['enviada', 'vista', 'preseleccionada', 'contratada', 'descartada'] as const
const hoy = () => new Date()
const diasDesde = (s: string) => Math.max(0, Math.floor((hoy().getTime() - new Date(s).getTime()) / 864e5))
const saludo = () => { const h = hoy().getHours(); return h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches' }

function Contador({ n, suf = '' }: { n: number; suf?: string }) {
  const [v, setV] = useState(sinMovimiento() ? n : 0)
  useEffect(() => {
    if (sinMovimiento()) { setV(n); return }
    const o = { v: 0 }; const t = gsap.to(o, { v: n, duration: 1.2, ease: 'power2.out', onUpdate: () => setV(Math.round(o.v)) })
    return () => { t.kill() }
  }, [n])
  return <>{v.toLocaleString('es-ES')}{suf}</>
}

export function Kpi({ n, t, sub, to, rojo }: { n: number | null; t: string; sub?: string; to?: string; rojo?: boolean }) {
  const c = <><span className="k-t">{t}</span><b className="k-n">{n === null ? '…' : <Contador n={n} />}</b>{sub && <span className="k-s">{sub}</span>}</>
  return to ? <Link to={to} className={'kpi click' + (rojo ? ' rojo' : '')}>{c}</Link> : <div className={'kpi' + (rojo ? ' rojo' : '')}>{c}</div>
}

function Medidor({ pct }: { pct: number }) {
  return <div className="medidor" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: pct + '%' }} /></div>
}

export function Barras({ datos, max }: { datos: [string, number][]; max?: number }) {
  const m = max ?? Math.max(1, ...datos.map(d => d[1]))
  if (!datos.length) return <div className="vacio">Sin datos todavía</div>
  return <div className="barras">{datos.map(([l, v]) => <div key={l} className="barra-f"><span className="bl">{l}</span><span className="bp"><i style={{ width: (v / m * 100) + '%' }} /></span><b>{v}</b></div>)}</div>
}

function Embudo({ cuentas }: { cuentas: Record<string, number> }) {
  const total = ORDEN_CAND.reduce((s, k) => s + (cuentas[k] || 0), 0)
  return (
    <div className="embudo">
      {ORDEN_CAND.map(k => <div key={k} className={'paso-e e-' + k} style={{ flex: Math.max(cuentas[k] || 0, .35) }}><b>{cuentas[k] || 0}</b><span>{ESTADOS_CAND[k].replace(/^\S+\s/, '')}</span></div>)}
      {total === 0 && <p className="nota">Aún no hay candidaturas.</p>}
    </div>
  )
}

function Seguimiento({ estado }: { estado: Candidatura['estado'] }) {
  const pasos = ['enviada', 'vista', 'preseleccionada', 'contratada']
  const i = estado === 'descartada' ? -1 : pasos.indexOf(estado)
  return (
    <div className={'seguimiento' + (estado === 'descartada' ? ' fuera' : '')}>
      {pasos.map((p, k) => <span key={p} className={k <= i ? 'on' : ''}><i />{ESTADOS_CAND[p].replace(/^\S+\s/, '')}</span>)}
    </div>
  )
}

function Bloque({ titulo, accion, children }: { titulo: ReactNode; accion?: ReactNode; children: ReactNode }) {
  return <section className="bloque"><div className="entre bloque-c"><h2 className="h3">{titulo}</h2>{accion}</div>{children}</section>
}

/* ---------- ALUMNI ---------- */
const SEL_OFERTA = '*, empresas(razon_social, sector, web, ciudad, descripcion)'

export function AlumniInicio() {
  const { perfil } = useAuth()
  const [a, setA] = useState<Alumni | null>(null)
  const [ofertas, setOfertas] = useState<Oferta[] | null>(null)
  const [cands, setCands] = useState<(Candidatura & { ofertas: Oferta | null })[]>([])
  const [eventos, setEventos] = useState<Evento[]>([])
  const [mios, setMios] = useState<Set<string>>(new Set())
  const [ventaja, setVentaja] = useState<Ventaja | null>(null)
  useEffect(() => {
    if (!perfil) return
    supabase.from('alumni').select('*').eq('id', perfil.id).single().then(({ data }) => setA(data as Alumni))
    supabase.from('ofertas').select(SEL_OFERTA).eq('estado', 'publicada').order('created_at', { ascending: false }).then(({ data }) => setOfertas((data || []) as Oferta[]))
    supabase.from('candidaturas').select('*, ofertas(*, empresas(razon_social))').order('updated_at', { ascending: false }).then(({ data }) => setCands((data || []) as never))
    supabase.from('eventos').select('*').gte('fecha', new Date().toISOString()).order('fecha').limit(3).then(({ data }) => setEventos((data || []) as Evento[]))
    supabase.from('inscripciones_evento').select('evento_id').then(({ data }) => setMios(new Set((data || []).map(r => r.evento_id as string))))
    supabase.from('ventajas').select('*').order('orden').limit(1).then(({ data }) => setVentaja((data?.[0] as Ventaja) || null))
  }, [perfil])

  const checks: [boolean, string, string][] = a ? [
    [!!a.ciclo || !!a.etapa, 'Tu ciclo y promoción', '/app/perfil'],
    [!!a.cv_path, 'Sube tu CV en PDF', '/app/perfil'],
    [!!a.bio, 'Escribe dos líneas sobre ti', '/app/perfil'],
    [!!a.linkedin, 'Añade tu LinkedIn', '/app/perfil'],
    [!!perfil?.telefono, 'Un teléfono de contacto', '/app/perfil'],
    [a.visible_directorio, 'Aparece en el directorio', '/app/perfil'],
  ] : []
  const hechos = checks.filter(c => c[0]).length
  const pct = checks.length ? Math.round(hechos / checks.length * 100) : 0
  const paraTi = useMemo(() => (ofertas || []).filter(o => !a?.ciclo || o.ciclos.length === 0 || o.ciclos.includes(a.ciclo)), [ofertas, a])
  const nuevas = paraTi.filter(o => diasDesde(o.created_at) <= 7).length
  const yaApuntado = new Set(cands.map(c => c.oferta_id))
  const activas = cands.filter(c => c.estado !== 'descartada' && c.estado !== 'contratada')
  const prox = eventos[0]

  return (
    <>
      <div className="saludo">
        <div>
          <span className="kicker">{saludo()} · {fecha(new Date().toISOString())}</span>
          <h1 className="h1 mt1">¡Hola, <span className="r">{perfil?.nombre || 'alumni'}</span>! 👋</h1>
          <p className="lead mt1">{a?.ciclo ? <>{a.ciclo}{a.promocion ? ' · Promoción ' + a.promocion : ''}. </> : null}{nuevas > 0 ? <>Hay <b>{nuevas} oferta{nuevas > 1 ? 's' : ''} nueva{nuevas > 1 ? 's' : ''}</b> para ti esta semana.</> : 'Esto es lo que se mueve hoy en DOSA Alumni.'}</p>
        </div>
        <div className="fila"><Link className="btn b-rojo" to="/app/ofertas">💼 Ver ofertas</Link><Link className="btn b-linea" to="/app/perfil">Mi perfil</Link></div>
      </div>

      <div className="kpis mt">
        <Kpi n={ofertas ? paraTi.length : null} t="Ofertas para ti" sub={nuevas ? `${nuevas} nuevas esta semana` : 'de tu ciclo'} to="/app/ofertas" rojo />
        <Kpi n={activas.length} t="Candidaturas en marcha" sub={`${cands.length} enviadas en total`} to="/app/candidaturas" />
        <Kpi n={cands.filter(c => c.estado === 'preseleccionada').length} t="Preselecciones" sub="empresas interesadas en ti" to="/app/candidaturas" />
        <Kpi n={mios.size} t="Eventos apuntado" sub={`${eventos.length} próximos`} to="/app/eventos" />
      </div>

      <div className="rejilla mt2">
        <div className="col-a">
          <Bloque titulo={<>Ofertas para <span className="r">ti</span></>} accion={<Link to="/app/ofertas" className="btn b-linea b-mini">Ver todas →</Link>}>
            {ofertas === null ? <div className="cargando">Cargando…</div> : !paraTi.length ? <div className="vacio">Aún no hay ofertas para tu ciclo. Te avisaremos aquí.</div> : (
              <div className="lista-of">{paraTi.slice(0, 5).map(o => (
                <Link key={o.id} to={'/app/ofertas/' + o.id} className="fila-of">
                  <span className="of-ico">{TIPOS[o.tipo].split(' ')[0]}</span>
                  <span className="of-t"><b>{o.titulo}</b><small>{o.empresas?.razon_social}{o.ubicacion ? ' · ' + o.ubicacion : ''}{o.modalidad ? ' · ' + o.modalidad : ''}</small></span>
                  <span className="of-m">{yaApuntado.has(o.id) ? <span className="chip ok">Apuntado/a</span> : diasDesde(o.created_at) <= 7 ? <span className="chip rojo">Nueva</span> : <small>{fecha(o.created_at)}</small>}</span>
                </Link>))}</div>)}
          </Bloque>

          <Bloque titulo={<>Tus <span className="r">candidaturas</span></>} accion={<Link to="/app/candidaturas" className="btn b-linea b-mini">Historial →</Link>}>
            {!cands.length ? <div className="vacio">Cuando te apuntes a una oferta, verás aquí en qué punto está.</div> : (
              <div className="lista-c">{cands.slice(0, 4).map(c => (
                <Link key={c.id} to={'/app/ofertas/' + c.oferta_id} className="card click">
                  <div className="entre"><div><b>{c.ofertas?.titulo || 'Oferta retirada'}</b><div className="sub">{c.ofertas?.empresas?.razon_social}</div></div><small className="sub">{fecha(c.created_at)}</small></div>
                  <Seguimiento estado={c.estado} />
                </Link>))}</div>)}
          </Bloque>
        </div>

        <aside className="col-b">
          <div className="card">
            <div className="entre"><span className="kicker">Tu perfil</span><b className="pct-n">{pct}%</b></div>
            <Medidor pct={pct} />
            <ul className="checks">{checks.map(([ok, t, to]) => <li key={t} className={ok ? 'ok' : ''}>{ok ? <span>✓</span> : <span>○</span>}{ok ? t : <Link to={to}>{t}</Link>}</li>)}</ul>
            {pct < 100 && <p className="sub" style={{ marginTop: 10 }}>Un perfil completo recibe más respuestas de las empresas.</p>}
          </div>

          {prox && (
            <Link to="/app/eventos" className="billete">
              <div className="b-izq"><span>{new Date(prox.fecha).toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')}</span><b>{new Date(prox.fecha).getDate()}</b></div>
              <div className="b-der">
                <span className="kicker">Próximo evento</span>
                <b>{prox.emoji} {prox.titulo}</b>
                <small>{new Date(prox.fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}{prox.lugar ? ' · ' + prox.lugar : ''}</small>
                <span className={'chip ' + (mios.has(prox.id) ? 'ok' : 'rojo')}>{mios.has(prox.id) ? '✓ Apuntado/a' : `Faltan ${Math.max(0, Math.ceil((new Date(prox.fecha).getTime() - Date.now()) / 864e5))} días`}</span>
              </div>
            </Link>)}

          {ventaja && (
            <Link to="/app/ventajas" className="card click roja">
              <span className="kicker" style={{ color: '#fff' }}>Ventaja alumni</span>
              <h3 className="mt1">{ventaja.emoji} {ventaja.titulo}</h3>
              <p>{ventaja.descripcion}</p>
              {ventaja.codigo && <p><b>Código:</b> {ventaja.codigo}</p>}
            </Link>)}
        </aside>
      </div>
    </>
  )
}

/* ---------- EMPRESA ---------- */
type OfEmp = Oferta & { candidaturas: { id: string; estado: string; created_at: string; alumni_id: string }[] }

export function EmpresaInicio() {
  const { perfil } = useAuth()
  const [ofertas, setOfertas] = useState<OfEmp[] | null>(null)
  const [emp, setEmp] = useState<Empresa | null>(null)
  const [err, setErr] = useState('')
  const cargar = () => perfil && supabase.from('ofertas').select('*, candidaturas(id, estado, created_at, alumni_id)').eq('empresa_id', perfil.id).order('created_at', { ascending: false }).then(({ data }) => setOfertas((data || []) as OfEmp[]))
  useEffect(() => { cargar(); if (perfil) supabase.from('empresas').select('*').eq('id', perfil.id).single().then(({ data }) => setEmp(data as Empresa)) }, [perfil])

  const todas = (ofertas || []).flatMap(o => o.candidaturas.map(c => ({ ...c, oferta: o })))
  const cuentas = todas.reduce((m: Record<string, number>, c) => ({ ...m, [c.estado]: (m[c.estado] || 0) + 1 }), {})
  const porRevisar = todas.filter(c => c.estado === 'enviada').sort((x, y) => y.created_at.localeCompare(x.created_at))
  const activas = (ofertas || []).filter(o => o.estado === 'publicada')
  const compl: [boolean, string][] = emp ? [[!!emp.descripcion, 'Descripción de la empresa'], [!!emp.web, 'Web'], [!!emp.sector, 'Sector'], [!!perfil?.telefono, 'Teléfono de contacto']] : []
  const pctE = compl.length ? Math.round(compl.filter(c => c[0]).length / compl.length * 100) : 0

  async function cambiarEstado(o: Oferta, estado: string) {
    const { error } = await supabase.from('ofertas').update({ estado }).eq('id', o.id)
    if (error) setErr(errorES(error.message)); else cargar()
  }
  async function duplicar(o: Oferta) {
    const { id: _i, created_at: _c, empresas: _e, ...resto } = o as Oferta & { candidaturas?: unknown; updated_at?: string }
    const fila = { ...resto, titulo: o.titulo + ' (copia)', estado: 'borrador' } as Record<string, unknown>
    delete fila.candidaturas; delete fila.updated_at
    const { error } = await supabase.from('ofertas').insert(fila)
    if (error) setErr(errorES(error.message)); else cargar()
  }

  return (
    <>
      <div className="saludo">
        <div>
          <span className="kicker">{saludo()} · {emp?.razon_social || 'Empresa'}</span>
          <h1 className="h1 mt1">Encuentra talento <span className="r">DOSA</span></h1>
          <p className="lead mt1">{porRevisar.length ? <>Tienes <b>{porRevisar.length} candidatura{porRevisar.length > 1 ? 's' : ''} sin revisar</b>.</> : 'Todo revisado. ¿Publicamos otra oferta?'}</p>
        </div>
        <div className="fila"><Link className="btn b-rojo" to="/empresa/nueva">➕ Publicar oferta</Link><Link className="btn b-linea" to="/empresa/perfil">Mi empresa</Link></div>
      </div>

      <div className="kpis mt">
        <Kpi n={ofertas ? activas.length : null} t="Ofertas activas" sub={`${(ofertas || []).length} en total`} />
        <Kpi n={todas.length} t="Candidaturas" sub="recibidas" />
        <Kpi n={porRevisar.length} t="Por revisar" sub="sin abrir todavía" rojo />
        <Kpi n={cuentas.contratada || 0} t="Contrataciones" sub="a través de DOSA Alumni" />
      </div>
      {err && <div className="aviso mt">{err}</div>}

      <Bloque titulo={<>Embudo de <span className="r">selección</span></>}>
        <Embudo cuentas={cuentas} />
      </Bloque>

      <div className="rejilla mt2">
        <div className="col-a">
          <Bloque titulo={<>Tus <span className="r">ofertas</span></>} accion={<Link to="/empresa/nueva" className="btn b-linea b-mini">➕ Nueva</Link>}>
            {ofertas === null ? <div className="cargando">Cargando…</div> : !ofertas.length ? <div className="vacio">Aún no has publicado ninguna oferta. <Link to="/empresa/nueva" className="r">Publicar la primera →</Link></div> : (
              <div className="lista-c">{ofertas.map(o => {
                const c = o.candidaturas.reduce((m: Record<string, number>, x) => ({ ...m, [x.estado]: (m[x.estado] || 0) + 1 }), {})
                return (
                  <div key={o.id} className="card">
                    <div className="entre" style={{ alignItems: 'flex-start' }}>
                      <div><div className="fila" style={{ gap: 6 }}><span className={'chip ' + (o.estado === 'publicada' ? 'ok' : '')}>{o.estado === 'publicada' ? '● Publicada' : o.estado === 'borrador' ? 'Borrador' : o.estado === 'cerrada' ? 'Cerrada' : 'Retirada'}</span><span className="chip">{TIPOS[o.tipo]}</span></div>
                        <h3 className="mt1">{o.titulo}</h3><div className="sub">Publicada {diasDesde(o.created_at) === 0 ? 'hoy' : diasDesde(o.created_at) === 1 ? 'ayer' : 'hace ' + diasDesde(o.created_at) + ' días'}{o.cierra_el ? ' · cierra el ' + fecha(o.cierra_el) : ''}</div></div>
                      <Link className="btn b-rojo b-mini" to={`/empresa/ofertas/${o.id}/candidatos`}>👥 {o.candidaturas.length} candidatos</Link>
                    </div>
                    <div className="mini-embudo">{ORDEN_CAND.slice(0, 4).map(k => <span key={k} title={ESTADOS_CAND[k]}><b>{c[k] || 0}</b>{ESTADOS_CAND[k].replace(/^\S+\s/, '')}</span>)}</div>
                    <div className="fila mt1">
                      <Link className="btn b-linea b-mini" to={`/empresa/ofertas/${o.id}`}>Editar</Link>
                      {o.estado === 'publicada' && <button className="btn b-gris b-mini" onClick={() => cambiarEstado(o, 'cerrada')}>🔒 Cerrar</button>}
                      {(o.estado === 'borrador' || o.estado === 'cerrada') && <button className="btn b-gris b-mini" onClick={() => cambiarEstado(o, 'publicada')}>Publicar</button>}
                      <button className="btn b-gris b-mini" onClick={() => duplicar(o)}>Duplicar</button>
                    </div>
                  </div>)
              })}</div>)}
          </Bloque>
        </div>
        <aside className="col-b">
          <div className="card">
            <span className="kicker">Por revisar</span>
            {!porRevisar.length ? <p className="sub mt1">No tienes candidaturas pendientes. 🎉</p> : (
              <ul className="pend">{porRevisar.slice(0, 6).map(c => <li key={c.id}><Link to={`/empresa/ofertas/${c.oferta.id}/candidatos`}><b>{c.oferta.titulo}</b><small>Recibida {diasDesde(c.created_at) === 0 ? 'hoy' : 'hace ' + diasDesde(c.created_at) + ' días'}</small></Link></li>)}</ul>)}
          </div>
          <div className="card">
            <div className="entre"><span className="kicker">Ficha de empresa</span><b className="pct-n">{pctE}%</b></div>
            <Medidor pct={pctE} />
            <ul className="checks">{compl.map(([ok, t]) => <li key={t} className={ok ? 'ok' : ''}><span>{ok ? '✓' : '○'}</span>{ok ? t : <Link to="/empresa/perfil">{t}</Link>}</li>)}</ul>
          </div>
          <div className="card crema">
            <span className="kicker">Consejo</span>
            <p>Las ofertas con salario y ciclos marcados reciben más candidaturas. Marca a quién preseleccionas: el alumno lo ve al momento.</p>
          </div>
        </aside>
      </div>
    </>
  )
}

/* ---------- ADMIN ---------- */
type PerfilFull = Perfil & { alumni: Alumni | null; empresas: Empresa | null }

export function AdminPanel() {
  const [s, setS] = useState<Record<string, number> | null>(null)
  const [pend, setPend] = useState<PerfilFull[]>([])
  const [usuarios, setUsuarios] = useState<PerfilFull[]>([])
  const [cands, setCands] = useState<{ estado: string; created_at: string; updated_at: string; ofertas: { titulo: string; empresas: { razon_social: string } | null } | null; alumni: { perfiles: { nombre: string | null; apellidos: string | null } | null } | null }[]>([])
  const [ofertas, setOfertas] = useState<Oferta[]>([])
  const cargar = () => {
    supabase.rpc('estadisticas').then(({ data }) => setS(data as Record<string, number>))
    supabase.from('perfiles').select('*, alumni(*), empresas(*)').order('created_at', { ascending: false }).then(({ data }) => { const u = (data || []) as PerfilFull[]; setUsuarios(u); setPend(u.filter(x => x.estado === 'pendiente')) })
    supabase.from('candidaturas').select('estado, created_at, updated_at, ofertas(titulo, empresas(razon_social)), alumni(perfiles(nombre, apellidos))').order('updated_at', { ascending: false }).limit(200).then(({ data }) => setCands((data || []) as never))
    supabase.from('ofertas').select('*, empresas(razon_social)').order('created_at', { ascending: false }).limit(200).then(({ data }) => setOfertas((data || []) as Oferta[]))
  }
  useEffect(() => { cargar() }, [])
  async function decidir(u: Perfil, estado: 'aprobado' | 'rechazado') {
    const { error } = await supabase.from('perfiles').update({ estado }).eq('id', u.id)
    if (error) alert(errorES(error.message)); else cargar()
  }
  const alumni = usuarios.filter(u => u.rol === 'alumni' && u.estado === 'aprobado')
  const porCiclo = Object.entries(alumni.reduce((m: Record<string, number>, u) => { const k = u.alumni?.ciclo || u.alumni?.etapa || 'Sin indicar'; return { ...m, [k]: (m[k] || 0) + 1 } }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8)
  const porProm = Object.entries(alumni.reduce((m: Record<string, number>, u) => { const p = u.alumni?.promocion; if (!p) return m; const k = String(Math.floor(p / 5) * 5) + '–' + (Math.floor(p / 5) * 5 + 4); return { ...m, [k]: (m[k] || 0) + 1 } }, {})).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6)
  const cuentas = cands.reduce((m: Record<string, number>, c) => ({ ...m, [c.estado]: (m[c.estado] || 0) + 1 }), {})
  const buscan = alumni.filter(u => u.alumni?.busca_empleo).length
  const conCV = alumni.filter(u => u.alumni?.cv_path).length
  const actividad = [
    ...usuarios.slice(0, 8).map(u => ({ t: u.created_at, txt: <>{u.rol === 'empresa' ? '🏢' : '🎓'} <b>{u.rol === 'empresa' ? u.empresas?.razon_social || nombreCompleto(u) : nombreCompleto(u)}</b> se ha registrado</> })),
    ...ofertas.slice(0, 8).map(o => ({ t: o.created_at, txt: <>💼 <b>{o.empresas?.razon_social}</b> publicó «{o.titulo}»</> })),
    ...cands.slice(0, 10).map(c => ({ t: c.updated_at, txt: c.estado === 'contratada' ? <>🎉 <b>{nombreCompleto(c.alumni?.perfiles)}</b> contratado/a en {c.ofertas?.empresas?.razon_social}</> : <>📨 <b>{nombreCompleto(c.alumni?.perfiles)}</b> → {c.ofertas?.titulo} <span className="sub">({ESTADOS_CAND[c.estado].replace(/^\S+\s/, '').toLowerCase()})</span></> })),
  ].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 10)

  return (
    <>
      <div className="saludo">
        <div>
          <span className="kicker">Administración · {fecha(new Date().toISOString())}</span>
          <h1 className="h1 mt1">Panel de <span className="r">DOSA Alumni</span></h1>
          <p className="lead mt1">{s?.pendientes ? <>Tienes <b>{s.pendientes} alta{s.pendientes > 1 ? 's' : ''} pendiente{s.pendientes > 1 ? 's' : ''}</b> de revisar.</> : 'No hay altas pendientes. Todo al día.'}</p>
        </div>
        <div className="fila"><Link className="btn b-rojo" to="/admin/altas">✅ Revisar altas</Link><Link className="btn b-linea" to="/admin/eventos">📅 Nuevo evento</Link><Link className="btn b-linea" to="/admin/ventajas">🎁 Nueva ventaja</Link></div>
      </div>

      <div className="kpis seis mt">
        <Kpi n={s ? s.pendientes : null} t="Altas pendientes" to="/admin/altas" rojo={!!s?.pendientes} />
        <Kpi n={s ? s.alumni : null} t="Alumni activos" sub={`${buscan} buscan empleo`} to="/admin/usuarios" />
        <Kpi n={s ? s.empresas : null} t="Empresas" to="/admin/usuarios" />
        <Kpi n={s ? s.ofertas : null} t="Ofertas publicadas" to="/admin/ofertas" />
        <Kpi n={s ? s.candidaturas : null} t="Candidaturas" to="/admin/ofertas" />
        <Kpi n={s ? s.contratados : null} t="Contrataciones" sub="el dato que más importa" />
      </div>

      <div className="rejilla mt2">
        <div className="col-a">
          <Bloque titulo={<>Altas <span className="r">pendientes</span></>} accion={<Link to="/admin/altas" className="btn b-linea b-mini">Ver todas →</Link>}>
            {!pend.length ? <div className="vacio">Nada pendiente 🎉</div> : (
              <div className="lista-c">{pend.slice(0, 5).map(u => (
                <div key={u.id} className="fila-alta">
                  <span className="av">{u.rol === 'empresa' ? '🏢' : (u.nombre || '?')[0]}</span>
                  <span className="of-t"><b>{u.rol === 'empresa' ? u.empresas?.razon_social : nombreCompleto(u)}</b><small>{u.rol === 'empresa' ? `CIF ${u.empresas?.cif || '—'} · ${u.empresas?.sector || ''}` : `${u.alumni?.ciclo || u.alumni?.etapa || ''}${u.alumni?.promocion ? ' · ' + u.alumni.promocion : ''}`} · {u.email}</small></span>
                  <span className="fila" style={{ gap: 6 }}><button className="btn b-ok b-mini" onClick={() => decidir(u, 'aprobado')}>Aprobar</button><button className="btn b-linea b-mini" onClick={() => decidir(u, 'rechazado')}>Rechazar</button></span>
                </div>))}</div>)}
          </Bloque>

          <Bloque titulo={<>Embudo de <span className="r">empleo</span></>}><Embudo cuentas={cuentas} /></Bloque>

          <div className="g2 mt">
            <div className="card"><span className="kicker">Alumni por ciclo</span><div className="mt1"><Barras datos={porCiclo} /></div></div>
            <div className="card"><span className="kicker">Alumni por promoción</span><div className="mt1"><Barras datos={porProm} /></div>
              <p className="sub mt1">{conCV} de {alumni.length} tienen el CV subido.</p></div>
          </div>
        </div>
        <aside className="col-b">
          <div className="card">
            <span className="kicker">Actividad reciente</span>
            {!actividad.length ? <p className="sub mt1">Todavía no hay actividad.</p> : <ul className="actividad">{actividad.map((x, i) => <li key={i}><span className="cuando">{diasDesde(x.t) === 0 ? 'hoy' : diasDesde(x.t) + ' d'}</span><span>{x.txt}</span></li>)}</ul>}
          </div>
          <div className="card crema">
            <span className="kicker">Últimas ofertas</span>
            {!ofertas.length ? <p className="sub mt1">Aún no hay ofertas.</p> : <ul className="pend">{ofertas.slice(0, 5).map(o => <li key={o.id}><Link to="/admin/ofertas"><b>{o.titulo}</b><small>{o.empresas?.razon_social} · {TIPOS[o.tipo]}</small></Link></li>)}</ul>}
          </div>
        </aside>
      </div>
    </>
  )
}
