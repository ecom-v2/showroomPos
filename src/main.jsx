import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import { AuthContextProvider } from './Components/context/AuthProvider.jsx'
import { RouterProvider } from 'react-router-dom'
import { router } from './Routes/Routes.jsx'
import axios from 'axios'
import baseUrl from './Components/services/baseUrl'

// The API authenticates with an httpOnly login cookie: send it on every request to the API.
axios.defaults.withCredentials = true
const nativeFetch = window.fetch.bind(window)
window.fetch = (input, init = {}) => {
  const url = typeof input === 'string' ? input : input && input.url
  if (url && String(url).startsWith(baseUrl) && init.credentials === undefined) {
    return nativeFetch(input, { ...init, credentials: 'include' })
  }
  return nativeFetch(input, init)
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthContextProvider>
      <RouterProvider router={router}></RouterProvider>
    </AuthContextProvider>
  </React.StrictMode>,
)
