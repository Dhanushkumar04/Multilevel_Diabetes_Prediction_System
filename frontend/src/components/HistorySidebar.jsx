import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { X, Trash2, Clock } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8000')

export default function HistorySidebar({ session, isOpen, onClose }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && session?.user?.email) {
      loadHistory()
    }
  }, [isOpen, session])

  const loadHistory = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API_URL}/chat-history/${session.user.email}`)
      setHistory(res.data)
    } catch (err) {
      console.error('Failed to load history', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/chat-history/${id}`)
      setHistory(prev => prev.filter(h => h.id !== id))
    } catch (err) {
      console.error('Failed to delete history item', err)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-96 bg-white shadow-2xl z-50 flex flex-col border-l border-slate-200 transition-transform transform translate-x-0">
      <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <Clock className="text-emerald-500" /> Chat History
        </h2>
        <button onClick={onClose} className="p-2 text-slate-400 hover:text-red-500 rounded-full transition-colors">
          <X size={20} />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="text-center text-slate-500 flex justify-center py-10">
             <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : history.length === 0 ? (
          <div className="text-center text-slate-500 py-10">No chat history found.</div>
        ) : (
          history.map((item) => (
            <div key={item.id} className="bg-slate-50 p-4 rounded-xl relative group border border-slate-200">
              <button 
                onClick={() => handleDelete(item.id)}
                className="absolute top-2 right-2 p-1.5 bg-red-100 text-red-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                title="Delete this chat"
              >
                <Trash2 size={16} />
              </button>
              <div className="mb-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">You:</span>
                <p className="text-sm text-slate-800 mt-1">{item.user_message}</p>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-xs font-bold text-blue-600 uppercase">AI:</span>
                <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{item.bot_response}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
