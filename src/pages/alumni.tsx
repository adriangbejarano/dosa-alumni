import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { CICLOS, ESTADOS_CAND, ETAPAS, TIPOS, TODOS_CICLOS, errorES, fecha, nombreCompleto, supabase, type Alumni, type Candidatura, type Evento, type Oferta, type Ventaja } from '../lib'

const SEL_OFERTA = '*, empresas(razon_social, sector, web, ciudad, descripcion)'

function useAlumni() {
  const { perfil } = useAuth()
  const [a, setA] = useState<Alumni | null>(null)
  useEffect(() => { if (perfil) supabase.from('alumni').select('*').eq('id', perfil.id).single().then(({ data }) => setA(data as Alumni)) }, [perfil])
  return [a, setA] as const
}

export function OfertaCard({ o, to }: { o: Oferta; to: string }) {
  return (
    <Link to={to} className="card click">
      <div className="entre" style={{ alignItems: 'flex-start' }}><span className="chip rojo">{TIPOS[o.tipo]}</span><small style={{ color: 'var(--gris)' }}>{fecha(o.created_at)}</small></div>
      <h3 className="mt1">{o.titulo}</h3>
      <p><b>{o.empresas?.razon_social}</b>{o.ubicacion ? ' · 📍 ' + o.ubicacion : ''}{o.modalidad ? ' · ' + o.modalidad : ''}</p>
      {o.ciclos?.length > 0 && <div className="fila mt1">{o.ciclos.slice(0, 3).map(c => <span key={c} className="chip">{c}</span>)}{o.ciclos.length > 3 && <span className="chip">+{o.ciclos.length - 3}</span>}</div>}
    </Link>
  )
}

export function AlumniInicio() {
  const { perfil } = useAuth()
  const [a] = useAlumni()
  const [ofertas, setOfertas] = useState<Oferta[]>([])
  const [eventos, setEventos] = useState<Evento[]>([])
  const [nCand, setNCand] = useState(0)
  useEffect(() => {
    supabase.from('ofertas').select(SEL_OFERTA).eq('estado', 'publicada').order('created_at', { ascending: false }).limit(6).then(({ data }) => setOfertas((data || []) as Oferta[]))
    supabase.from('eventos').select('*').gte('fecha', new Date().toISOString()).order('fecha').limit(3).then(({ data }) => setEventos((data || []) as Evento[]))
    supabase.from('candidaturas').select('id', { count: 'exact', head: true }).then(({ count }) => setNCand(count || 0))
  }, [])
  const mias = useMemo(() => a?.ciclo ? ofertas.filter(o => o.ciclos.includes(a.ciclo!)) : [], [ofertas, a])
  const falta = a && (!a.cv_path || !a.bio)
  return (
    <>
      <div className="panel">
        <span className="kicker">🎓 {a?.ciclo || a?.etapa || 'Alumni'}{a?.promocion ? ' · Promoción ' + a.promocion : ''}</span>
        <h1 className="h1 mt1">¡Hola, <span className="r">{perfil?.nombre || 'alumni'}</span>! 👋</h1>
        <p className="lead mt1">Esto es lo que se mueve hoy en DOSA Alumni.</p>
        <div className="g3 mt">
          <div className="flota"><span className="ico">💼</span><div><b>{ofertas.length} ofertas</b><small>publicadas ahora</small></div></div>
          <div className="flota"><span className="ico">📨</span><div><b>{nCand} candidaturas</b><small>enviadas por ti</small></div></div>
          <div className="flota"><span className="ico">📅</span><div><b>{eventos.length} eventos</b><small>próximamente</small></div></div>
        </div>
      </div>
      {falta && <div className="aviso mt">📄 Completa tu perfil y sube tu CV para poder apuntarte a ofertas. <Link to="/app/perfil" className="r"><b>Ir a mi perfil →</b></Link></div>}
      <div className="entre mt2"><h2 className="h2">{mias.length ? <>Ofertas para <span className="r">tu ciclo</span></> : <>Últimas <span className="r">ofertas</span></>}</h2><Link to="/app/ofertas" className="btn b-linea b-mini">Ver todas →</Link></div>
      <div className="g3 mt">{(mias.length ? mias : ofertas).slice(0, 6).map(o => <OfertaCard key={o.id} o={o} to={'/app/ofertas/' + o.id} />)}</div>
      {!ofertas.length && <div className="vacio mt">Todavía no hay ofertas publicadas. ¡Pronto llegarán! 🚀</div>}
      {eventos.length > 0 && <>
        <div className="entre mt2"><h2 className="h2">Próximos <span className="r">eventos</span></h2><Link to="/app/eventos" className="btn b-linea b-mini">Ver todos →</Link></div>
        <div className="g3 mt">{eventos.map(e => <Link key={e.id} to="/app/eventos" className="card click crema"><span className="emo">{e.emoji}</span><h3>{e.titulo}</h3><p>📅 {fecha(e.fecha, true)}{e.lugar ? ' · ' + e.lugar : ''}</p></Link>)}</div>
      </>}
    </>
  )
}

