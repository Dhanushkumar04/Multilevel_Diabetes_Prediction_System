import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabaseClient'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import BMICalculator from './pages/BMICalculator'
import TranslateReport from './pages/TranslateReport'
import Tracker from './pages/Tracker'
import { LanguageProvider, useLanguage } from './context/LanguageContext'

const FloatingLanguageToggle = () => {
  const { language, toggleLanguage } = useLanguage();
  return (
    <button 
      onClick={toggleLanguage}
      className="fixed bottom-6 right-6 z-50 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg rounded-full px-4 py-3 font-semibold text-sm flex items-center gap-2 transition-all hover:scale-105"
      title={language === 'en' ? "Switch to Tamil" : "Switch to English"}
    >
      <span className="text-xl">த</span> / A 
      <span className="ml-1 opacity-80 text-xs">({language === 'en' ? "தமிழ்" : "English"})</span>
    </button>
  );
}

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return <div className="h-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
    </div>
  }

  return (
    <LanguageProvider>
      <Router>
        <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 relative">
          <Routes>
            <Route path="/admin" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            
            <Route path="/login" element={!session ? <Login /> : <Navigate to="/" />} />
            <Route path="/register" element={!session ? <Register /> : <Navigate to="/" />} />
            <Route path="/bmi" element={session ? <BMICalculator /> : <Navigate to="/login" />} />
            <Route path="/tracker" element={session ? <Tracker /> : <Navigate to="/login" />} />
            <Route path="/translate-report" element={session ? <TranslateReport /> : <Navigate to="/login" />} />
            <Route path="/" element={session ? <Dashboard session={session} /> : <Navigate to="/login" />} />
          </Routes>
          <FloatingLanguageToggle />
        </div>
      </Router>
    </LanguageProvider>
  )
}

export default App
