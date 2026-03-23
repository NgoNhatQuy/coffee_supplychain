import { Container, Nav, Navbar, NavDropdown } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { logoutRequest } from '../services/authApi'
import { clearAuth, getAuth, getRefreshToken } from '../services/authStorage'
import './Header.css'

function Header() {
  const navigate = useNavigate()
  const auth = getAuth()

  const roles = auth?.user?.roles || []

  const isAdmin = roles.includes('ROLE_ADMIN')
  const isManager = roles.includes('ROLE_MANAGER')

  const isBackOffice = roles.some((role) =>
      ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF'].includes(role)
  )

  const handleLogout = async () => {
    const refreshToken = getRefreshToken()

    if (refreshToken) {
      await logoutRequest(refreshToken)
    }

    clearAuth()
    navigate('/login')
  }

  return (
      <Navbar bg="transparent" className="header" expand="lg">
        <Container>
          {/* Logo */}
          <Navbar.Brand as={Link} to="/">
            <img className="BrandLogo" src="/ToanCoffeeShop.png" alt="CoffeeFC" />
            <span>CoffeeFC</span>
          </Navbar.Brand>

          <Navbar.Toggle aria-controls="main-navbar" />

          <Navbar.Collapse id="main-navbar">
            {/* Left menu */}
            <Nav className="me-auto">
              {!isBackOffice && (
                  <Nav.Link as={Link} to="/">
                    Trang chủ
                  </Nav.Link>
              )}
            </Nav>

            {/* Right menu */}
            <Nav className="align-items-center">

              {/* Admin Button */}
              {isAdmin && (
                  <Nav.Link
                      as={Link}
                      to="/admin/home"
                      className="admin-btn"
                  >
                    Admin
                  </Nav.Link>
              )}

              {/* Manager Button */}
              {isManager && !isAdmin && (
                  <Nav.Link
                      as={Link}
                      to="/admin/home"
                      className="admin-btn"
                  >
                    Manager
                  </Nav.Link>
              )}

              {auth ? (
                  <NavDropdown
                      title={auth.user?.fullName || auth.user?.email || 'Tài khoản'}
                      align="end"
                  >
                    <NavDropdown.Item as={Link} to="/profile">
                      Cài đặt tài khoản
                    </NavDropdown.Item>

                    <NavDropdown.Divider />

                    <NavDropdown.Item onClick={handleLogout}>
                      Đăng xuất
                    </NavDropdown.Item>
                  </NavDropdown>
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