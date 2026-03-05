import { useState } from 'react';
import { Container, Navbar, Nav, NavDropdown } from 'react-bootstrap';
import '../Style/Header.css';

const Header = () => {
  const [showDrink, setShowDrink] = useState(false);

  return (
    <Navbar className="Navbar" expand="lg" collapseOnSelect>
      <Container>
        <Navbar.Brand href="#home" className="BrandWrap">
          <img
            src="/ToanCoffeeShop.png"
            className="d-inline-block align-top Logo"
            alt="Logo"
          />
          <span className="BrandText">Toan CoffeeShop</span>
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto NavMain">
            <Nav.Link href="#home" className="NavLinkItem">Home</Nav.Link>

            <NavDropdown
              title="Drink"
              id="basic-nav-dropdown"
              className="DrinkDropdown"
              show={showDrink}
              onMouseEnter={() => setShowDrink(true)}
              onMouseLeave={() => setShowDrink(false)}
              onToggle={(nextShow, meta) => {
                if (meta.source !== 'select') {
                  setShowDrink(nextShow);
                }
              }}
            >
              <NavDropdown.Item href="#coffee" className="DropdownItem">
                Coffee
              </NavDropdown.Item>

              <NavDropdown.Item href="#tea" className="DropdownItem">
                Tea
              </NavDropdown.Item>

              <NavDropdown.Item href="#juice" className="DropdownItem">
                Juice
              </NavDropdown.Item>
            </NavDropdown>
          </Nav>
        </Navbar.Collapse>
        <Navbar.Brand href="#auth">Login</Navbar.Brand>
      </Container>
    </Navbar>
  );
};

export default Header;