export function Ofertas() {
  const [a] = useAlumni()
  const [ofertas, setOfertas] = useState<Oferta[] | null>(null)
  const [q, setQ] = useState(''), [tipo, setTipo] = useState(''), [ciclo, setCiclo] = useState('')
  useEffect(() => { supabase.from('ofertas').select(SEL_OFERTA).eq('estado', 'publicada').order('created_at', { ascending: false }).then(({ data }) => setOfertas((data || []) as Oferta[])) }, [])
  useEffect(() => { if (a?.ciclo && TODOS_CICLOS.includes(a.ciclo)) setCiclo(a.ciclo) }, [a])
  const lista = (ofertas || []).filter(o =>
    (!tipo || o.tipo === tipo) && (!ciclo || o.ciclos.length === 0 || o.ciclos.includes(ciclo)) &&
    (!q || (o.titulo + ' ' + (o.descripcion || '') + ' ' + (o.empresas?.razon_social || '')).toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <span className="kicker">💼 Bolsa de empleo</span>
      <h1 className="h1 mt1">Tu siguiente <span className="r">paso</span></h1>
      <div className="panel crema mt" style={{ padding: 20 }}>
        <div className="g3">
          <input type="text" placeholder="🔍 Buscar puesto o empresa" value={q} onChange={e => setQ(e.target.value)} />
          <select value={ciclo} onChange={e => setCiclo(e.target.value)}><option value="">Todos los ciclos</option>{TODOS_CICLOS.map(c => <option key={c}>{c}</option>)}</select>
          <select value={tipo} onChange={e => setTipo(e.target.value)}><option value="">Todo tipo</option>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
      </div>
      {ofertas === null ? <div className="cargando">Cargando…</div> : lista.length ? <div className="g3 mt">{lista.map(o => <OfertaCard key={o.id} o={o} to={'/app/ofertas/' + o.id} />)}</div> : <div className="vacio mt">No hay ofertas con esos filtros.</div>}
    </>
  )
}

export function OfertaDetalle() {
  const { id } = useParams()
  const { perfil } = useAuth()
  const [a] = useAlumni()
  const [o, setO] = useState<Oferta | null>(null)
  const [cand, setCand] = useState<Candidatura | null | undefined>(undefined)
  const [msg, setMsg] = useState(''), [err, setErr] = useState(''), [env, setEnv] = useState(false)
  useEffect(() => {
    supabase.from('ofertas').select(SEL_OFERTA).eq('id', id!).maybeSingle().then(({ data }) => setO(data as Oferta))
    supabase.from('candidaturas').select('*').eq('oferta_id', id!).maybeSingle().then(({ data }) => setCand(data as Candidatura | null))
  }, [id])
  async function apuntarme(e: FormEvent) {
    e.preventDefault(); setErr(''); setEnv(true)
    const { data, error } = await supabase.from('candidaturas').insert({ oferta_id: id, alumni_id: perfil!.id, mensaje: msg || null }).select().single()
    setEnv(false)
    if (error) setErr(errorES(error.message)); else setCand(data as Candidatura)
  }
  async function retirar() {
    if (!cand || !confirm('¿Retirar tu candidatura?')) return
    await supabase.from('candidaturas').delete().eq('id', cand.id); setCand(null)
  }
  if (!o) return <div className="cargando">Cargando…</div>
  return (
    <>
      <Link to="/app/ofertas" className="btn b-linea b-mini">← Ofertas</Link>
      <div className="g2 mt" style={{ gridTemplateColumns: '1.6fr 1fr', alignItems: 'start' }}>
        <div>
          <span className="chip rojo">{TIPOS[o.tipo]}</span>
          <h1 className="h1 mt1">{o.titulo}</h1>
          <p className="lead mt1"><b>{o.empresas?.razon_social}</b>{o.empresas?.sector ? ' · ' + o.empresas.sector : ''}</p>
          <div className="fila mt1">{o.ubicacion && <span className="chip">📍 {o.ubicacion}</span>}{o.modalidad && <span className="chip">🏠 {o.modalidad}</span>}{o.jornada && <span className="chip">⏱️ {o.jornada}</span>}{o.salario && <span className="chip ok">💶 {o.salario}</span>}{o.cierra_el && <span className="chip warn">⏳ Hasta el {fecha(o.cierra_el)}</span>}</div>
          {o.descripcion && <><h3 className="mt2" style={{ fontSize: 26 }}>El puesto</h3><p className="pre">{o.descripcion}</p></>}
          {o.requisitos && <><h3 className="mt" style={{ fontSize: 26 }}>Qué buscamos</h3><p className="pre">{o.requisitos}</p></>}
          {o.ciclos.length > 0 && <div className="fila mt">{o.ciclos.map(c => <span key={c} className="chip">🎓 {c}</span>)}</div>}
          {o.empresas?.descripcion && <div className="card crema mt2"><h3>Sobre {o.empresas.razon_social}</h3><p className="pre">{o.empresas.descripcion}</p>{o.empresas.web && <a className="r" href={o.empresas.web} target="_blank" rel="noreferrer"><b>{o.empresas.web}</b></a>}</div>}
        </div>
        <div className="panel" style={{ position: 'sticky', top: 90, padding: 26 }}>
          {cand === undefined ? null : cand ? (<>
            <h3 style={{ fontSize: 28 }}>Ya te has <span className="r">apuntado</span> ✅</h3>
            <p className="mt1">Estado: <span className="chip rojo">{ESTADOS_CAND[cand.estado]}</span></p>
            <p style={{ color: 'var(--gris)' }}>Enviada el {fecha(cand.created_at)}.</p>
            {cand.estado === 'enviada' && <button className="btn b-linea b-mini mt1" onClick={retirar}>Retirar candidatura</button>}
          </>) : !a?.cv_path ? (<>
            <h3 style={{ fontSize: 28 }}>Sube tu <span className="r">CV</span> primero</h3>
            <p className="mt1" style={{ color: 'var(--gris)' }}>La empresa verá tu CV en PDF cuando te apuntes.</p>
            <Link className="btn b-rojo mt1" to="/app/perfil">Ir a mi perfil</Link>
          </>) : (
            <form className="form" onSubmit={apuntarme}>
              <h3 style={{ fontSize: 28 }}>¿Te <span className="r">interesa</span>?</h3>
              <label className="campo">Mensaje para la empresa <small>(opcional)</small><textarea value={msg} onChange={e => setMsg(e.target.value)} placeholder="Cuéntales en dos líneas por qué encajas." /></label>
              <p style={{ fontSize: 13, color: 'var(--gris)', margin: 0 }}>Se compartirán tu nombre, correo, teléfono, perfil y CV con {o.empresas?.razon_social}.</p>
              {err && <div className="aviso">{err}</div>}
              <button className="btn b-rojo" disabled={env}>{env ? 'Enviando…' : 'Apuntarme 🚀'}</button>
            </form>)}
        </div>
      </div>
    </>
  )
}

export function MisCandidaturas() {
  const [lista, setLista] = useState<(Candidatura & { ofertas: Oferta | null })[] | null>(null)
  useEffect(() => { supabase.from('candidaturas').select('*, ofertas(*, empresas(razon_social))').order('created_at', { ascending: false }).then(({ data }) => setLista((data || []) as never)) }, [])
  return (
    <>
      <span className="kicker">📨 Seguimiento</span>
      <h1 className="h1 mt1">Mis <span className="r">candidaturas</span></h1>
      {lista === null ? <div className="cargando">Cargando…</div> : !lista.length ? <div className="vacio mt">Aún no te has apuntado a ninguna oferta. <Link className="r" to="/app/ofertas"><b>Ver ofertas →</b></Link></div> : (
        <div className="scroll mt"><table className="tabla"><thead><tr><th>Oferta</th><th>Empresa</th><th>Enviada</th><th>Estado</th></tr></thead><tbody>
          {lista.map(c => <tr key={c.id}><td><Link className="r" to={'/app/ofertas/' + c.oferta_id}><b>{c.ofertas?.titulo || 'Oferta retirada'}</b></Link></td><td>{c.ofertas?.empresas?.razon_social}</td><td>{fecha(c.created_at)}</td><td><span className={'chip ' + (c.estado === 'contratada' ? 'ok' : c.estado === 'descartada' ? '' : 'rojo')}>{ESTADOS_CAND[c.estado]}</span></td></tr>)}
        </tbody></table></div>)}
    </>
  )
}

const CATS: Record<string, string> = { empleo: '💼 Empleo', formacion: '📚 Formación', ocio: '🎉 Ocio y deporte', descuentos: '🏷️ Descuentos', otros: '✨ Otros' }

export function Ventajas() {
  const [lista, setLista] = useState<Ventaja[] | null>(null)
  const [cat, setCat] = useState('')
  useEffect(() => { supabase.from('ventajas').select('*').order('orden').then(({ data }) => setLista((data || []) as Ventaja[])) }, [])
  const cats = [...new Set((lista || []).map(v => v.categoria))]
  return (
    <>
      <div className="panel">
        <span className="kicker">🎁 Solo para alumni</span>
        <h1 className="h1 mt1">Ventajas de ser <span className="r">de DOSA</span></h1>
        <p className="lead mt1">Formación, descuentos y servicios para antiguos alumnos. Enséñalas o usa el código cuando lo pidan.</p>
        {cats.length > 1 && <div className="tabs mt"><button className={!cat ? 'on' : ''} onClick={() => setCat('')}>Todas</button>{cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{CATS[c] || c}</button>)}</div>}
      </div>
      {lista === null ? <div className="cargando">Cargando…</div> : !lista.length ? <div className="vacio mt">Pronto publicaremos las primeras ventajas. 🎁</div> : (
        <div className="g3 mt">{lista.filter(v => !cat || v.categoria === cat).map((v, i) => (
          <div key={v.id} className={'card' + (i % 4 === 1 ? ' roja' : '')}>
            <span className="emo">{v.emoji || '🎁'}</span><span className="chip" style={i % 4 === 1 ? { background: '#fff' } : {}}>{CATS[v.categoria] || v.categoria}{v.partner ? ' · ' + v.partner : ''}</span>
            <h3 className="mt1">{v.titulo}</h3><p className="pre">{v.descripcion}</p>
            {v.codigo && <p><b>Código: </b><code style={{ background: i % 4 === 1 ? '#fff' : 'var(--rosa)', color: 'var(--rojo)', padding: '3px 8px', borderRadius: 6, fontWeight: 800 }}>{v.codigo}</code></p>}
            {v.enlace && <a className={'btn b-mini mt1 ' + (i % 4 === 1 ? 'b-blanco' : 'b-rojo')} href={v.enlace} target="_blank" rel="noreferrer">Ver más ↗</a>}
          </div>))}</div>)}
    </>
  )
}

