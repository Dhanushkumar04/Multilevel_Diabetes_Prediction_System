import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { supabase } from '../lib/supabaseClient'
import { Link } from 'react-router-dom'
import { LogOut, History, Activity, Languages, Calculator } from 'lucide-react'
import ChatInterface from '../components/ChatInterface'
import PredictionInterface from '../components/PredictionInterface'
import HistorySidebar from '../components/HistorySidebar'
import { useLanguage } from '../context/LanguageContext'

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8000')

export default function Dashboard({ session }) {
  const [patientData, setPatientData] = useState({
    FBS: '',
    PPBS: '',
    HbA1c: '',
    Gender: '',
    Age: '',
    Weight: '',
    Height: '',
    BMI: ''
  })
  
  // A simple function to trigger prediction, usually from Chat saying "Start Diabetes Prediction"
  const [triggerPrediction, setTriggerPrediction] = useState(false)
  
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const { t } = useLanguage()

  useEffect(() => {
    if (session?.user?.email) {
      axios.post(`${API_URL}/sync-user`, { email: session.user.email }).catch(err => console.error(err))
    }
  }, [session])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  // Callback from OCR/Chat to auto-fill the form
  const handleExtractedData = (data) => {
    setPatientData(prev => ({
      ...prev,
      ...data
    }))
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-100">
      {/* Top Navbar */}
      <header className="flex justify-between items-center px-6 py-4 bg-white shadow-sm z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold">
            DP
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-500">
            {t('Explainable Diabetes Predictor')}
          </h1>
        </div>
        <div className="flex items-center gap-4">


          <Link 
            to="/tracker"
            className="flex items-center gap-2 p-2 px-3 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 rounded-lg transition-colors"
          >
            <Activity size={16} /> {t('Diabetes Tracker')}
          </Link>
          <button 
            onClick={() => setIsHistoryOpen(true)}
            className="flex items-center gap-2 p-2 px-3 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 rounded-lg transition-colors"
          >
            <History size={16} /> {t('History')}
          </button>
          <span className="text-sm text-slate-500 border-l border-slate-200 pl-4">
            {session?.user?.user_metadata?.full_name || session?.user?.email}
          </span>
          <button 
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
            title="Log out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>
      
      <HistorySidebar session={session} isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />

      {/* Main Content Area - Split Screen */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Left Side: Chat Interface */}
        <section className="w-full md:w-5/12 lg:w-4/12 h-[50vh] md:h-full border-b md:border-b-0 md:border-r border-slate-200 z-10 flex flex-col">
          <ChatInterface 
             session={session}
             onDataExtracted={handleExtractedData}
             onTriggerPrediction={() => setTriggerPrediction(true)}
          />
        </section>

        {/* Right Side: Prediction Interface */}
        <section className="w-full md:w-7/12 lg:w-8/12 h-[50vh] md:h-full overflow-y-auto bg-slate-50/50">
          <PredictionInterface 
            patientData={patientData}
            setPatientData={setPatientData}
            triggerPrediction={triggerPrediction}
            setTriggerPrediction={setTriggerPrediction}
          />
        </section>
      </main>
    </div>
  )
}
