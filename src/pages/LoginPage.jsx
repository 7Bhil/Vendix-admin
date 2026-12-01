import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import adminService from '../api/adminService'

const CURRENT_YEAR = new Date().getFullYear()

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const from = location.state?.from

  const redirectTo = from
    ? `${from.pathname}${from.search || ''}${from.hash || ''}`
    : '/'

  const [credentials, setCredentials] = useState({
    phone: '',
    password: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target

    setCredentials((prev) => ({
      ...prev,
      [name]: value,
    }))

    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!credentials.phone.trim() || !credentials.password) {
      setError('Veuillez remplir tous les champs.')
      return
    }

    setLoading(true)

    try {
      const data = await adminService.login({
        phone: credentials.phone.trim(),
        password: credentials.password,
      })

      const user = data.user || data.admin

      if (user?.role && user.role !== 'ADMIN') {
        adminService.logout()
        setError("Vous n'avez pas les droits d'accès à cette console.")
        return
      }

      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message || 'Identifiants incorrects.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-surface-canvas lg:grid-cols-12">
      {/* Panneau identité (ordinateur) */}
      <section className="hidden flex-col justify-between bg-sidebar-bg p-12 text-white lg:col-span-5 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
            <ShieldCheck size={22} strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">VENDIX</p>
            <p className="text-xs text-slate-400">Administration Plateforme</p>
          </div>
        </div>

        <div className="max-w-sm space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-400">
              Console de supervision
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Pilotez l'écosystème Vendix en toute maîtrise.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Suivi des commerçants, modération des signalements et journal
              d'audit immuable dans une interface unique.
            </p>
          </div>

          <ul className="space-y-3 border-t border-sidebar-border pt-6 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-teal-400" />
              <span>Contrôle d'accès strict réservé au rôle Super-Admin</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-teal-400" />
              <span>Journalisation automatique de chaque action critique</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-teal-400" />
              <span>Supervision temps réel des boutiques et signalements</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          © {CURRENT_YEAR} Vendix. Tous droits réservés.
        </p>
      </section>

      {/* Formulaire de connexion */}
      <section className="flex items-center justify-center px-5 py-12 lg:col-span-7">
        <div className="w-full max-w-md">
          {/* En-tête mobile */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink">
                Vendix Admin
              </h1>
              <p className="text-xs text-ink-muted">
                Console de supervision et d'administration
              </p>
            </div>
          </div>

          <div className="admin-card p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-ink">
                Connexion
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Connectez-vous pour accéder à votre espace sécurisé.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700"
              >
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="phone"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Numéro de téléphone
                </label>

                <div className="relative">
                  <Phone
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
                  />

                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    value={credentials.phone}
                    onChange={handleChange}
                    placeholder="+22901XXXXXXXX"
                    autoComplete="tel"
                    className="admin-input pl-10"
                  />
                </div>

                <p className="mt-1.5 text-xs text-ink-muted">
                  Format international : +22901XXXXXXXX
                </p>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Mot de passe
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
                  />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={credentials.password}
                    onChange={handleChange}
                    placeholder="Votre mot de passe"
                    autoComplete="current-password"
                    className="admin-input pl-10 pr-11"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted transition hover:text-ink"
                    aria-label={
                      showPassword
                        ? 'Masquer le mot de passe'
                        : 'Afficher le mot de passe'
                    }
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="admin-btn-primary w-full py-3"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Connexion en cours...
                  </>
                ) : (
                  <>
                    Connexion à la console d'administration
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-line pt-4 text-center">
              <p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
                <ShieldCheck size={14} className="text-brand" />
                Accès réservé aux administrateurs autorisés
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
