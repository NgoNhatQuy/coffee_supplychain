import Header from "./Header";
import Footer from "./Footer";
import { Outlet } from "react-router-dom";
import './UserLayout.css'

const UserLayout = () => {
  return (
    <div className="user-layout-shell">
      <Header />
      <div className="user-layout-content">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
};

export default UserLayout;