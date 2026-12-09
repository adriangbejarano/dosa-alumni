import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { ESTADOS_CAND, TIPOS, TODOS_CICLOS, errorES, fecha, nombreCompleto, supabase, type Alumni, type Candidatura, type Empresa, type Oferta, type Perfil } from '../lib'

const EST_OF: Record<string, string> = { borrador: '📝 Borrador', publicada: '🟢 Publicada', cerrada: '🔒 Cerrada', retirada: '⛔ Retirada' }

export function EmpresaInicio() {
  const { perfil } = useAuth()
  const [ofertas, setOfertas] = useState<(Oferta & { candidaturas: { count: number }[] })[] | null>(null)
  const [emp, setEmp] = useState<Empresa | null>(null)
  useEffect(() => {
    supabase.from('ofertas').select('*, candidaturas(count)').eq('empresa_id', perfil!.id).order('created_at', { ascending: false }).then(({ data }) => setOfertas((data || []) as never))
    supabase.from('empresas').select('*').eq('id', perfil!.id).single().then(({ data }) => setEmp(data as Empresa))
  }, [perfil])
  const total = (ofertas || []).reduce((s, o) => s + (o.candidaturas?.[0]?.count || 0), 0)
  return (
    <>
      <div className="panel">
        <span className="kicker">🏢 {emp?.razon_social || 'Empresa'}</span>
        <h1 className="h1 mt1">Encuentra talento <span className="r">DOSA</span></h1>
        <div className="g3 mt">
          <div className="flota"><span className="ico">💼</span><div><b>{(ofertas || []).filter(o => o.estado === 'publicada').length} ofertas activas</b><small>de {(ofertas || []).length} en total</small></div></div>
          <div className="flota"><span className="ico">📨</span><div><b>{total} candidaturas</b><small>recibidas</small></div></div>
          <Link to="/empresa/nueva" className="flota" style={{ textDecoration: 'none', background: 'var(--rojo)', color: '#fff' }}><span className="ico">➕</span><div><b>Publicar oferta</b><small style={{ color: '#ffe3e6' }}>En un par de minutos</small></div></Link>
        </div>
      </div>
      {emp && !emp.descripcion && <div className="aviso mt">✍️ Añade una descripción de tu empresa: ayuda a que los alumni se animen a apuntarse. <Link to="/empresa/perfil" className="r"><b>Completar →</b></Link></div>}
      <h2 className="h2 mt2">Tus <span className="r">ofertas</span></h2>
      {ofertas === null ? <div className="cargando">Cargando…</div> : !ofertas.length ? <div className="vacio mt">Aún no has publicado ninguna oferta. <Link to="/empresa/nueva" className="r"><b>Publicar la primera →</b></Link></div> : (
        <div className="scroll mt"><table className="tabla"><thead><tr><th>Oferta</th><th>Tipo</th><th>Estado</th><th>Publicada</th><th>Candidatos</th><th></th></tr></thead><tbody>
          {ofertas.map(o => <tr key={o.id}><td><b>{o.titulo}</b></td><td>{TIPOS[o.tipo]}</td><td>{EST_OF[o.estado]}</td><td>{fecha(o.created_at)}</td>
            <td><Link className="btn b-rojo b-mini" to={`/empresa/ofertas/${o.id}/candidatos`}>👥 {o.candidaturas?.[0]?.count || 0}</Link></td>
            <td><Link className="btn b-linea b-mini" to={`/empresa/ofertas/${o.id}`}>Editar</Link></td></tr>)}
        </tbody></table></div>)}
    </>
  )
}

const VACIA = { titulo: '', descripcion: '', requisitos: '', ciclos: [] as string[], tipo: 'empleo', jornada: '', modalidad: 'Presencial', ubicacion: 'Madrid', salario: '', estado: 'publicada', cierra_el: '' }

