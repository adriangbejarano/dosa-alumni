import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ESTADOS_CAND, TIPOS, errorES, fecha, nombreCompleto, supabase, type Alumni, type Empresa, type Estado, type Evento, type Oferta, type Perfil, type Rol, type Ventaja } from '../lib'

type PerfilFull = Perfil & { alumni: Alumni | null; empresas: Empresa | null }
const EST: Record<Estado, string> = { pendiente: '⏳ Pendiente', aprobado: '✅ Aprobado', rechazado: '🙅 Rechazado', bloqueado: '⛔ Bloqueado' }
const ROL: Record<Rol, string> = { alumni: '🎓 Alumni', empresa: '🏢 Empresa', admin: '🛠️ Admin' }

export function AdminPanel() {
  const [s, setS] = useState<Record<string, number> | null>(null)
  useEffect(() => { supabase.rpc('estadisticas').then(({ data }) => setS(data as Record<string, number>)) }, [])
  const items: [string, string, string, string][] = [['pendientes', '⏳', 'Altas pendientes', '/admin/altas'], ['alumni', '🎓', 'Alumni activos', '/admin/usuarios'], ['empresas', '🏢', 'Empresas activas', '/admin/usuarios'], ['ofertas', '💼', 'Ofertas publicadas', '/admin/ofertas'], ['candidaturas', '📨', 'Candidaturas', '/admin/ofertas'], ['contratados', '🎉', 'Contrataciones', '/admin/ofertas']]
  return (
    <>
      <div className="panel">
        <span className="kicker">🛠️ Administración</span>
        <h1 className="h1 mt1">Panel de <span className="r">DOSA Alumni</span></h1>
        {s && s.pendientes > 0 && <Link to="/admin/altas" className="btn b-rojo mt">✅ Revisar {s.pendientes} alta{s.pendientes > 1 ? 's' : ''} pendiente{s.pendientes > 1 ? 's' : ''}</Link>}
      </div>
      <div className="g3 mt">{items.map(([k, e, t, to]) => <Link key={k} to={to} className={'card click' + (k === 'pendientes' && s?.pendientes ? ' roja' : '')}><span className="emo">{e}</span><div className="stat" style={k === 'pendientes' && s?.pendientes ? { color: '#fff' } : {}}>{s ? s[k] : '…'}</div><p>{t}</p></Link>)}</div>
    </>
  )
}

function FichaUsuario({ u }: { u: PerfilFull }) {
  const a = u.alumni, e = u.empresas
  return (
    <div style={{ fontSize: 14, lineHeight: 1.55 }}>
      <b>{nombreCompleto(u)}</b> · <a className="r" href={'mailto:' + u.email}>{u.email}</a>{u.telefono ? ' · ' + u.telefono : ''}<br />
      {u.rol === 'alumni' && a && <span>🎓 {a.etapa}{a.ciclo && a.ciclo !== a.etapa ? ' · ' + a.ciclo : ''}{a.promocion ? ' · salida ' + a.promocion : ''}</span>}
      {u.rol === 'empresa' && e && <span>🏢 <b>{e.razon_social}</b>{e.cif ? ' · CIF ' + e.cif : ''}{e.sector ? ' · ' + e.sector : ''}{e.ciudad ? ' · ' + e.ciudad : ''}{e.web ? <> · <a className="r" href={e.web} target="_blank" rel="noreferrer">{e.web}</a></> : null}</span>}
    </div>
  )
}

