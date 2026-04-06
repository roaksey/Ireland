import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import HowItWorks from './pages/HowItWorks'
import Features from './pages/Features'
import Contact from './pages/Contact'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import RequireAuth from './components/RequireAuth'
// import DemoStream from './pages/DemoStream.tscx'
import ContractPage from './pages/ContractPage';
import LiveAnalyze from './pages/LiveAnalyze';
import Terms from './pages/Terms'
import Privacy from './pages/Privacy'
import Security from './pages/Security'

export function AppRoutes(){
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/features" element={<Features />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/login" element={<Login />} />
      <Route path="/live/:externalId" element={<LiveAnalyze />} />
      {/* <Route path="/demostream" element={<DemoStream />} /> */}
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      {/* <Route path="/contract/:id" element={<ContractPage />} /> */}
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/security" element={<Security />} />
      <Route path="/contract/:externalId" element={<ContractPage />} />
    </Routes>
  )
}
