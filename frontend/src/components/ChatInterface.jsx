import React, { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { Send, Mic, Paperclip, Loader2, Image as ImageIcon, FileText } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

// Backend URL based on env or default to localhost
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8000')

export default function ChatInterface({ session, onDataExtracted, onTriggerPrediction }) {
  const { language, t } = useLanguage()
  const [messages, setMessages] = useState([
    { role: 'assistant', text: t("Hello! I am your AI medical assistant. Ask me questions about diabetes, or click the mic to speak. You can also upload a medical report to auto-fill your predictive form!") }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  
  const messagesRef = useRef(messages)
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])
  
  const collectionFields = [
    { key: 'FBS', label: 'Fasting Blood Sugar (FBS)' },
    { key: 'PPBS', label: 'Postprandial Blood Sugar (PPBS)' },
    { key: 'HbA1c', label: 'HbA1c percentage' },
    { key: 'Gender', label: 'Gender (Male, Female, or Other)' },
    { key: 'Age', label: 'Age in years' },
    { key: 'Weight', label: 'Weight in kg' },
    { key: 'Height', label: 'Height in cm' }
  ];
  const [, setCollectionState] = useState({ isActive: false, step: 0 });
  const collectionStateRef = useRef({ isActive: false, step: 0 });

  const updateCollectionState = (newState) => {
    setCollectionState(newState);
    collectionStateRef.current = newState;
  };

  const endOfMessagesRef = useRef(null)
  const fileInputRef = useRef(null)
  const utteranceRef = useRef(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const addMessage = (role, text) => {
    setMessages(prev => [...prev, { role, text }])
  }

  const speakText = (text, onEndCallback = null) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utteranceRef.current = utterance // Prevent GC
      if (onEndCallback) {
        utterance.onend = () => {
          onEndCallback()
          utteranceRef.current = null
        }
      }
      window.speechSynthesis.speak(utterance)
    } else if (onEndCallback) {
      onEndCallback()
    }
  }

  const saveHistory = (userMsg, botRes) => {
    if (session?.user?.email) {
      axios.post(`${API_URL}/chat-history`, {
        user_email: session.user.email,
        user_message: userMsg,
        bot_response: botRes
      }).catch(e => console.error(e))
    }
  }

  const processMessage = async (userMessage, isVoice = false) => {
    if (!userMessage.trim() || loading) return

    addMessage('user', userMessage)

    const respond = (text, keepListening = false) => {
       addMessage('assistant', text)
       saveHistory(userMessage, text)
       if (isVoice) {
         speakText(text, () => {
           if (keepListening) {
             // Use setTimeout to ensure the previous recognition is fully released
             setTimeout(() => handleSpeechToText(), 300)
           }
         })
       }
    }

    const cleanMsg = userMessage.toLowerCase().replace(/[^\w\s]/gi, '').trim()
    const isStartCommand = cleanMsg === 'start' || cleanMsg.includes('start diabetes prediction') || cleanMsg === 'lets start'

    const getPromptForField = (fieldKey) => {
       switch(fieldKey) {
         case 'FBS': return "Fasting Blood Sugar (FBS) value";
         case 'PPBS': return "Postprandial Blood Sugar (PPBS) value";
         case 'HbA1c': return "HbA1c percentage";
         case 'Gender': return "Gender. Please select from Male, Female, or Other";
         case 'Age': return "Age in years";
         case 'Weight': return "Weight in kg";
         case 'Height': return "Height in cm";
         default: return fieldKey;
       }
    }

    if (isStartCommand && !collectionStateRef.current.isActive) {
      updateCollectionState({ isActive: true, step: 0 })
      respond(`Let's start your diabetes prediction. Please provide your ${getPromptForField(collectionFields[0].key)}.`, true)
      return
    }

    if (collectionStateRef.current.isActive) {
      const currentStep = collectionStateRef.current.step
      const field = collectionFields[currentStep]
      
      let value;
      if (field.key === 'Gender') {
        const lowerMsg = userMessage.toLowerCase();
        if (lowerMsg.includes('female')) value = 'Female';
        else if (lowerMsg.includes('male')) value = 'Male';
        else if (lowerMsg.includes('other')) value = 'Other';
        
        if (!value) {
          respond(`Please clearly state your gender (Male, Female, or Other).`, true)
          return
        }
      } else {
        let valueStr = userMessage.replace(/[^\d.]/g, '')
        value = parseFloat(valueStr)

        if (isNaN(value)) {
          respond(`That doesn't look like a valid number. Please provide a valid number for your ${field.label}.`, true)
          return
        }
      }

      onDataExtracted({ [field.key]: value })
      
      const nextStep = currentStep + 1
      if (nextStep < collectionFields.length) {
        updateCollectionState({ isActive: true, step: nextStep })
        respond(`Got it. Now, please provide your ${getPromptForField(collectionFields[nextStep].key)}.`, true)
      } else {
        updateCollectionState({ isActive: false, step: 0 })
        respond(`Thank you! All values have been automatically entered. Generating prediction now...`, false)
        setTimeout(() => {
            onTriggerPrediction()
        }, 1000)
      }
      return
    }

    setLoading(true)
    try {
      const historyStr = messagesRef.current.map(m => `${m.role === 'assistant' ? 'AI' : 'User'}: ${m.text}`).join('\n')

      const response = await axios.post(`${API_URL}/chat`, {
        message: userMessage,
        history: historyStr,
        language: language
      })

      respond(response.data.response, false)
    } catch (err) {
      console.error(err)
      respond(t('Sorry, I am having trouble connecting to the server. Please check if the backend is running.'), false)
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (e) => {
    e?.preventDefault()
    if (!input.trim() || loading) return

    const msg = input.trim()
    setInput('')
    await processMessage(msg, false)
  }

  const handleSpeechToText = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Your browser doesn't support speech recognition.")
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false

    recognition.onstart = () => setIsListening(true)
    recognition.onend = () => setIsListening(false)
    recognition.onerror = (e) => {
      console.error('Speech API Error:', e.error)
      setIsListening(false)
      if (e.error === 'no-speech' && collectionStateRef.current.isActive) {
          // Restart mic silently if we're actively expecting an answer but the user took too long
          setTimeout(() => handleSpeechToText(), 300)
      }
    }
    
    recognition.onresult = (event) => {
      const transcript = event.results[event.results.length - 1][0].transcript
      setInput(transcript)
      processMessage(transcript, true)
    }

    recognition.start()
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    addMessage('user', `Uploaded file: ${file.name}`)
    setLoading(true)

    const formData = new FormData()
    formData.append('file', file)

    try {
      addMessage('assistant', t("Processing image and extracting medical values (OCR)..."))
      
      const response = await axios.post(`${API_URL}/upload/image`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      const { extracted_values } = response.data
      
      if (Object.keys(extracted_values).length > 0) {
        onDataExtracted(extracted_values)
        addMessage('assistant', `Success! Extracted values: ${JSON.stringify(extracted_values)}. I have auto-filled the prediction form for you.`)
        setTimeout(() => {
            onTriggerPrediction()
        }, 1000)
      } else {
        addMessage('assistant', t("I couldn't find the necessary medical values (Glucose, BMI, Age, etc.) in this document. Please fill them manually."))
      }
    } catch (err) {
      console.error(err)
      addMessage('assistant', t("Failed to process the document."))
    } finally {
      setLoading(false)
      if(fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col h-full bg-white relative">
      <div className="p-4 border-b border-slate-200 bg-emerald-50">
        <h2 className="font-semibold text-lg flex items-center gap-2">
           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
           {t('AI Health Assistant')}
        </h2>
        <p className="text-xs text-slate-500">{t('Powered by Gemini AI & OCR')}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl p-3 ${
              msg.role === 'user' 
                ? 'bg-emerald-600 text-white rounded-tr-none' 
                : 'bg-slate-100 text-slate-800 rounded-tl-none'
            }`}>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-100 rounded-2xl rounded-tl-none p-3">
              <Loader2 className="animate-spin text-emerald-500" size={18} />
            </div>
          </div>
        )}
        <div ref={endOfMessagesRef} />
      </div>

      <div className="p-3 border-t border-slate-200 bg-white">
        <form onSubmit={handleSendMessage} className="flex gap-2 items-center relative">
          
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-slate-100 rounded-full transition-colors"
            title="Upload medical report"
          >
            <Paperclip size={20} />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            accept="image/*,application/pdf" 
            className="hidden" 
          />

          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("Ask a question or say 'Start Diabetes Prediction'...")}
            className="flex-1 bg-slate-100 border-none rounded-full py-2.5 px-4 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            disabled={loading}
          />
          
          <button 
            type="button" 
            onClick={handleSpeechToText}
            className={`p-2 rounded-full transition-colors ${
              isListening ? 'bg-red-100 text-red-500 animate-pulse' : 'text-slate-400 hover:text-emerald-500 hover:bg-slate-100'
            }`}
            title="Voice input"
          >
            <Mic size={20} />
          </button>

          <button 
            type="submit" 
            disabled={!input.trim() || loading}
            className="p-2 bg-emerald-500 text-white rounded-full hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={18} className="translate-x-px translate-y-px" />
          </button>
          
        </form>
      </div>
    </div>
  )
}
