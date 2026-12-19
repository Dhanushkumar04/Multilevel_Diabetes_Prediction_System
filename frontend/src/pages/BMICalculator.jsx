import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Activity, Info } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

export default function BMICalculator() {
  const { t } = useLanguage()
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [bmi, setBmi] = useState(null)
  const [category, setCategory] = useState('')

  const handleCalculate = (e) => {
    e.preventDefault()
    if (weight && height) {
      const heightInMeters = parseFloat(height) / 100
      const weightInKg = parseFloat(weight)
      const calculatedBmi = weightInKg / (heightInMeters * heightInMeters)
      setBmi(calculatedBmi.toFixed(1))

      if (calculatedBmi < 18.5) {
        setCategory('Underweight')
      } else if (calculatedBmi >= 18.5 && calculatedBmi < 24.9) {
        setCategory('Normal')
      } else if (calculatedBmi >= 25 && calculatedBmi < 29.9) {
        setCategory('Overweight')
      } else {
        setCategory('Obese')
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
        <Link to="/" className="inline-flex items-center text-emerald-600 hover:text-emerald-700 mb-6 font-medium text-sm transition-colors">
          <ArrowLeft size={16} className="mr-1" /> Back to Dashboard
        </Link>
        
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
            <Activity size={24} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">{t('BMI Calculator')}</h1>
        </div>

        <form onSubmit={handleCalculate} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">{t('Weight (kg)')}</label>
            <input 
              type="number" 
              step="any"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              placeholder="e.g. 70"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">{t('Height (cm)')}</label>
            <input 
              type="number" 
              step="any"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              placeholder="e.g. 175"
              required
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all hover:-translate-y-0.5"
          >
            {t('Calculate BMI')}
          </button>
        </form>

        {bmi && (
          <div className="mt-8 p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center flex flex-col items-center">
            <p className="text-slate-500 text-sm font-medium mb-1">{t('Your BMI is')}</p>
            <div className="text-5xl font-extrabold text-slate-800 mb-2">{bmi}</div>
            <div className={`px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider ${
              category === 'Underweight' ? 'bg-blue-100 text-blue-700' :
              category === 'Normal' ? 'bg-emerald-100 text-emerald-700' :
              category === 'Overweight' ? 'bg-yellow-100 text-yellow-700' :
              'bg-red-100 text-red-700'
            }`}>
              {t(category)}
            </div>
            
            <div className="mt-6 flex items-start gap-2 text-left bg-white p-4 rounded-xl shadow-sm border border-slate-100 w-full text-sm text-slate-600">
               <Info className="text-blue-500 shrink-0 mt-0.5" size={16} />
               <p>
                 {category === 'Normal' ? 
                    "You have a healthy weight for your height. Keep it up!" : 
                    "Maintaining a healthy BMI significantly reduces your risk of type 2 diabetes and cardiovascular diseases."}
               </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
