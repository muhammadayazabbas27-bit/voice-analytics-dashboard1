import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { RoleProvider } from './context/RoleContext.jsx'
import { ClientsProvider } from './context/ClientsContext.jsx'
import { CredentialsProvider } from './context/CredentialsContext.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <RoleProvider>
        <ClientsProvider>
          <CredentialsProvider>
            <App />
          </CredentialsProvider>
        </ClientsProvider>
      </RoleProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