export function OfertaForm() {
  const { id } = useParams()
  const { perfil } = useAuth()
  const nav = useNavigate()
  const [o, setO] = useState<typeof VACIA>(VACIA)
  const [err, setErr] = useState(''), [env, setEnv] = useState(false)
  useEffect(() => {
    if (id) supabase.from('ofertas').select('*').eq('id', id).single().then(({ data }) => data && setO({ ...VACIA, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? ''])) } as typeof VACIA))
    else setO(VACIA)
  }, [id])
  const set = (k: keyof typeof VACIA) => (e: { target: { value: string } }) => setO({ ...o, [k]: e.target.value })
  const toggleCiclo = (c: string) => setO({ ...o, ciclos: o.ciclos.includes(c) ? o.ciclos.filter(x => x !== c) : [...o.ciclos, c] })
  async function guardar(e: FormEvent) {
    e.preventDefault(); setErr(''); setEnv(true)
    const fila = { titulo: o.titulo, descripcion: o.descripcion || null, requisitos: o.requisitos || null, ciclos: o.ciclos, tipo: o.tipo, jornada: o.jornada || null, modalidad: o.modalidad || null, ubicacion: o.ubicacion || null, salario: o.salario || null, estado: o.estado, cierra_el: o.cierra_el || null }
    const r = id ? await supabase.from('ofertas').update(fila).eq('id', id) : await supabase.from('ofertas').insert({ ...fila, empresa_id: perfil!.id })
    setEnv(false)
    if (r.error) setErr(errorES(r.error.message)); else nav('/empresa')
  }
  async function borrar() {
    if (!id || !confirm('¿Borrar esta oferta y sus candidaturas? No se puede deshacer.')) return
    await supabase.from('ofertas').delete().eq('id', id); nav('/empresa')
  }
  return (
    <>
      <Link to="/empresa" className="btn b-linea b-mini">← Mis ofertas</Link>
      <h1 className="h1 mt">{id ? <>Editar <span className="r">oferta</span></> : <>Publicar una <span className="r">oferta</span></>}</h1>
      <form className="form card mt" onSubmit={guardar} style={{ maxWidth: 900 }}>
        <label className="campo">Puesto<input type="text" required value={o.titulo} onChange={set('titulo')} placeholder="Ej.: Técnico/a de mantenimiento electromecánico" /></label>
        <div className="g3"><label className="campo">Tipo<select value={o.tipo} onChange={set('tipo')}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="campo">Modalidad<select value={o.modalidad} onChange={set('modalidad')}><option>Presencial</option><option>Híbrido</option><option>Remoto</option></select></label>
          <label className="campo">Jornada<input type="text" value={o.jornada} onChange={set('jornada')} placeholder="Completa, parcial, turnos…" /></label></div>
        <div className="g3"><label className="campo">Ubicación<input type="text" value={o.ubicacion} onChange={set('ubicacion')} /></label>
          <label className="campo">Salario <small>(opcional)</small><input type="text" value={o.salario} onChange={set('salario')} placeholder="Ej.: 18.000–22.000 €/año" /></label>
          <label className="campo">Fecha límite <small>(opcional)</small><input type="date" value={o.cierra_el} onChange={set('cierra_el')} /></label></div>
        <label className="campo">Descripción del puesto<textarea required value={o.descripcion} onChange={set('descripcion')} style={{ minHeight: 150 }} /></label>
        <label className="campo">Requisitos<textarea value={o.requisitos} onChange={set('requisitos')} /></label>
        <div className="campo"><b style={{ fontSize: 14 }}>¿A qué ciclos va dirigida? <small style={{ fontWeight: 500, color: 'var(--gris)' }}>(si no marcas ninguno, la verán todos)</small></b>
          <div className="fila mt1">{TODOS_CICLOS.map(c => <button type="button" key={c} onClick={() => toggleCiclo(c)} className={'chip ' + (o.ciclos.includes(c) ? 'rojo' : '')} style={{ border: 0, cursor: 'pointer' }}>{o.ciclos.includes(c) ? '✓ ' : ''}{c}</button>)}</div></div>
        <label className="campo">Estado<select value={o.estado} onChange={set('estado')}><option value="publicada">🟢 Publicada (visible para alumni)</option><option value="borrador">📝 Borrador (solo tú la ves)</option>{id && <option value="cerrada">🔒 Cerrada (ya no admite candidaturas)</option>}</select></label>
        {err && <div className="aviso">{err}</div>}
        <div className="entre"><button className="btn b-rojo" disabled={env}>{env ? 'Guardando…' : id ? 'Guardar cambios' : 'Publicar oferta'}</button>{id && <button type="button" className="btn b-linea b-mini" onClick={borrar}>🗑️ Borrar oferta</button>}</div>
      </form>
    </>
  )
}

type CandFull = Candidatura & { alumni: (Alumni & { perfiles: Perfil | null }) | null }

