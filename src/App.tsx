import { useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import { Cursor, ScrollSuave } from './efectos'
import { AlumniInicio, EmpresaInicio, AdminPanel } from './paneles'
import { nombreCompleto, type Rol } from './lib'
import { Landing, Login, Registro, Recuperar, NuevaClave, Pendiente } from './pages/publicas'
import { Ofertas, OfertaDetalle, MisCandidaturas, Ventajas, Eventos, Directorio, PerfilAlumni } from './pages/alumni'
import { OfertaForm, Candidatos, PerfilEmpresa } from './pages/empresa'
import { AdminAltas, AdminUsuarios, AdminOfertas, AdminVentajas, AdminEventos } from './pages/admin'

const MENUS: Record<Rol, [string, string][]> = {
  alumni: [['/app', '🏠 Inicio'], ['/app/ofertas', '💼 Empleo'], ['/app/candidaturas', '📨 Mis candidaturas'], ['/app/ventajas', '🎁 Ventajas'], ['/app/eventos', '📅 Eventos'], ['/app/directorio', '👥 Directorio'], ['/app/perfil', '🙂 Mi perfil']],
  empresa: [['/empresa', '💼 Mis ofertas'], ['/empresa/nueva', '➕ Publicar oferta'], ['/empresa/perfil', '🏢 Mi empresa']],
  admin: [['/admin', '📊 Panel'], ['/admin/altas', '✅ Altas'], ['/admin/usuarios', '👥 Usuarios'], ['/admin/ofertas', '💼 Ofertas'], ['/admin/ventajas', '🎁 Ventajas'], ['/admin/eventos', '📅 Eventos']],
}
export const INICIO: Record<Rol, string> = { alumni: '/app', empresa: '/empresa', admin: '/admin' }

function Marco({ children }: { children: ReactNode }) {
  const { perfil, salir } = useAuth()
  const [abierto, setAbierto] = useState(false)
  if (!perfil) return null
  return (
    <>
      <header className="top">
        <div className="in">
          <Link to={INICIO[perfil.rol]} className="marca"><img src="/logo-rojo-fill.svg" alt="Salesianos Domingo Savio" /><span className="tag">ALUMNI</span></Link>
          <nav className={'nav' + (abierto ? ' abierto' : '')} onClick={() => setAbierto(false)}>
            {MENUS[perfil.rol].map(([to, t]) => <NavLink key={to} to={to} end={to.split('/').length === 2} className={({ isActive }) => (isActive ? 'on' : '')}>{t}</NavLink>)}
          </nav>
          <div className="user">
            <span className="quien">{perfil.rol === 'empresa' ? '🏢' : perfil.rol === 'admin' ? '🛠️' : '🎓'} {nombreCompleto(perfil)}</span>
            <button className="btn b-linea b-mini" onClick={salir}>Salir</button>
            <button className="btn b-gris b-mini burger" onClick={() => setAbierto(!abierto)}>☰</button>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </>
  )
}

function Zona({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { session, perfil, cargando } = useAuth()
  const loc = useLocation()
  if (cargando) return <div className="cargando">Cargando… ⏳</div>
  if (!session) return <Navigate to="/entrar" state={{ desde: loc.pathname }} replace />
  if (!perfil) return <div className="cargando">Cargando tu perfil… ⏳</div>
  if (perfil.estado !== 'aprobado') return <Navigate to="/pendiente" replace />
  if (perfil.rol !== rol) return <Navigate to={INICIO[perfil.rol]} replace />
  return <Marco>{children}</Marco>
}

export default function App() {
  return (
    <>
    <ScrollSuave />
    <Cursor />
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/entrar" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/recuperar" element={<Recuperar />} />
      <Route path="/nueva-clave" element={<NuevaClave />} />
      <Route path="/pendiente" element={<Pendiente />} />

      <Route path="/app" element={<Zona rol="alumni"><AlumniInicio /></Zona>} />
      <Route path="/app/ofertas" element={<Zona rol="alumni"><Ofertas /></Zona>} />
      <Route path="/app/ofertas/:id" element={<Zona rol="alumni"><OfertaDetalle /></Zona>} />
      <Route path="/app/candidaturas" element={<Zona rol="alumni"><MisCandidaturas /></Zona>} />
      <Route path="/app/ventajas" element={<Zona rol="alumni"><Ventajas /></Zona>} />
      <Route path="/app/eventos" element={<Zona rol="alumni"><Eventos /></Zona>} />
      <Route path="/app/directorio" element={<Zona rol="alumni"><Directorio /></Zona>} />
      <Route path="/app/perfil" element={<Zona rol="alumni"><PerfilAlumni /></Zona>} />

      <Route path="/empresa" element={<Zona rol="empresa"><EmpresaInicio /></Zona>} />
      <Route path="/empresa/nueva" element={<Zona rol="empresa"><OfertaForm /></Zona>} />
      <Route path="/empresa/ofertas/:id" element={<Zona rol="empresa"><OfertaForm /></Zona>} />
      <Route path="/empresa/ofertas/:id/candidatos" element={<Zona rol="empresa"><Candidatos /></Zona>} />
      <Route path="/empresa/perfil" element={<Zona rol="empresa"><PerfilEmpresa /></Zona>} />

      <Route path="/admin" element={<Zona rol="admin"><AdminPanel /></Zona>} />
      <Route path="/admin/altas" element={<Zona rol="admin"><AdminAltas /></Zona>} />
      <Route path="/admin/usuarios" element={<Zona rol="admin"><AdminUsuarios /></Zona>} />
      <Route path="/admin/ofertas" element={<Zona rol="admin"><AdminOfertas /></Zona>} />
      <Route path="/admin/ventajas" element={<Zona rol="admin"><AdminVentajas /></Zona>} />
      <Route path="/admin/eventos" element={<Zona rol="admin"><AdminEventos /></Zona>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  )
}
