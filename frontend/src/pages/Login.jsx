import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { Activity, Lock, Mail } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

export default function Login() {
  const { t } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md p-8 glass-panel rounded-2xl shadow-xl">
        <div className="flex justify-center mb-6">
          <div className="p-3 bg-emerald-100 rounded-full text-emerald-600">
            <Activity size={32} />
          </div>
        </div>
        <h2 className="text-3xl font-bold text-center mb-2">{t('Welcome Back')}</h2>
        <p className="text-center text-slate-500 mb-8">{t('Login to access your diabetes dashboard')}</p>

        {error && <div className="p-3 mb-6 flex text-sm text-red-600 bg-red-100 rounded-lg">{error}</div>}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-1">{t('Email')}</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                placeholder="doctor@example.com" 
                required 
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('Password')}</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                placeholder="••••••••" 
                required 
              />
            </div>
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-md transition-colors disabled:opacity-50"
          >
            {loading ? '...' : t('Sign In')}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          {t("Don't have an account?")} <Link to="/register" className="text-emerald-600 hover:underline">{t('Register here')}</Link>
        </p>
      </div>
    </div>
  )
}