export function Candidatos() {
  const { id } = useParams()
  const [o, setO] = useState<Oferta | null>(null)
  const [lista, setLista] = useState<CandFull[] | null>(null)
  async function cargar() {
    const { data } = await supabase.from('candidaturas').select('*, alumni(*, perfiles(*))').eq('oferta_id', id!).order('created_at', { ascending: false })
    setLista((data || []) as CandFull[])
  }
  useEffect(() => { supabase.from('ofertas').select('*').eq('id', id!).single().then(({ data }) => setO(data as Oferta)); cargar() }, [id])
  async function estado(c: CandFull, e: string) { await supabase.from('candidaturas').update({ estado: e }).eq('id', c.id); cargar() }
  async function verCV(c: CandFull) {
    if (!c.alumni?.cv_path) return
    const { data, error } = await supabase.storage.from('cv').createSignedUrl(c.alumni.cv_path, 300)
    if (error) return alert(errorES(error.message))
    if (c.estado === 'enviada') estado(c, 'vista')
    window.open(data.signedUrl, '_blank')
  }
  return (
    <>
      <Link to="/empresa" className="btn b-linea b-mini">← Mis ofertas</Link>
      <span className="kicker mt" style={{ display: 'table' }}>👥 Candidatos</span>
      <h1 className="h1 mt1">{o?.titulo}</h1>
      {lista === null ? <div className="cargando">Cargando…</div> : !lista.length ? <div className="vacio mt">Todavía no hay candidaturas para esta oferta.</div> : (
        <div className="g2 mt">{lista.map(c => {
          const a = c.alumni, p = a?.perfiles
          return (
            <div key={c.id} className="card">
              <div className="entre"><div className="flota" style={{ boxShadow: 'none', padding: 0, border: 0, background: 'transparent' }}><span className="ico" style={{ background: 'var(--rojo)', color: '#fff', fontWeight: 800 }}>{(p?.nombre || '?')[0]}</span><div><b>{nombreCompleto(p)}</b><small>{a?.ciclo || a?.etapa}{a?.promocion ? ' · Promoción ' + a.promocion : ''}</small></div></div><span className="chip rojo">{ESTADOS_CAND[c.estado]}</span></div>
              <p>✉️ <a className="r" href={'mailto:' + p?.email}>{p?.email}</a>{p?.telefono ? ' · 📞 ' + p.telefono : ''}</p>
              {(a?.puesto || a?.empresa_actual) && <p>💼 {[a?.puesto, a?.empresa_actual].filter(Boolean).join(' en ')}</p>}
              {a?.bio && <p>{a.bio}</p>}
              {c.mensaje && <div className="aviso info mt1"><b>Mensaje:</b> {c.mensaje}</div>}
              <div className="fila mt1">
                {a?.cv_path && <button className="btn b-rojo b-mini" onClick={() => verCV(c)}>📄 Ver CV</button>}
                {a?.linkedin && <a className="btn b-linea b-mini" href={a.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>}
                <select value={c.estado} onChange={e => estado(c, e.target.value)} style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}>{Object.entries(ESTADOS_CAND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </div>
              <small style={{ color: 'var(--gris)', display: 'block', marginTop: 10 }}>Recibida el {fecha(c.created_at)}</small>
            </div>)
        })}</div>)}
    </>
  )
}

export function PerfilEmpresa() {
  const { perfil, recargar } = useAuth()
  const [e, setE] = useState<Empresa | null>(null)
  const [p, setP] = useState({ nombre: '', apellidos: '', telefono: '' })
  const [ok, setOk] = useState(''), [err, setErr] = useState('')
  useEffect(() => {
    supabase.from('empresas').select('*').eq('id', perfil!.id).single().then(({ data }) => setE(data as Empresa))
    setP({ nombre: perfil?.nombre || '', apellidos: perfil?.apellidos || '', telefono: perfil?.telefono || '' })
  }, [perfil])
  if (!e) return <div className="cargando">Cargando…</div>
  const set = (k: keyof Empresa) => (ev: { target: { value: string } }) => setE({ ...e, [k]: ev.target.value })
  async function guardar(ev: FormEvent) {
    ev.preventDefault(); setOk(''); setErr('')
    const { id: _id, ...resto } = e!
    const r1 = await supabase.from('empresas').update(resto).eq('id', perfil!.id)
    const r2 = await supabase.from('perfiles').update(p).eq('id', perfil!.id)
    if (r1.error || r2.error) setErr(errorES((r1.error || r2.error)!.message)); else { setOk('¡Guardado! ✅'); recargar() }
  }
  return (
    <>
      <span className="kicker">🏢 Mi empresa</span>
      <h1 className="h1 mt1">Datos de la <span className="r">empresa</span></h1>
      <form className="form card mt" onSubmit={guardar} style={{ maxWidth: 900 }}>
        <div className="g2"><label className="campo">Razón social<input type="text" required value={e.razon_social} onChange={set('razon_social')} /></label><label className="campo">CIF<input type="text" value={e.cif || ''} onChange={set('cif')} /></label></div>
        <div className="g3"><label className="campo">Sector<input type="text" value={e.sector || ''} onChange={set('sector')} /></label><label className="campo">Ciudad<input type="text" value={e.ciudad || ''} onChange={set('ciudad')} /></label><label className="campo">Web<input type="url" value={e.web || ''} onChange={set('web')} /></label></div>
        <label className="campo">Sobre la empresa <small>(lo verán los alumni en tus ofertas)</small><textarea value={e.descripcion || ''} onChange={set('descripcion')} /></label>
        <h3 style={{ fontSize: 24 }}>Persona de contacto</h3>
        <div className="g3"><label className="campo">Nombre<input type="text" value={p.nombre} onChange={ev => setP({ ...p, nombre: ev.target.value })} /></label><label className="campo">Apellidos<input type="text" value={p.apellidos} onChange={ev => setP({ ...p, apellidos: ev.target.value })} /></label><label className="campo">Cargo<input type="text" value={e.cargo_contacto || ''} onChange={set('cargo_contacto')} /></label></div>
        <div className="g2"><label className="campo">Correo<input type="email" value={perfil?.email || ''} disabled /></label><label className="campo">Teléfono<input type="tel" value={p.telefono} onChange={ev => setP({ ...p, telefono: ev.target.value })} /></label></div>
        {err && <div className="aviso">{err}</div>}{ok && <div className="aviso ok">{ok}</div>}
        <button className="btn b-rojo">Guardar</button>
      </form>
    </>
  )
}
