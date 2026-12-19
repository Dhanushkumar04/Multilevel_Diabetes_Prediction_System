import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { Activity, Lock, Mail, User } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

export default function Register() {
  const { t } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleRegister = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: { data: { full_name: name }}
    })
    
    if (error) setError(error.message)
    else setSuccess(true)
    setLoading(false)
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md p-8 glass-panel rounded-2xl shadow-xl text-center">
          <h2 className="text-2xl font-bold mb-4">{t('Check your email')}</h2>
          <p className="text-slate-500 mb-6">We've sent a verification link to {email}. Please verify your account to continue.</p>
          <Link to="/login" className="text-emerald-600 hover:underline">{t('Return to Login')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md p-8 glass-panel rounded-2xl shadow-xl">
        <div className="flex justify-center mb-6">
          <div className="p-3 bg-emerald-100 rounded-full text-emerald-600">
            <Activity size={32} />
          </div>
        </div>
        <h2 className="text-3xl font-bold text-center mb-2">{t('Create Account')}</h2>
        <p className="text-center text-slate-500 mb-8">{t('Join the Diabetes Prediction System')}</p>

        {error && <div className="p-3 mb-6 text-sm text-red-600 bg-red-100 rounded-lg">{error}</div>}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t('Full Name')}</label>
            <div className="relative">
              <User className="absolute left-3 top-3 text-slate-400" size={18} />
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                placeholder="Dr. John Doe" 
                required 
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('Email')}</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                placeholder="email@example.com" 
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
            className="w-full mt-4 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-md transition-colors disabled:opacity-50"
          >
            {loading ? '...' : t('Register')}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          {t('Already have an account?')} <Link to="/login" className="text-emerald-600 hover:underline">{t('Log in')}</Link>
        </p>
      </div>
    </div>
  )
}
