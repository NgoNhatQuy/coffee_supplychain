import { Container, Nav, Navbar, NavDropdown } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { logoutRequest } from '../services/authApi'
import { clearAuth, getAuth, getRefreshToken } from '../services/authStorage'
import { LuShoppingCart } from 'react-icons/lu'
import './Header.css'

function Header() {
  const navigate = useNavigate()
  const auth = getAuth()

  const roles = auth?.user?.roles || []

  const isAdmin = roles.includes('ROLE_ADMIN')

  const isBackOffice = roles.some((role) =>
      ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF'].includes(role)
  )

  const resolveAvatarUrl = (url) => {
    if (!url) return ''
    if (url.startsWith('http://') || url.startsWith('https://')) return url
    return url
  }

  const displayName = auth?.user?.fullName || auth?.user?.email || 'Tai khoan'
  const avatarInitial = displayName.trim().charAt(0).toUpperCase()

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

              {/* Shopping Cart Button */}
              {auth && (
                  <Nav.Link as={Link} to="/cart" className="cart-icon-link">
                    <LuShoppingCart size={20} />
                    <span className="cart-text">Giỏ hàng</span>
                  </Nav.Link>
              )}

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

              {auth ? (
                  <NavDropdown
                      title={(
                        <span className="user-dropdown-title">
                          <span className="user-name">{displayName}</span>
                          {auth.user?.avatarUrl ? (
                            <img
                              src={resolveAvatarUrl(auth.user.avatarUrl)}
                              alt="Avatar"
                              className="user-avatar"
                            />
                          ) : (
                            <span className="user-avatar user-avatar-fallback">{avatarInitial}</span>
                          )}
                        </span>
                      )}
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