export function Eventos() {
  const { perfil } = useAuth()
  const [lista, setLista] = useState<Evento[] | null>(null)
  const [mias, setMias] = useState<Set<string>>(new Set())
  const [plazas, setPlazas] = useState<Record<string, number>>({})
  async function cargar() {
    const { data } = await supabase.from('eventos').select('*').order('fecha')
    const ev = (data || []) as Evento[]; setLista(ev)
    const { data: ins } = await supabase.from('inscripciones_evento').select('evento_id')
    setMias(new Set((ins || []).map(i => i.evento_id as string)))
    const p: Record<string, number> = {}
    await Promise.all(ev.filter(e => e.aforo).map(async e => { const { data } = await supabase.rpc('plazas_evento', { e: e.id }); p[e.id] = data as number }))
    setPlazas(p)
  }
  useEffect(() => { cargar() }, [])
  async function toggle(e: Evento) {
    if (mias.has(e.id)) await supabase.from('inscripciones_evento').delete().eq('evento_id', e.id).eq('alumni_id', perfil!.id)
    else { const { error } = await supabase.from('inscripciones_evento').insert({ evento_id: e.id, alumni_id: perfil!.id }); if (error) return alert(errorES(error.message)) }
    cargar()
  }
  const ahora = new Date().toISOString()
  const prox = (lista || []).filter(e => e.fecha >= ahora), pasados = (lista || []).filter(e => e.fecha < ahora).reverse()
  return (
    <>
      <span className="kicker">📅 Comunidad</span>
      <h1 className="h1 mt1">Eventos y <span className="r">reencuentros</span></h1>
      {lista === null ? <div className="cargando">Cargando…</div> : !prox.length ? <div className="vacio mt">No hay eventos próximos. ¡Estate atento! 👀</div> : (
        <div className="g2 mt">{prox.map(e => {
          const lleno = e.aforo != null && (plazas[e.id] || 0) >= e.aforo && !mias.has(e.id)
          return (
            <div key={e.id} className="panel" style={{ padding: 28 }}>
              <div className="entre"><span className="emo" style={{ fontSize: 44, margin: 0 }}>{e.emoji}</span>{mias.has(e.id) && <span className="chip ok">✅ Apuntado/a</span>}</div>
              <h2 className="h2 mt1" style={{ fontSize: 32 }}>{e.titulo}</h2>
              <div className="fila mt1"><span className="chip rojo">📅 {fecha(e.fecha, true)}</span>{e.lugar && <span className="chip">📍 {e.lugar}</span>}{e.aforo != null && <span className="chip">👥 {plazas[e.id] || 0}/{e.aforo}</span>}</div>
              {e.descripcion && <p className="pre mt1">{e.descripcion}</p>}
              <button className={'btn mt1 ' + (mias.has(e.id) ? 'b-linea' : 'b-rojo')} disabled={lleno} onClick={() => toggle(e)}>{mias.has(e.id) ? 'Ya no puedo ir' : lleno ? 'Completo' : '¡Me apunto!'}</button>
            </div>)
        })}</div>)}
      {pasados.length > 0 && <><h2 className="h2 mt2">Ya <span className="r">pasaron</span></h2><div className="g3 mt">{pasados.map(e => <div key={e.id} className="card crema"><span className="emo">{e.emoji}</span><h3>{e.titulo}</h3><p>{fecha(e.fecha)}</p></div>)}</div></>}
    </>
  )
}

