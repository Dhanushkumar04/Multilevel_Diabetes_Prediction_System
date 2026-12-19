import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Languages, Upload, FileText, Download, AlertTriangle } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8000')

export default function TranslateReport() {
  const { language, t } = useLanguage()
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [translatedText, setTranslatedText] = useState('')
  const [error, setError] = useState(null)

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setTranslatedText('')
      setError(null)
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setLoading(true)
    setError(null)
    setTranslatedText('')

    const formData = new FormData()
    formData.append('file', file)
    // We send target_language based on current language context
    // If context is 'en', we want English output. If 'ta', we want Tamil.
    formData.append('target_language', language === 'en' ? 'english' : 'tamil')

    try {
      const response = await axios.post(`${API_URL}/translate-document`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setTranslatedText(response.data.translated_text)
    } catch (err) {
      console.error(err)
      setError('Failed to translate the document. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!translatedText) return
    const blob = new Blob([translatedText], { type: 'text/plain;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `translated_report_${language}.txt`)
    document.body.appendChild(link)
    link.click()
    link.parentNode.removeChild(link)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
        <Link to="/" className="inline-flex items-center text-emerald-600 hover:text-emerald-700 mb-6 font-medium text-sm transition-colors">
          <ArrowLeft size={16} className="mr-1" /> Back to Dashboard
        </Link>
        
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
            <Languages size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{t('Translate Report')}</h1>
            <p className="text-sm text-slate-500">Upload a medical report to translate it to your preferred language.</p>
          </div>
        </div>

        {error && (
          <div className="p-4 mb-6 bg-red-50 text-red-600 rounded-xl border border-red-200 flex items-center gap-2 text-sm">
            <AlertTriangle size={18} />
            {error}
          </div>
        )}

        <div className="mb-8">
          <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-slate-300 border-dashed rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <Upload className="w-10 h-10 mb-3 text-slate-400" />
              <p className="mb-2 text-sm text-slate-500 font-semibold">{t('Upload a document or image to translate')}</p>
              <p className="text-xs text-slate-400">PNG, JPG, PDF (Max 5MB)</p>
            </div>
            <input type="file" className="hidden" onChange={handleFileChange} accept="image/*,application/pdf" />
          </label>
        </div>

        {file && (
          <div className="flex items-center justify-between p-4 mb-6 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-3 overflow-hidden">
              <FileText className="text-emerald-500 shrink-0" size={24} />
              <span className="text-sm font-medium text-slate-700 truncate">{file.name}</span>
            </div>
            <button 
              onClick={handleUpload}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white text-sm font-bold rounded-lg shadow transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              {loading ? (
                <><span className="w-4 h-4 border-2 border-white rounded-full border-t-transparent animate-spin"></span> {t('Translating...')}</>
              ) : (
                <><Languages size={16} /> {t('Translate')}</>
              )}
            </button>
          </div>
        )}

        {translatedText && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800">{t('Translated Content')}</h3>
              <button 
                onClick={handleDownload}
                className="flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-700 font-semibold bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                <Download size={16} /> {t('Download Translated Text')}
              </button>
            </div>
            <div className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl min-h-[150px] whitespace-pre-wrap text-sm text-slate-700 leading-relaxed overflow-y-auto max-h-[300px]">
              {translatedText}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
