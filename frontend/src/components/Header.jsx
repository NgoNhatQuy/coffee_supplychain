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
  const isBackOffice = roles.some((role) => ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF'].includes(role))

  const handleLogout = async () => {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      await logoutRequest(refreshToken)
    }
    clearAuth()
    navigate('/login')
  }

  return (
    <Navbar bg="transparent header" expand="lg">
      <Container>
        <Navbar.Brand as={Link} to="/">
          <img className="BrandLogo" src="/ToanCoffeeShop.png" alt="CoffeeFC" />
          CoffeeFC
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="main-navbar" />
        <Navbar.Collapse id="main-navbar">
          <Nav className="me-auto">
            {!isBackOffice && (
              <Nav.Link as={Link} to="/">Trang chủ</Nav.Link>
            )}
            {isBackOffice && (
              <>
                <Nav.Link as={Link} to="/admin/customers">Customer Service</Nav.Link>
                <Nav.Link as={Link} to="/admin/customer-orders">Lịch sử đơn hàng</Nav.Link>
                {isAdmin && (
                  <>
                    <Nav.Link as={Link} to="/admin/users">Quản lý User</Nav.Link>
                    <Nav.Link as={Link} to="/admin/roles">Vai trò & Phân quyền</Nav.Link>
                  </>
                )}
              </>
            )}
          </Nav>
          <Nav>
            {auth ? (
              <NavDropdown title={auth.user?.fullName || auth.user?.email || 'Tài khoản'} align="end">
                <NavDropdown.Item as={Link} to="/profile">Cài đặt tài khoản</NavDropdown.Item>
                {isBackOffice && <NavDropdown.Item as={Link} to="/admin/customer-orders">Lịch sử đơn hàng khách hàng</NavDropdown.Item>}
                <NavDropdown.Divider />
                {!isBackOffice && (
                  <>
                    <NavDropdown.Item as={Link} to="/">Trang chủ</NavDropdown.Item>
                    <NavDropdown.Divider />
                  </>
                )}
                <NavDropdown.Item onClick={handleLogout}>Đăng xuất</NavDropdown.Item>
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