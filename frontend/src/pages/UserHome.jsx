import "./UserHome.css";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ProductShowcase from "../components/ProductShowcase";
import cartApi from "../services/cartApi";
import { getAuth } from "../services/authStorage";

function UserHome() {
  const navigate = useNavigate();
  const fullText =
    "  Rất hân hạnh khi được chào đón bạn đến với Web của bọn mình ☕";

  const [text, setText] = useState("");
  const [isHover, setIsHover] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);

  const handleAddToCart = async (product) => {
    const auth = getAuth();
    
    // Check if user is logged in
    if (!auth) {
      alert("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng");
      navigate("/login");
      return;
    }

    try {
      setAddingToCart(true);
      await cartApi.addToCart(product.id, 1);
      alert(`Đã thêm "${product.name}" vào giỏ hàng!`);
    } catch (error) {
      console.error('Error adding to cart:', error);
      const errorMsg = error.message || 'Lỗi khi thêm vào giỏ hàng';
      alert(errorMsg);
    } finally {
      setAddingToCart(false);
    }
  }

  useEffect(() => {
    if (!isHover) return;

    let i = 0;
    setText(""); 

    const interval = setInterval(() => {
      setText((prev) => prev + fullText.charAt(i));
      i++;

      if (i >= fullText.length) {
        clearInterval(interval);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [isHover]);

  return (
    <main className="user-home">
      <img src="/bean.png" className="bean bean1" alt="" />
      <img src="/bean.png" className="bean bean2" alt="" />
      <img src="/bean.png" className="bean bean3" alt="" />
      <img src="/bean.png" className="bean bean4" alt="" />
      <img src="/bean.png" className="bean bean5" alt="" />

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
            <div
              className="logo-box"
              onMouseEnter={() => setIsHover(true)}
              onMouseLeave={() => setIsHover(false)}
            >
              <img
                className="user-home__logo"
                src="/ToanCoffeeShop.png"
                alt="logo"
                draggable="false"
              />

              <div className="tooltip-text">
                <span>{text}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Products Section */}
      <div className="products-showcase-section">
        <ProductShowcase onAddToCart={handleAddToCart} />
      </div>
    </main>
  );
}

export default UserHome;