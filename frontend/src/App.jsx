import Header from './components/Header'
import Footer from './components/Footer'
import AppRouter from './router/AppRouter'
import { useLocation } from 'react-router-dom'
import './App.css'

function App() {
  const location = useLocation()
  const isLoginPage = location.pathname === '/login'

  return (
    <div className="app-shell">
      {!isLoginPage && <Header />}
      <div className="main-content">
        <AppRouter />
      </div>
      {!isLoginPage && <Footer />}
    </div>
  )
}

export default App
