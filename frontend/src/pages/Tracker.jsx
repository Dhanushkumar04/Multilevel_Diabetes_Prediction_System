import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8000');

export default function Tracker() {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-100">
      <header className="flex items-center gap-4 px-6 py-4 bg-white shadow-sm z-10">
        <Link to="/" className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-500">
          {t('Diabetes Tracker')}
        </h1>
      </header>
      <main className="flex-1 overflow-hidden">
        <iframe 
          src={`${API_URL}/tracker_api/`} 
          className="w-full h-full border-none"
          title="Diabetes Tracker"
        />
      </main>
    </div>
  );
}
