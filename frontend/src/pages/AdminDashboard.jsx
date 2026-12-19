import React, { useState, useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Users, LogOut, MessageSquare, ArrowLeft, Trash2 } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8000')

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [userChats, setUserChats] = useState([])
  const [loading, setLoading] = useState(true)

  const isAdmin = localStorage.getItem('isAdmin') === 'true'

  useEffect(() => {
    if (isAdmin) {
      loadUsers()
    }
  }, [isAdmin])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API_URL}/admin/users`)
      setUsers(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const loadUserChats = async (email) => {
    setSelectedUser(email)
    try {
      const res = await axios.get(`${API_URL}/chat-history/${email}`)
      setUserChats(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  const handleDeleteChat = async (id) => {
    try {
      await axios.delete(`${API_URL}/chat-history/${id}`)
      setUserChats(prev => prev.filter(c => c.id !== id))
    } catch (err) {
      console.error(err)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('isAdmin')
    navigate('/admin')
  }

  if (!isAdmin) {
    return <Navigate to="/admin" />
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white shadow-sm border-b border-slate-200 px-6 py-4 flex justify-between items-center z-10">
        <div className="flex items-center gap-2 text-blue-600 font-bold text-xl">
          <Users /> Admin Portal
        </div>
        <button onClick={handleLogout} className="flex items-center gap-2 text-slate-500 hover:text-red-500 transition-colors">
          Exit <LogOut size={18} />
        </button>
      </header>

      <main className="flex-1 overflow-hidden flex flex-col md:flex-row p-4 md:p-6 gap-6 relative">
        <div className={`w-full md:w-1/3 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden ${selectedUser ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-lg">Registered Users</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-slate-500">Loading users...</div>
            ) : users.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No users synchronized yet.</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {users.map(u => (
                  <li key={u.id}>
                    <button 
                      onClick={() => loadUserChats(u.email)}
                      className={`w-full text-left px-4 py-4 hover:bg-blue-50 transition-colors ${selectedUser === u.email ? 'bg-blue-50' : ''}`}
                    >
                      <div className="font-medium truncate">{u.email}</div>
                      <div className="text-xs text-slate-400 mt-1">Joined: {new Date(u.registered_at).toLocaleDateString()}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className={`w-full md:w-2/3 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden ${!selectedUser ? 'hidden md:flex' : 'flex'}`}>
          {!selectedUser ? (
             <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                <MessageSquare size={48} className="mb-4 opacity-20" />
                <p>Select a user to view their chat history.</p>
             </div>
          ) : (
             <>
               <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
                 <button onClick={() => setSelectedUser(null)} className="md:hidden p-1.5 bg-slate-200 text-slate-600 rounded-lg"><ArrowLeft size={18}/></button>
                 <div>
                   <h2 className="font-semibold text-lg truncate">History: {selectedUser}</h2>
                   <p className="text-xs text-slate-500">{userChats.length} records found</p>
                 </div>
               </div>
               <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {userChats.length === 0 ? (
                     <div className="p-8 text-center text-slate-500">No chat history for this user.</div>
                  ) : (
                     userChats.map(c => (
                        <div key={c.id} className="relative group bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <button 
                              onClick={() => handleDeleteChat(c.id)}
                              className="absolute top-2 right-2 p-1.5 bg-red-100 text-red-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                              title="Delete this chat"
                            >
                              <Trash2 size={16} />
                            </button>
                            <div className="text-xs text-slate-400 mb-2">{new Date(c.created_at).toLocaleString()}</div>
                            <div className="mb-2">
                              <span className="text-xs font-bold text-blue-600 uppercase">User:</span>
                              <p className="text-sm mt-1">{c.user_message}</p>
                            </div>
                            <div className="pt-2 border-t border-slate-200">
                              <span className="text-xs font-bold text-emerald-600 uppercase">AI:</span>
                              <p className="text-sm mt-1 whitespace-pre-wrap">{c.bot_response}</p>
                            </div>
                        </div>
                     ))
                  )}
               </div>
             </>
          )}
        </div>
      </main>
    </div>
  )
}
