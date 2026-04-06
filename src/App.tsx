import Nav from './components/Nav'
import Footer from './components/Footer'
import { AppRoutes } from './routes'
import PageBackground from './components/PageBackground'

export default function App() {
  return (
    <div className="app-shell">
      <PageBackground />
      <Nav />
      <div className="page-content">
        <AppRoutes />
      </div>
      <Footer />
    </div>
  )
}