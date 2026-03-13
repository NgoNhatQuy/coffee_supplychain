import "./UserHome.css";
    
function UserHome() {
  return (
    <main className="user-home">
      <img src="/bean.png" className="bean bean1" alt="" aria-hidden="true" />
      <img src="/bean.png" className="bean bean2" alt="" aria-hidden="true" />
      <img src="/bean.png" className="bean bean3" alt="" aria-hidden="true" />
      <img src="/bean.png" className="bean bean4" alt="" aria-hidden="true" />
      <img src="/bean.png" className="bean bean5" alt="" aria-hidden="true" />

      <div className="user-home__container">
        <div className="row align-items-center gy-4 banner">
          <div className="col-12 col-lg-7 BannerContent">
            <span className="user-home__eyebrow">Welcome</span>
            <h1 className="user-home__title">Toan Coffee Shop</h1>
            <h3 className="user-home__tagline">
              Hương vị của bạn là cảm hứng của chúng tôi.
            </h3>
          </div>
          <div className="col-12 col-lg-5 text-center BannerImage">
            <div className="logo-box">
              <img
                className="user-home__logo"
                src="/ToanCoffeeShop.png"
                alt="Toan Coffee Shop logo"
                draggable="false"
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default UserHome;
