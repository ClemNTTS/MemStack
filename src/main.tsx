import React from 'react'
import ReactDOM from 'react-dom/client'
import LearningWorkspace from './components/LearningWorkspace'
import { LocalProgressProvider } from './progress/LocalProgressProvider'
import './index.css'
import './pwa/install'
import './pwa/offline'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocalProgressProvider><LearningWorkspace /></LocalProgressProvider>
  </React.StrictMode>,
)
