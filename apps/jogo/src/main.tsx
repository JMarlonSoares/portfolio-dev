import '@fontsource-variable/bricolage-grotesque'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { aplicarTema } from '@pf/core'
import { config } from '../cliente.config'
import { App } from './App'
import './jogo.css'

aplicarTema(config)
createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