interface Dir { id: string; nombre: string | null; apellidos: string | null; etapa: string | null; ciclo: string | null; promocion: number | null; empresa_actual: string | null; puesto: string | null; linkedin: string | null; bio: string | null }

export function Directorio() {
  const [a] = useAlumni()
  const [lista, setLista] = useState<Dir[] | null>(null)
  const [q, setQ] = useState(''), [prom, setProm] = useState('')
  useEffect(() => { supabase.rpc('directorio').then(({ data }) => setLista((data || []) as Dir[])) }, [])
  const proms = [...new Set((lista || []).map(d => d.promocion).filter(Boolean))].sort((x, y) => (y as number) - (x as number))
  const f = (lista || []).filter(d => (!prom || String(d.promocion) === prom) && (!q || [d.nombre, d.apellidos, d.ciclo, d.empresa_actual, d.puesto].join(' ').toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <span className="kicker">👥 Directorio</span>
      <h1 className="h1 mt1">¿Dónde está <span className="r">tu promo</span>?</h1>
      {a && !a.visible_directorio && <div className="aviso info mt">Tú no apareces en el directorio. Puedes activarlo en <Link to="/app/perfil" className="r"><b>tu perfil</b></Link>.</div>}
      <div className="panel crema mt" style={{ padding: 20 }}><div className="g2">
        <input type="text" placeholder="🔍 Nombre, ciclo, empresa…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={prom} onChange={e => setProm(e.target.value)}><option value="">Todas las promociones</option>{proms.map(p => <option key={p as number}>{p}</option>)}</select>
      </div></div>
      {lista === null ? <div className="cargando">Cargando…</div> : !f.length ? <div className="vacio mt">Nadie por aquí todavía.</div> : (
        <div className="g3 mt">{f.map(d => (
          <div key={d.id} className="card">
            <div className="flota" style={{ boxShadow: 'none', padding: 0 }}><span className="ico" style={{ background: 'var(--rojo)', color: '#fff', fontWeight: 800, fontSize: 17 }}>{(d.nombre || '?')[0]}{(d.apellidos || '')[0]}</span><div><b>{nombreCompleto(d)}</b><small>{d.ciclo || d.etapa}{d.promocion ? ' · ' + d.promocion : ''}</small></div></div>
            {(d.puesto || d.empresa_actual) && <p>💼 {[d.puesto, d.empresa_actual].filter(Boolean).join(' en ')}</p>}
            {d.bio && <p style={{ fontSize: 14 }}>{d.bio}</p>}
            {d.linkedin && <a className="btn b-linea b-mini mt1" href={d.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>}
          </div>))}</div>)}
    </>
  )
}

export function PerfilAlumni() {
  const { perfil, recargar } = useAuth()
  const [a, setA] = useAlumni()
  const [p, setP] = useState({ nombre: '', apellidos: '', telefono: '' })
  const [ok, setOk] = useState(''), [err, setErr] = useState(''), [subiendo, setSubiendo] = useState(false)
  useEffect(() => { if (perfil) setP({ nombre: perfil.nombre || '', apellidos: perfil.apellidos || '', telefono: perfil.telefono || '' }) }, [perfil])
  if (!a) return <div className="cargando">Cargando…</div>
  const set = (k: keyof Alumni) => (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value })
  async function guardar(e: FormEvent) {
    e.preventDefault(); setOk(''); setErr('')
    const r1 = await supabase.from('perfiles').update(p).eq('id', perfil!.id)
    const { id: _id, cv_path: _cv, ...resto } = a!
    const r2 = await supabase.from('alumni').update({ ...resto, promocion: resto.promocion ? Number(resto.promocion) : null }).eq('id', perfil!.id)
    if (r1.error || r2.error) setErr(errorES((r1.error || r2.error)!.message)); else { setOk('¡Guardado! ✅'); recargar() }
  }
  async function subirCV(file?: File) {
    if (!file) return
    if (file.type !== 'application/pdf') return setErr('El CV tiene que ser un PDF.')
    if (file.size > 5 * 1024 * 1024) return setErr('El PDF no puede pasar de 5 MB.')
    setSubiendo(true); setErr('')
    const path = `${perfil!.id}/cv.pdf`
    const { error } = await supabase.storage.from('cv').upload(path, file, { upsert: true, contentType: 'application/pdf' })
    if (!error) await supabase.from('alumni').update({ cv_path: path }).eq('id', perfil!.id)
    setSubiendo(false)
    if (error) setErr(errorES(error.message)); else { setA({ ...a!, cv_path: path }); setOk('CV subido ✅') }
  }
  async function verCV() {
    const { data } = await supabase.storage.from('cv').createSignedUrl(a!.cv_path!, 120)
    if (data) window.open(data.signedUrl, '_blank')
  }
  const ciclos = CICLOS[a.etapa || ''] || []
  return (
    <>
      <span className="kicker">🙂 Mi perfil</span>
      <h1 className="h1 mt1">Tu carta de <span className="r">presentación</span></h1>
      <div className="g2 mt" style={{ gridTemplateColumns: '1.5fr 1fr', alignItems: 'start' }}>
        <form className="form card" onSubmit={guardar}>
          <div className="g2"><label className="campo">Nombre<input type="text" value={p.nombre} onChange={e => setP({ ...p, nombre: e.target.value })} /></label><label className="campo">Apellidos<input type="text" value={p.apellidos} onChange={e => setP({ ...p, apellidos: e.target.value })} /></label></div>
          <div className="g2"><label className="campo">Correo<input type="email" value={perfil?.email || ''} disabled /></label><label className="campo">Teléfono<input type="tel" value={p.telefono} onChange={e => setP({ ...p, telefono: e.target.value })} /></label></div>
          <div className="g2"><label className="campo">Etapa<select value={a.etapa || ''} onChange={e => setA({ ...a, etapa: e.target.value, ciclo: '' })}>{ETAPAS.map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="campo">Año de salida<input type="number" value={a.promocion ?? ''} onChange={set('promocion')} /></label></div>
          {ciclos.length > 1 && <label className="campo">Ciclo o modalidad<select value={a.ciclo || ''} onChange={set('ciclo')}><option value="">Elige…</option>{ciclos.map(x => <option key={x}>{x}</option>)}</select></label>}
          <div className="g2"><label className="campo">Dónde trabajas ahora<input type="text" value={a.empresa_actual || ''} onChange={set('empresa_actual')} /></label><label className="campo">Puesto<input type="text" value={a.puesto || ''} onChange={set('puesto')} /></label></div>
          <label className="campo">LinkedIn<input type="url" placeholder="https://linkedin.com/in/…" value={a.linkedin || ''} onChange={set('linkedin')} /></label>
          <label className="campo">Sobre ti <small>(2-3 líneas)</small><textarea value={a.bio || ''} onChange={set('bio')} /></label>
          <label className="check"><input type="checkbox" checked={a.busca_empleo} onChange={e => setA({ ...a, busca_empleo: e.target.checked })} /><span><b>Estoy buscando empleo</b> — el equipo de DOSA podrá tenerte en cuenta para ofertas.</span></label>
          <label className="check"><input type="checkbox" checked={a.visible_directorio} onChange={e => setA({ ...a, visible_directorio: e.target.checked })} /><span><b>Aparecer en el directorio</b> — otros alumni verán tu nombre, ciclo, promoción, trabajo, bio y LinkedIn (nunca tu correo ni teléfono).</span></label>
          {err && <div className="aviso">{err}</div>}{ok && <div className="aviso ok">{ok}</div>}
          <button className="btn b-rojo">Guardar cambios</button>
        </form>
        <div className="panel" style={{ padding: 26 }}>
          <span className="emo">📄</span>
          <h3 style={{ fontSize: 28 }}>Tu <span className="r">CV</span></h3>
          <p style={{ color: 'var(--gris)' }}>PDF de hasta 5 MB. Solo lo verán las empresas de las ofertas a las que te apuntes y el equipo de DOSA.</p>
          {a.cv_path ? <div className="fila mt1"><span className="chip ok">✅ CV subido</span><button className="btn b-linea b-mini" onClick={verCV}>Ver</button></div> : <span className="chip warn">Sin CV todavía</span>}
          <label className="btn b-rojo mt" style={{ display: 'inline-flex' }}>{subiendo ? 'Subiendo…' : a.cv_path ? 'Cambiar CV' : 'Subir CV'}<input type="file" accept="application/pdf" hidden onChange={e => subirCV(e.target.files?.[0])} /></label>
        </div>
      </div>
    </>
  )
}
