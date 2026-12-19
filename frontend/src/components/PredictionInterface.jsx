import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Activity, Thermometer, User, Droplet, Heart, Dna, FileDown, AlertTriangle, CheckCircle, Info } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'
import { useLanguage } from '../context/LanguageContext'

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8000')

export default function PredictionInterface({ patientData, setPatientData, triggerPrediction, setTriggerPrediction }) {
  const { t, language } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [planLoading, setPlanLoading] = useState(false)
  const [planData, setPlanData] = useState(null)
  const [planError, setPlanError] = useState(null)
  const [activePlanTab, setActivePlanTab] = useState('diet') // 'diet' or 'exercise'

  const handleChange = (e) => {
    const { name, value } = e.target
    setPatientData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  useEffect(() => {
    if (patientData.Weight && patientData.Height) {
      const weight = parseFloat(patientData.Weight)
      const heightInMeters = parseFloat(patientData.Height) / 100
      if (heightInMeters > 0) {
        const bmi = (weight / (heightInMeters * heightInMeters)).toFixed(1)
        if (patientData.BMI !== bmi) {
          setPatientData(prev => ({ ...prev, BMI: bmi }))
        }
      }
    }
  }, [patientData.Weight, patientData.Height, patientData.BMI, setPatientData])

  const generatePlan = async (numericData, predictionResult) => {
    setPlanLoading(true)
    setPlanError(null)
    try {
      const payload = {
        patient_data: numericData,
        risk_level: predictionResult.risk_level,
        confidence_score: predictionResult.confidence_score,
        target_language: language === 'en' ? 'english' : 'tamil'
      }
      const response = await axios.post(`${API_URL}/generate-plan`, payload)
      setPlanData(response.data)
    } catch (err) {
      console.error(err)
      setPlanError('Failed to generate weekly plan.')
    } finally {
      setPlanLoading(false)
    }
  }

  // Refetch plan when language changes if result already exists
  useEffect(() => {
    if (result && patientData && patientData.FBS) {
      const numericData = {
        FBS: parseFloat(patientData.FBS),
        PPBS: parseFloat(patientData.PPBS),
        HbA1c: parseFloat(patientData.HbA1c),
        Gender: patientData.Gender,
        Age: parseFloat(patientData.Age),
        Weight: parseFloat(patientData.Weight),
        Height: parseFloat(patientData.Height),
        BMI: parseFloat(patientData.BMI)
      }
      generatePlan(numericData, result)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language])

  const handlePredict = async (e) => {
    if(e) e.preventDefault()
    
    // Check if at least one field is provided
    const hasAnyData = Object.values(patientData).some(val => val !== '' && val !== null && val !== undefined)
    if (!hasAnyData) {
      setError(`Please provide at least some patient data.`)
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setPlanData(null)
    setPlanError(null)

    try {
      const numericData = {
        FBS: parseFloat(patientData.FBS),
        PPBS: parseFloat(patientData.PPBS),
        HbA1c: parseFloat(patientData.HbA1c),
        Gender: patientData.Gender,
        Age: parseFloat(patientData.Age),
        Weight: parseFloat(patientData.Weight),
        Height: parseFloat(patientData.Height),
        BMI: parseFloat(patientData.BMI)
      }

      const response = await axios.post(`${API_URL}/predict`, numericData)
      setResult(response.data)
      
      // Trigger plan generation in background
      // If triggered automatically (no 'e'), add a delay to avoid Gemini API burst rate limits
      if (!e) {
        setTimeout(() => {
          generatePlan(numericData, response.data)
        }, 3000)
      } else {
        generatePlan(numericData, response.data)
      }
      
      // Reset trigger if it came from chat
      if(setTriggerPrediction) setTriggerPrediction(false)
      
    } catch (err) {
      console.error(err)
      setError('Failed to get prediction from server. Ensure backend is running.')
    } finally {
      setLoading(false)
    }
  }

  // Trigger from parent
  useEffect(() => {
    if (triggerPrediction) {
      // Focus and automatically predict
      window.scrollTo({ top: 0, behavior: 'smooth' })
      handlePredict()
    }
  }, [triggerPrediction])



  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto flex flex-col gap-6">
      
      {/* Form Section */}
      <div className={`p-6 bg-white rounded-2xl shadow-sm border ${triggerPrediction ? 'ring-2 ring-emerald-500 ring-offset-2' : 'border-slate-200'}`}>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
           <Activity className="text-emerald-500" />
           {t('Patient Biometrics Form')}
        </h2>
        <p className="text-sm text-slate-500 mb-6">{t('Enter details manually or use OCR upload from the chat to auto-fill.')}</p>
        
        {error && <div className="p-3 mb-4 text-sm text-red-600 bg-red-50 rounded-lg border border-red-200 flex items-center gap-2"><AlertTriangle size={16}/>{error}</div>}

        <form onSubmit={handlePredict} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* FBS */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('Fasting Blood Sugar (FBS)')}</label>
            <div className="relative">
              <Thermometer className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input type="number" step="any" name="FBS" value={patientData.FBS} onChange={handleChange} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="mg/dL" />
            </div>
          </div>
          
          {/* PPBS */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('Postprandial Blood Sugar (PPBS)')}</label>
            <div className="relative">
              <Activity className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input type="number" step="any" name="PPBS" value={patientData.PPBS} onChange={handleChange} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="mg/dL" />
            </div>
          </div>

          {/* HbA1c */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('HbA1c')}</label>
            <div className="relative">
              <Droplet className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input type="number" step="any" name="HbA1c" value={patientData.HbA1c} onChange={handleChange} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="%" />
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('Gender')}</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <select name="Gender" value={patientData.Gender} onChange={handleChange} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none appearance-none">
                <option value="" disabled>{t('Select Gender')}</option>
                <option value="Male">{t('Male')}</option>
                <option value="Female">{t('Female')}</option>
                <option value="Other">{t('Other')}</option>
              </select>
            </div>
          </div>

          {/* Age */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('Age')}</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input type="number" step="any" name="Age" value={patientData.Age} onChange={handleChange} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="Years" />
            </div>
          </div>

          {/* Weight */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('Weight')}</label>
            <div className="relative">
              <Activity className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input type="number" step="any" name="Weight" value={patientData.Weight} onChange={handleChange} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="kg" />
            </div>
          </div>

          {/* Height */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('Height')}</label>
            <div className="relative">
              <Activity className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input type="number" step="any" name="Height" value={patientData.Height} onChange={handleChange} className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="cm" />
            </div>
          </div>

          {/* BMI */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('BMI (Auto-calculated)')}</label>
            <div className="relative">
              <Heart className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input type="number" step="any" name="BMI" value={patientData.BMI} readOnly className="w-full pl-9 pr-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm outline-none text-slate-500" placeholder="kg/m²" />
            </div>
          </div>

          <div className="md:col-span-2 lg:col-span-3 flex justify-end mt-2">
            <button 
              type="submit" 
              disabled={loading}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-70"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                   <span className="w-4 h-4 border-2 border-white rounded-full border-t-transparent animate-spin"></span>
                   {t('Analyzing ML Models...')}
                </span>
              ) : t('Generate Prediction')}
            </button>
          </div>
        </form>
      </div>

      {/* Results Section */}
      {result && (
        <div className="flex flex-col gap-6 print:m-0 print:p-0">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Main Verdict */}
            <div className="md:col-span-1 p-6 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">{t('Prediction')}</h3>
              <div className={`text-4xl font-extrabold mb-1 ${
                result.risk_level === 'Low' ? 'text-emerald-500' :
                result.risk_level === 'Moderate' ? 'text-yellow-500' :
                result.risk_level === 'High' ? 'text-orange-500' : 'text-red-600'
              }`}>
                {t(result.risk_level)} Risk
              </div>
              <p className="text-slate-600 text-sm mb-6">{t('Diabetes Assessment Stage')}</p>
              
              <div className="w-full p-4 bg-slate-50 rounded-xl relative overflow-hidden">
                <div className="text-xs text-slate-500 mb-1">{t('Model Confidence')}</div>
                <div className="text-2xl font-bold flex items-center justify-center gap-1">
                  {result.confidence_score.toFixed(1)}<span className="text-sm font-normal text-slate-400">%</span>
                </div>
                {/* Confidence Bar */}
                <div className="w-full bg-slate-200 h-1.5 mt-3 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-all duration-1000" style={{width: `${result.confidence_score}%`}}></div>
                </div>
              </div>
              
              <button onClick={handlePrint} className="w-full mt-6 py-2 border border-slate-200 rounded-lg flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors text-sm font-medium print:hidden">
                <FileDown size={16} /> {t('Download PDF Report')}
              </button>
            </div>

            {/* Biometric Field Analysis Chart */}
            <div className="md:col-span-2 p-6 bg-white rounded-2xl shadow-sm border border-slate-200">
               <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
                 <Info className="text-blue-500" size={20}/>
                 {t('Biometric Field Analysis')}
               </h3>
               <p className="text-xs text-slate-500 mb-6">{t('Normal vs Abnormal breakdown of your specific values.')}</p>

               <div className="h-56 w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.field_analysis} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="field" type="category" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} width={80} />
                      <Tooltip 
                        cursor={{fill: 'transparent'}}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-slate-800 text-white p-2 rounded text-xs shadow-lg">
                                <span className="font-semibold">{payload[0].payload.field}:</span> 
                                 {payload[0].value} ({payload[0].payload.status})
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                        {result.field_analysis.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.status === 'abnormal' ? '#ef4444' : '#22c55e'} />
                        ))}
                      </Bar>
                    </BarChart>
                 </ResponsiveContainer>
               </div>
               <div className="flex justify-between items-center text-xs text-slate-500 mt-2 px-6">
                 <div className="flex items-center gap-1"><div className="w-3 h-3 bg-emerald-500 rounded-sm"></div> {t('Normal')}</div>
                 <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-500 rounded-sm"></div> {t('Abnormal')}</div>
               </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Future Risk Simulation */}
            <div className="p-6 bg-white rounded-2xl shadow-sm border border-slate-200">
               <h3 className="text-lg font-bold mb-4">{t('Future Risk Projection')}</h3>
               <div className="space-y-4">
                 {[
                   { label: t("1 Year"), val: result.future_risk_simulation['1_year'] },
                   { label: t("3 Years"), val: result.future_risk_simulation['3_years'] },
                   { label: t("5 Years"), val: result.future_risk_simulation['5_years'] },
                 ].map((proj, idx) => (
                   <div key={idx}>
                     <div className="flex justify-between text-sm mb-1">
                       <span className="font-medium">{proj.label}</span>
                       <span className="text-slate-500">{proj.val.toFixed(1)}% Risk</span>
                     </div>
                     <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                       <div 
                         className={`h-full transition-all duration-1000 ${proj.val > 70 ? 'bg-red-500' : proj.val > 40 ? 'bg-orange-400' : proj.val > 20 ? 'bg-yellow-400' : 'bg-emerald-500'}`} 
                         style={{width: `${Math.min(100, Math.max(0, proj.val))}%`}}
                       ></div>
                     </div>
                   </div>
                 ))}
               </div>
               <p className="text-xs text-slate-400 mt-4 leading-relaxed">
                 * Projection is based on current lifestyle trends. To simulate lower risk, try adjusting BMI or Glucose in the form above and re-predicting.
               </p>
            </div>

            {/* Health Recommendations */}
            <div className="p-6 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100 shadow-sm">
               <h3 className="text-lg font-bold text-emerald-900 mb-4">{t('Personalized Recommendations')}</h3>
               
               <ul className="space-y-3">
                 {planData && planData.prevention_measures ? (
                   planData.prevention_measures.map((measure, idx) => (
                     <li key={idx} className="flex gap-2 text-sm text-slate-700">
                       <CheckCircle className="text-emerald-500 shrink-0" size={18}/>
                       {measure}
                     </li>
                   ))
                 ) : (
                   <>
                    {result.risk_level === 'Low' && (
                     <>
                       <li className="flex gap-2 text-sm text-slate-700"><CheckCircle className="text-emerald-500 shrink-0" size={18}/> {t('Great job maintaining healthy glucose levels!')}</li>
                       <li className="flex gap-2 text-sm text-slate-700"><CheckCircle className="text-emerald-500 shrink-0" size={18}/> {t('Continue regular physical activity (150 mins/week).')}</li>
                     </>
                    )}
                    {(result.risk_level === 'High' || result.risk_level === 'Critical') && (
                     <>
                       <li className="flex gap-2 text-sm text-slate-700"><AlertTriangle className="text-red-500 shrink-0" size={18}/> {t('Please consult a healthcare professional immediately.')}</li>
                       <li className="flex gap-2 text-sm text-slate-700"><AlertTriangle className="text-red-500 shrink-0" size={18}/> {t('Focus on a diet low in refined carbohydrates and sugars.')}</li>
                       <li className="flex gap-2 text-sm text-slate-700"><AlertTriangle className="text-red-500 shrink-0" size={18}/> {t('Monitor your blood glucose and blood pressure daily.')}</li>
                     </>
                    )}
                    {result.risk_level === 'Moderate' && (
                     <>
                       <li className="flex gap-2 text-sm text-slate-700"><AlertTriangle className="text-yellow-500 shrink-0" size={18}/> {t('Consider adopting a Mediterranean or low-GI diet.')}</li>
                       <li className="flex gap-2 text-sm text-slate-700"><AlertTriangle className="text-yellow-500 shrink-0" size={18}/> {t('Reduce excessive weight if BMI > 25.')}</li>
                     </>
                    )}
                   </>
                 )}
               </ul>
            </div>
          </div>
          
          {/* Weekly Plan Section */}
          <div className="mt-6 print:hidden">
            <h3 className="text-xl font-bold mb-4">{t('Your 7-Day Personalized Plan')}</h3>
            
            {planLoading && (
              <div className="p-8 bg-white rounded-2xl border border-slate-200 flex flex-col items-center justify-center gap-4 shadow-sm">
                <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-slate-500 font-medium">{t('Generating your personalized 7-day plan...')}</p>
              </div>
            )}
            
            {planError && (
              <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-200 flex items-center gap-2">
                <AlertTriangle size={20} />
                {t(planError)}
              </div>
            )}
            
            {planData && !planLoading && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="flex border-b border-slate-200">
                  <button 
                    onClick={() => setActivePlanTab('diet')}
                    className={`flex-1 py-4 font-semibold text-sm transition-colors ${activePlanTab === 'diet' ? 'text-emerald-600 border-b-2 border-emerald-600 bg-emerald-50/50' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    {t('Diet Plan')}
                  </button>
                  <button 
                    onClick={() => setActivePlanTab('exercise')}
                    className={`flex-1 py-4 font-semibold text-sm transition-colors ${activePlanTab === 'exercise' ? 'text-emerald-600 border-b-2 border-emerald-600 bg-emerald-50/50' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    {t('Exercise Chart')}
                  </button>
                </div>
                
                <div className="p-6">
                  {activePlanTab === 'diet' && planData.diet_plan && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(planData.diet_plan).map(([day, meals]) => (
                        <div key={day} className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:shadow-md transition-shadow">
                          <h4 className="font-bold text-slate-800 mb-3 pb-2 border-b border-slate-200">{t(day)}</h4>
                          <div className="space-y-3 text-sm">
                            <div>
                              <span className="font-semibold text-emerald-600 block text-xs uppercase tracking-wider mb-1">{t('Breakfast')}</span>
                              <span className="text-slate-600">{meals.breakfast}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-emerald-600 block text-xs uppercase tracking-wider mb-1">{t('Lunch')}</span>
                              <span className="text-slate-600">{meals.lunch}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-emerald-600 block text-xs uppercase tracking-wider mb-1">{t('Dinner')}</span>
                              <span className="text-slate-600">{meals.dinner}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {activePlanTab === 'exercise' && planData.exercise_plan && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(planData.exercise_plan).map(([day, details]) => (
                        <div key={day} className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:shadow-md transition-shadow flex flex-col h-full">
                          <h4 className="font-bold text-slate-800 mb-3 pb-2 border-b border-slate-200">{t(day)}</h4>
                          <div className="space-y-3 text-sm flex-1">
                            <div>
                              <span className="font-semibold text-blue-600 block text-xs uppercase tracking-wider mb-1">{t('Exercise')}</span>
                              <span className="text-slate-600 font-medium">{details.exercise}</span>
                            </div>
                            <div className="flex justify-between items-center bg-white p-2 rounded border border-slate-100 mt-auto">
                              <div className="flex flex-col">
                                <span className="text-[10px] text-slate-400 uppercase font-bold">{t('Duration')}</span>
                                <span className="text-slate-700">{details.duration}</span>
                              </div>
                              <div className="flex flex-col text-right">
                                <span className="text-[10px] text-slate-400 uppercase font-bold">{t('Sets/Reps')}</span>
                                <span className="text-slate-700">{details.sets}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
        </div>
      )}
      
      {/* Bottom padding */}
      <div className="h-10"></div>
    </div>
  )
}
