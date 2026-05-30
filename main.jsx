import React from 'react'
import ReactDOM from 'react-dom/client'
import { AuthProvider } from './context/AuthContext.jsx'
import { LangProvider } from './context/LangContext.jsx'
import AdminDashboard from './components/AdminDashboard.jsx'
import App from './App.jsx'

const isAdmin = window.location.pathname.startsWith('/admin')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LangProvider>
      {isAdmin ? (
        <AdminDashboard />
      ) : (
        <AuthProvider>
          <App />
        </AuthProvider>
      )}
    </LangProvider>
  </React.StrictMode>,
)
