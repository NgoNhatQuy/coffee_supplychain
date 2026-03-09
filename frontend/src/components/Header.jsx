import { useState } from 'react'
import { Container, Nav, Navbar } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'

const AUTH_STORAGE_KEY = 'coffeefc_auth'

function getAuth() {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    return parsed?.accessToken ? parsed : null
  } catch {
    return null
  }
}

function Header() {
  const navigate = useNavigate()
  const [authData] = useState(getAuth)

  const roles = authData?.user?.roles || []
  const isAdmin = Array.isArray(roles) && roles.includes('ROLE_ADMIN')

  const handleLogout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
    navigate('/login')
  }

  return (
    <Navbar bg="dark" variant="dark" expand="lg">
      <Container>
        <Navbar.Brand as={Link} to="/">
          CoffeeFC
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="main-navbar" />
        <Navbar.Collapse id="main-navbar">
          <Nav className="ms-auto">
            {isAdmin && (
              <>
                <Nav.Link as={Link} to="/admin/users">
                  Quản lý Users
                </Nav.Link>
                <Nav.Link as={Link} to="/admin/permissions">
                  Quản lý Permissions
                </Nav.Link>
              </>
            )}
            {authData ? (
              <Nav.Link as="button" className="btn btn-link nav-link" onClick={handleLogout}>
                Đăng xuất
              </Nav.Link>
            ) : (
              <Nav.Link as={Link} to="/login">
                Đăng nhập
              </Nav.Link>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  )
}

export default Header