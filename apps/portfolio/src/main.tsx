import '@fontsource-variable/archivo'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { aplicarTema } from '@pf/core'
import { config } from '../cliente.config'
import { App } from './App'
import './portfolio.css'

aplicarTema(config)
createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
