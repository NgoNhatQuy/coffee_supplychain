import { Container, Nav, Navbar, NavDropdown } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { getAuth } from '../services/authStorage'

function Header() {
  const auth = getAuth()
  const roles = auth?.user?.roles || []
  const isAdmin = roles.includes('ROLE_ADMIN')

  return (
    <Navbar bg="dark" variant="dark" expand="lg">
      <Container>
        <Navbar.Brand as={Link} to="/">
          CoffeeFC
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="main-navbar" />
        <Navbar.Collapse id="main-navbar">
          <Nav className="me-auto">
            {auth && (
              <Nav.Link as={Link} to="/">Trang chủ</Nav.Link>
            )}
            {isAdmin && (
              <>
                <Nav.Link as={Link} to="/admin/users">Quản lý User</Nav.Link>
                <Nav.Link as={Link} to="/admin/roles">Vai trò & Phân quyền</Nav.Link>
              </>
            )}
          </Nav>
          <Nav>
            {auth ? (
              <NavDropdown title={auth.user?.fullName || auth.user?.email || 'Tài khoản'} align="end">
                <NavDropdown.Item as={Link} to="/profile">Cài đặt tài khoản</NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item as={Link} to="/">Trang chủ</NavDropdown.Item>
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