export function AdminAltas() {
  const [lista, setLista] = useState<PerfilFull[] | null>(null)
  const [nota, setNota] = useState<Record<string, string>>({})
  const cargar = () => supabase.from('perfiles').select('*, alumni(*), empresas(*)').eq('estado', 'pendiente').order('created_at').then(({ data }) => setLista((data || []) as PerfilFull[]))
  useEffect(() => { cargar() }, [])
  async function decidir(u: PerfilFull, estado: Estado) {
    const { error } = await supabase.from('perfiles').update({ estado, nota_admin: nota[u.id] || null }).eq('id', u.id)
    if (error) alert(errorES(error.message)); else cargar()
  }
  return (
    <>
      <span className="kicker">✅ Validación</span>
      <h1 className="h1 mt1">Altas <span className="r">pendientes</span></h1>
      <p className="lead mt1">Comprueba que es antiguo alumno/a (por nombre y promoción) o una empresa real (CIF y web) antes de aprobar.</p>
      {lista === null ? <div className="cargando">Cargando…</div> : !lista.length ? <div className="vacio mt">No hay altas pendientes. ¡Todo al día! 🎉</div> : (
        <div className="g2 mt">{lista.map(u => (
          <div key={u.id} className="card">
            <div className="entre"><span className="chip rojo">{ROL[u.rol]}</span><small style={{ color: 'var(--gris)' }}>{fecha(u.created_at, true)}</small></div>
            <div className="mt1"><FichaUsuario u={u} /></div>
            <input type="text" className="mt1" placeholder="Nota para el usuario (opcional; la verá si rechazas)" value={nota[u.id] || ''} onChange={e => setNota({ ...nota, [u.id]: e.target.value })} />
            <div className="fila mt1"><button className="btn b-ok b-mini" onClick={() => decidir(u, 'aprobado')}>✅ Aprobar</button><button className="btn b-linea b-mini" onClick={() => decidir(u, 'rechazado')}>🙅 Rechazar</button></div>
          </div>))}</div>)}
    </>
  )
}

