import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://rpziglwfrhdnhozybagc.supabase.co',
  'sb_publishable_L-9kXhGccTMkaBijZGmJoQ_GcEoBxfH',
)

export type Rol = 'alumni' | 'empresa' | 'admin'
export type Estado = 'pendiente' | 'aprobado' | 'rechazado' | 'bloqueado'

export interface Perfil {
  id: string; rol: Rol; estado: Estado
  nombre: string | null; apellidos: string | null; email: string | null; telefono: string | null
  nota_admin: string | null; created_at: string
}
export interface Alumni {
  id: string; etapa: string | null; ciclo: string | null; promocion: number | null
  empresa_actual: string | null; puesto: string | null; linkedin: string | null; bio: string | null
  cv_path: string | null; busca_empleo: boolean; visible_directorio: boolean
}
export interface Empresa {
  id: string; razon_social: string; cif: string | null; sector: string | null; web: string | null
  ciudad: string | null; descripcion: string | null; logo_url: string | null
  persona_contacto: string | null; cargo_contacto: string | null
}
export interface Oferta {
  id: string; empresa_id: string; titulo: string; descripcion: string | null; requisitos: string | null
  ciclos: string[]; tipo: 'empleo' | 'practicas' | 'beca' | 'freelance'; jornada: string | null
  modalidad: string | null; ubicacion: string | null; salario: string | null
  estado: 'borrador' | 'publicada' | 'cerrada' | 'retirada'; cierra_el: string | null; created_at: string
  empresas?: Pick<Empresa, 'razon_social' | 'sector' | 'web' | 'ciudad' | 'descripcion'> | null
}
export interface Candidatura {
  id: string; oferta_id: string; alumni_id: string; mensaje: string | null
  estado: 'enviada' | 'vista' | 'preseleccionada' | 'descartada' | 'contratada'; created_at: string
}
export interface Ventaja {
  id: string; titulo: string; descripcion: string | null; categoria: string; partner: string | null
  codigo: string | null; enlace: string | null; emoji: string | null; activa: boolean; orden: number
}
export interface Evento {
  id: string; titulo: string; descripcion: string | null; fecha: string; lugar: string | null
  aforo: number | null; emoji: string | null; publicado: boolean
}

export const ETAPAS = ['ESO', 'Bachillerato', 'FP Grado Básico', 'FP Grado Medio', 'FP Grado Superior']
export const CICLOS: Record<string, string[]> = {
  'FP Grado Básico': ['Servicios Administrativos', 'Electricidad y Electrónica', 'Fabricación y Montaje', 'Informática y Comunicaciones'],
  'FP Grado Medio': ['Instalaciones Eléctricas y Automáticas', 'Instalaciones de Telecomunicaciones', 'Mecanizado', 'Soldadura y Calderería', 'Sistemas Microinformáticos y Redes', 'Mantenimiento Electromecánico', 'Guía en el Medio Natural y de Tiempo Libre'],
  'FP Grado Superior': ['Marketing y Publicidad', 'Desarrollo de Aplicaciones Multiplataforma', 'Enseñanza y Animación Sociodeportiva', 'Mecatrónica Industrial', 'Diseño en Fabricación Mecánica', 'Construcciones Metálicas', 'Sistemas de Telecomunicaciones e Informáticos'],
  'Bachillerato': ['Ciencias y Tecnología', 'Ciencias Sociales', 'Humanidades', 'Bachillerato Dual'],
  'ESO': ['ESO'],
}
export const TODOS_CICLOS = [...CICLOS['FP Grado Básico'], ...CICLOS['FP Grado Medio'], ...CICLOS['FP Grado Superior']]

export const TIPOS: Record<string, string> = { empleo: '💼 Empleo', practicas: '🎓 Prácticas', beca: '🏅 Beca', freelance: '🧑‍💻 Freelance' }
export const ESTADOS_CAND: Record<string, string> = {
  enviada: '📨 Enviada', vista: '👀 Vista', preseleccionada: '⭐ Preseleccionada', descartada: '🙅 Descartada', contratada: '🎉 Contratada',
}

export const fecha = (s: string, hora = false) =>
  new Date(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', ...(hora ? { hour: '2-digit', minute: '2-digit' } : {}) })

export const nombreCompleto = (p?: { nombre: string | null; apellidos: string | null } | null) =>
  [p?.nombre, p?.apellidos].filter(Boolean).join(' ') || 'Sin nombre'

export function errorES(msg?: string) {
  if (!msg) return 'Ha ocurrido un error. Inténtalo de nuevo.'
  if (/Invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.'
  if (/Email not confirmed/i.test(msg)) return 'Tienes que confirmar tu correo antes de entrar. Revisa tu bandeja de entrada.'
  if (/already registered|already been registered/i.test(msg)) return 'Ya existe una cuenta con ese correo.'
  if (/Password should be at least/i.test(msg)) return 'La contraseña debe tener al menos 8 caracteres.'
  if (/rate limit/i.test(msg)) return 'Demasiados intentos. Espera unos minutos.'
  if (/duplicate key/i.test(msg)) return 'Ya lo habías hecho antes.'
  if (/row-level security|No autorizado/i.test(msg)) return 'No tienes permiso para hacer esto.'
  return msg
}
