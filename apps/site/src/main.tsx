import '@fontsource-variable/familjen-grotesk'
import '@fontsource-variable/figtree'
import { iniciar } from '@pf/core'
import { config } from '../cliente.config'
import { App } from './App'
import { semente } from './dados'
import './site.css'

void iniciar(config, semente, <App />)