export function AdminUsuarios() {
  const [lista, setLista] = useState<PerfilFull[] | null>(null)
  const [rol, setRol] = useState(''), [q, setQ] = useState(''), [est, setEst] = useState('')
  const cargar = () => supabase.from('perfiles').select('*, alumni(*), empresas(*)').order('created_at', { ascending: false }).then(({ data }) => setLista((data || []) as PerfilFull[]))
  useEffect(() => { cargar() }, [])
  async function cambiar(u: PerfilFull, cambios: Partial<Perfil>) {
    if (cambios.rol === 'admin' && !confirm(`¿Dar permisos de administrador a ${nombreCompleto(u)}? Podrá aprobar altas y ver todos los datos.`)) return
    const { error } = await supabase.from('perfiles').update(cambios).eq('id', u.id)
    if (error) alert(errorES(error.message)); else cargar()
  }
  async function exportar() {
    const filas = [['Rol', 'Estado', 'Nombre', 'Apellidos', 'Email', 'Teléfono', 'Etapa', 'Ciclo', 'Promoción', 'Empresa', 'CIF', 'Alta']]
    ;(lista || []).forEach(u => filas.push([u.rol, u.estado, u.nombre || '', u.apellidos || '', u.email || '', u.telefono || '', u.alumni?.etapa || '', u.alumni?.ciclo || '', String(u.alumni?.promocion || ''), u.empresas?.razon_social || '', u.empresas?.cif || '', u.created_at.slice(0, 10)]))
    const csv = '﻿' + filas.map(f => f.map(c => '"' + c.replace(/"/g, '""') + '"').join(';')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'dosa-alumni-usuarios.csv'; a.click()
  }
  const f = (lista || []).filter(u => (!rol || u.rol === rol) && (!est || u.estado === est) && (!q || [u.nombre, u.apellidos, u.email, u.empresas?.razon_social, u.alumni?.ciclo].join(' ').toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <div className="entre"><div><span className="kicker">👥 Usuarios</span><h1 className="h1 mt1">Toda la <span className="r">comunidad</span></h1></div><button className="btn b-linea b-mini" onClick={exportar}>⬇️ Exportar CSV</button></div>
      <div className="panel crema mt" style={{ padding: 20 }}><div className="g3">
        <input type="text" placeholder="🔍 Buscar" value={q} onChange={e => setQ(e.target.value)} />
        <select value={rol} onChange={e => setRol(e.target.value)}><option value="">Todos los roles</option>{Object.entries(ROL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select value={est} onChange={e => setEst(e.target.value)}><option value="">Todos los estados</option>{Object.entries(EST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div></div>
      {lista === null ? <div className="cargando">Cargando…</div> : (
        <div className="scroll mt"><table className="tabla"><thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Alta</th></tr></thead><tbody>
          {f.map(u => <tr key={u.id}><td><FichaUsuario u={u} /></td>
            <td><select value={u.rol} onChange={e => cambiar(u, { rol: e.target.value as Rol })} style={{ padding: '7px 10px', fontSize: 13 }}>{Object.entries(ROL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
            <td><select value={u.estado} onChange={e => cambiar(u, { estado: e.target.value as Estado })} style={{ padding: '7px 10px', fontSize: 13 }}>{Object.entries(EST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
            <td style={{ whiteSpace: 'nowrap' }}>{fecha(u.created_at)}</td></tr>)}
        </tbody></table></div>)}
      <p style={{ color: 'var(--gris)', fontSize: 13 }}>Cambiar el rol de alumni a empresa (o al revés) no crea su ficha del otro tipo; úsalo sobre todo para nombrar administradores.</p>
    </>
  )
}

export function AdminOfertas() {
  const [lista, setLista] = useState<(Oferta & { candidaturas: { estado: string }[] })[] | null>(null)
  const cargar = () => supabase.from('ofertas').select('*, empresas(razon_social), candidaturas(estado)').order('created_at', { ascending: false }).then(({ data }) => setLista((data || []) as never))
  useEffect(() => { cargar() }, [])
  async function estado(o: Oferta, e: string) { const { error } = await supabase.from('ofertas').update({ estado: e }).eq('id', o.id); if (error) alert(errorES(error.message)); else cargar() }
  return (
    <>
      <span className="kicker">💼 Bolsa de empleo</span>
      <h1 className="h1 mt1">Todas las <span className="r">ofertas</span></h1>
      {lista === null ? <div className="cargando">Cargando…</div> : !lista.length ? <div className="vacio mt">Aún no hay ofertas.</div> : (
        <div className="scroll mt"><table className="tabla"><thead><tr><th>Oferta</th><th>Empresa</th><th>Tipo</th><th>Candidaturas</th><th>Estado</th></tr></thead><tbody>
          {lista.map(o => <tr key={o.id}><td><b>{o.titulo}</b><br /><small style={{ color: 'var(--gris)' }}>{fecha(o.created_at)}{o.ciclos.length ? ' · ' + o.ciclos.join(', ') : ''}</small></td><td>{o.empresas?.razon_social}</td><td>{TIPOS[o.tipo]}</td>
            <td>{o.candidaturas.length}{o.candidaturas.length > 0 && <><br /><small style={{ color: 'var(--gris)' }}>{Object.entries(o.candidaturas.reduce((m: Record<string, number>, c) => ({ ...m, [c.estado]: (m[c.estado] || 0) + 1 }), {})).map(([k, n]) => ESTADOS_CAND[k].split(' ')[0] + ' ' + n).join('  ')}</small></>}</td>
            <td><select value={o.estado} onChange={e => estado(o, e.target.value)} style={{ padding: '7px 10px', fontSize: 13 }}><option value="publicada">🟢 Publicada</option><option value="borrador">📝 Borrador</option><option value="cerrada">🔒 Cerrada</option><option value="retirada">⛔ Retirada por DOSA</option></select></td></tr>)}
        </tbody></table></div>)}
    </>
  )
}

function useCrud<T extends { id: string }>(tabla: 'ventajas' | 'eventos', orden: string) {
  const [lista, setLista] = useState<T[] | null>(null)
  const cargar = () => supabase.from(tabla).select('*').order(orden).then(({ data }) => setLista((data || []) as T[]))
  useEffect(() => { cargar() }, [])
  async function guardar(fila: Partial<T>) {
    const { id, ...resto } = fila as T
    const datos = resto as Record<string, unknown>
    const r = id ? await supabase.from(tabla).update(datos as never).eq('id', id) : await supabase.from(tabla).insert(datos as never)
    if (r.error) { alert(errorES(r.error.message)); return false }
    cargar(); return true
  }
  async function borrar(id: string) { if (confirm('¿Borrar? No se puede deshacer.')) { await supabase.from(tabla).delete().eq('id', id); cargar() } }
  return { lista, guardar, borrar }
}

export function AdminVentajas() {
  const { lista, guardar, borrar } = useCrud<Ventaja>('ventajas', 'orden')
  const [ed, setEd] = useState<Partial<Ventaja> | null>(null)
  async function enviar(e: FormEvent) { e.preventDefault(); if (await guardar({ ...ed, orden: Number(ed?.orden || 0) })) setEd(null) }
  const set = (k: keyof Ventaja) => (e: { target: { value: string } }) => setEd({ ...ed, [k]: e.target.value })
  return (
    <>
      <div className="entre"><div><span className="kicker">🎁 Ventajas</span><h1 className="h1 mt1">Ventajas para <span className="r">alumni</span></h1></div><button className="btn b-rojo" onClick={() => setEd({ categoria: 'otros', emoji: '🎁', activa: true, orden: (lista?.length || 0) + 1 })}>➕ Nueva ventaja</button></div>
      <p className="lead mt1">Las inactivas no las ven los alumni. Las de ejemplo están desactivadas hasta que confirméis que existen.</p>
      {lista === null ? <div className="cargando">Cargando…</div> : (
        <div className="g3 mt">{lista.map(v => (
          <div key={v.id} className="card" style={{ opacity: v.activa ? 1 : .6 }}>
            <div className="entre"><span className="emo" style={{ margin: 0 }}>{v.emoji}</span><span className={'chip ' + (v.activa ? 'ok' : '')}>{v.activa ? 'Activa' : 'Inactiva'}</span></div>
            <h3 className="mt1">{v.titulo}</h3><p>{v.descripcion}</p>
            <div className="fila mt1"><button className="btn b-linea b-mini" onClick={() => setEd(v)}>Editar</button><button className="btn b-gris b-mini" onClick={() => guardar({ id: v.id, activa: !v.activa })}>{v.activa ? 'Desactivar' : 'Activar'}</button><button className="btn b-gris b-mini" onClick={() => borrar(v.id)}>🗑️</button></div>
          </div>))}</div>)}
      {ed && <div className="modal" onClick={() => setEd(null)}><div onClick={e => e.stopPropagation()}>
        <h2 className="h2">{ed.id ? 'Editar' : 'Nueva'} <span className="r">ventaja</span></h2>
        <form className="form mt" onSubmit={enviar}>
          <div className="g2" style={{ gridTemplateColumns: '90px 1fr' }}><label className="campo">Emoji<input type="text" value={ed.emoji || ''} onChange={set('emoji')} /></label><label className="campo">Título<input type="text" required value={ed.titulo || ''} onChange={set('titulo')} /></label></div>
          <label className="campo">Descripción<textarea value={ed.descripcion || ''} onChange={set('descripcion')} /></label>
          <div className="g3"><label className="campo">Categoría<select value={ed.categoria} onChange={set('categoria')}><option value="empleo">Empleo</option><option value="formacion">Formación</option><option value="ocio">Ocio y deporte</option><option value="descuentos">Descuentos</option><option value="otros">Otros</option></select></label><label className="campo">Partner<input type="text" value={ed.partner || ''} onChange={set('partner')} /></label><label className="campo">Orden<input type="number" value={ed.orden ?? 0} onChange={set('orden')} /></label></div>
          <div className="g2"><label className="campo">Código <small>(opcional)</small><input type="text" value={ed.codigo || ''} onChange={set('codigo')} /></label><label className="campo">Enlace <small>(opcional)</small><input type="url" value={ed.enlace || ''} onChange={set('enlace')} /></label></div>
          <label className="check"><input type="checkbox" checked={!!ed.activa} onChange={e => setEd({ ...ed, activa: e.target.checked })} /><span>Activa (visible para alumni)</span></label>
          <div className="fila"><button className="btn b-rojo">Guardar</button><button type="button" className="btn b-linea" onClick={() => setEd(null)}>Cancelar</button></div>
        </form></div></div>}
    </>
  )
}

const aLocal = (s?: string) => { if (!s) return ''; const d = new Date(s); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }

export function AdminEventos() {
  const { lista, guardar, borrar } = useCrud<Evento>('eventos', 'fecha')
  const [ed, setEd] = useState<Partial<Evento> | null>(null)
  const [ins, setIns] = useState<{ ev: Evento; gente: { nombre: string; email: string }[] } | null>(null)
  async function enviar(e: FormEvent) { e.preventDefault(); if (await guardar({ ...ed, fecha: new Date(ed!.fecha!).toISOString(), aforo: ed?.aforo ? Number(ed.aforo) : null })) setEd(null) }
  async function verIns(ev: Evento) {
    const { data } = await supabase.from('inscripciones_evento').select('alumni(perfiles(nombre, apellidos, email))').eq('evento_id', ev.id)
    setIns({ ev, gente: (data || []).map((r: any) => ({ nombre: nombreCompleto(r.alumni?.perfiles), email: r.alumni?.perfiles?.email })) })
  }
  const set = (k: keyof Evento) => (e: { target: { value: string } }) => setEd({ ...ed, [k]: e.target.value })
  return (
    <>
      <div className="entre"><div><span className="kicker">📅 Eventos</span><h1 className="h1 mt1">Eventos <span className="r">alumni</span></h1></div><button className="btn b-rojo" onClick={() => setEd({ emoji: '📅', publicado: true })}>➕ Nuevo evento</button></div>
      {lista === null ? <div className="cargando">Cargando…</div> : !lista.length ? <div className="vacio mt">No hay eventos.</div> : (
        <div className="g3 mt">{lista.map(v => (
          <div key={v.id} className="card" style={{ opacity: v.publicado ? 1 : .6 }}>
            <div className="entre"><span className="emo" style={{ margin: 0 }}>{v.emoji}</span><span className={'chip ' + (v.publicado ? 'ok' : '')}>{v.publicado ? 'Publicado' : 'Oculto'}</span></div>
            <h3 className="mt1">{v.titulo}</h3><p>📅 {fecha(v.fecha, true)}{v.lugar ? ' · ' + v.lugar : ''}{v.aforo ? ' · aforo ' + v.aforo : ''}</p>
            <div className="fila mt1"><button className="btn b-linea b-mini" onClick={() => setEd({ ...v, fecha: aLocal(v.fecha) })}>Editar</button><button className="btn b-gris b-mini" onClick={() => verIns(v)}>👥 Inscritos</button><button className="btn b-gris b-mini" onClick={() => guardar({ id: v.id, publicado: !v.publicado })}>{v.publicado ? 'Ocultar' : 'Publicar'}</button><button className="btn b-gris b-mini" onClick={() => borrar(v.id)}>🗑️</button></div>
          </div>))}</div>)}
      {ed && <div className="modal" onClick={() => setEd(null)}><div onClick={e => e.stopPropagation()}>
        <h2 className="h2">{ed.id ? 'Editar' : 'Nuevo'} <span className="r">evento</span></h2>
        <form className="form mt" onSubmit={enviar}>
          <div className="g2" style={{ gridTemplateColumns: '90px 1fr' }}><label className="campo">Emoji<input type="text" value={ed.emoji || ''} onChange={set('emoji')} /></label><label className="campo">Título<input type="text" required value={ed.titulo || ''} onChange={set('titulo')} /></label></div>
          <label className="campo">Descripción<textarea value={ed.descripcion || ''} onChange={set('descripcion')} /></label>
          <div className="g3"><label className="campo">Fecha y hora<input type="datetime-local" required value={(ed.fecha as string) || ''} onChange={set('fecha')} /></label><label className="campo">Lugar<input type="text" value={ed.lugar || ''} onChange={set('lugar')} /></label><label className="campo">Aforo <small>(vacío = sin límite)</small><input type="number" value={ed.aforo ?? ''} onChange={set('aforo')} /></label></div>
          <label className="check"><input type="checkbox" checked={!!ed.publicado} onChange={e => setEd({ ...ed, publicado: e.target.checked })} /><span>Publicado (visible para alumni)</span></label>
          <div className="fila"><button className="btn b-rojo">Guardar</button><button type="button" className="btn b-linea" onClick={() => setEd(null)}>Cancelar</button></div>
        </form></div></div>}
      {ins && <div className="modal" onClick={() => setIns(null)}><div onClick={e => e.stopPropagation()}>
        <h2 className="h2">Inscritos · <span className="r">{ins.ev.titulo}</span></h2>
        {!ins.gente.length ? <div className="vacio mt">Nadie se ha apuntado todavía.</div> : <table className="tabla mt"><tbody>{ins.gente.map((g, i) => <tr key={i}><td>{g.nombre}</td><td><a className="r" href={'mailto:' + g.email}>{g.email}</a></td></tr>)}</tbody></table>}
        <div className="fila mt">{ins.gente.length > 0 && <a className="btn b-rojo b-mini" href={'mailto:?bcc=' + ins.gente.map(g => g.email).join(',')}>✉️ Escribir a todos</a>}<button className="btn b-linea b-mini" onClick={() => setIns(null)}>Cerrar</button></div>
      </div></div>}
    </>
  )
}
