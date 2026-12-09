import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Perfil } from './lib'

interface Ctx {
  session: Session | null
  perfil: Perfil | null
  cargando: boolean
  recargar: () => Promise<void>
  salir: () => Promise<void>
}
const AuthCtx = createContext<Ctx>(null as unknown as Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [cargando, setCargando] = useState(true)

  const cargarPerfil = useCallback(async (s: Session | null) => {
    if (!s) { setPerfil(null); return }
    const { data } = await supabase.from('perfiles').select('*').eq('id', s.user.id).maybeSingle()
    setPerfil(data as Perfil | null)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await cargarPerfil(data.session)
      setCargando(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setTimeout(() => { cargarPerfil(s) }, 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [cargarPerfil])

  const recargar = useCallback(() => cargarPerfil(session), [cargarPerfil, session])
  const salir = useCallback(async () => { await supabase.auth.signOut(); setPerfil(null) }, [])

  return <AuthCtx.Provider value={{ session, perfil, cargando, recargar, salir }}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
