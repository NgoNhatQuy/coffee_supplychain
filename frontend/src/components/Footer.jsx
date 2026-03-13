import { useLocation } from 'react-router-dom'
import './Footer.css'

function Footer() {
  const { pathname } = useLocation()

  const themeClass = pathname === '/login' || pathname === '/'
    ? 'footer--login'
    : pathname.startsWith('/admin')
      ? 'footer--admin'
      : 'footer--default'

  return (
    <footer className={`footer text-center py-3 ${themeClass}`}>
      <p>&copy; {new Date().getFullYear()} Toan Coffee Shop. All rights reserved.</p>
    </footer>
  )
}

export default Footer