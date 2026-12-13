
import { useEffect, useState } from "react";
import AdminDashboard from "./pages/AdminDashboard";
import Login from "./pages/Login";
import "./index.css";
import "./App.css";
const foodImages = {
  "veg burger":
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600",

  "pizza":
    "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600",

  "paneer":
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600",

  "french fries":
    "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",

  "chicken biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600",

  "default":
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600",
};

const API_HOST = window.location.hostname;

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${API_HOST}:5001/api`;

const money = (amount) =>
  Number(amount).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

function App() {
  const [page] = useState(window.location.pathname);
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);

  const [customerName, setCustomerName] = useState("");

  const [tableNumber, setTableNumber] = useState(
    new URLSearchParams(window.location.search).get("table") || ""
  );

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [menuError, setMenuError] = useState("");
  const [loading, setLoading] = useState(false);
  const [menuLoading, setMenuLoading] = useState(true);

  // Fetch menu
  useEffect(() => {
    if (page !== "/" && page !== "/menu") {
      setMenuLoading(false);
      return;
    }

    async function loadMenu() {
      try {
        setMenuLoading(true);
        setMenuError("");

        const response = await fetch(`${API_URL}/menu`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load menu");
        }

        setMenu(data.menu || []);
      } catch (err) {
        console.error(err);
        setMenuError("Unable to load menu. Please check your connection.");
      } finally {
        setMenuLoading(false);
      }
    }

    loadMenu();
  }, [page]);

  // Admin routing
  if (page === "/login") {
    return <Login />;
  }

  if (page === "/admin") {
    return localStorage.getItem("token") ? (
      <AdminDashboard />
    ) : (
      <Login />
    );
  }

  // Categories
  const categories = [
    "All",
    ...new Set(menu.map((item) => item.category).filter(Boolean)),
  ];

  // Search and filter
  const filteredMenu = menu.filter((item) => {
    const query = search.toLowerCase().trim();

    const matchesSearch = [
      item.name,
      item.description,
      item.category,
    ].some((value) =>
      String(value || "").toLowerCase().includes(query)
    );

    const matchesCategory =
      category === "All" || item.category === category;

    const matchesVeg = !vegOnly || item.isVeg;

    return matchesSearch && matchesCategory && matchesVeg;
  });

  // Add to cart
  function addToCart(food) {
    if (loading || food.isAvailable === false) return;

    setMessage("");
    setError("");

    setCart((previous) => {
      const existing = previous.find(
        (item) => item._id === food._id
      );

      if (existing) {
        if (existing.quantity >= 50) return previous;

        return previous.map((item) =>
          item._id === food._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { ...food, quantity: 1 }];
    });
  }

  // Change quantity
  function changeQuantity(id, amount) {
    if (loading) return;

    setCart((previous) =>
      previous
        .map((item) =>
          item._id === id
            ? {
                ...item,
                quantity: Math.max(
                  0,
                  Math.min(50, item.quantity + amount)
                ),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalAmount = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // Place order
  async function placeOrder(event) {
    event.preventDefault();

    if (loading) return;

    setMessage("");
    setError("");

    if (cart.length === 0) {
      setError("Please add at least one dish.");
      return;
    }

    if (!customerName.trim() || !tableNumber.trim()) {
      setError("Please enter your name and table number.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          tableNumber: tableNumber.trim(),
          items: cart.map((item) => ({
            menuItemId: item._id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Order failed");
      }

      setMessage(
        `Order placed successfully! Order ID: ${data.order?._id || ""}`
      );

      setCart([]);
      setCustomerName("");
    } catch (err) {
      setError(err.message || "Unable to place order.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="restaurant-container">

      {/* Navbar */}
      <nav className="restaurant-navbar">
        <a href="/" className="restaurant-brand">
          <span className="brand-icon">🍴</span>
          <span>Smart<span>Bite.</span></span>
        </a>

        <div className="restaurant-nav-actions">
          <a href="#menu" className="nav-menu-link">
            Menu
          </a>

          <a href="#cart" className="nav-cart">
            🛒 Cart ({cartCount})
          </a>

          <a href="/login" className="admin-login-btn">
            Admin
          </a>
        </div>
      </nav>

      {/* Hero */}
      <header className="restaurant-hero">
        <div className="hero-content">
          <span className="hero-tag">
            FRESH • TASTY • QUICK
          </span>

          <h1>
            Good food.
            <br />
            <span>Great mood.</span>
          </h1>

          <p>
            Delicious meals, effortless ordering.
            Choose your favourite dishes and enjoy
            fresh food delivered to your table.
          </p>

          <a href="#menu" className="explore-btn">
            Explore Menu →
          </a>

          <div className="hero-features">
            <span>✓ Fresh Food</span>
            <span>✓ Quick Service</span>
            <span>✓ Easy Ordering</span>
          </div>
        </div>

        <div className="hero-visual">
          <span>🍔</span>
          <span className="hero-small-icon">🍟</span>
          <span className="hero-small-icon">🍕</span>
        </div>
      </header>

      {/* Table information */}
      {tableNumber && (
        <div className="table-info">
          📍 You are ordering for Table {tableNumber}
        </div>
      )}

      <div className="restaurant-layout">

        {/* Menu */}
        <section className="menu-section" id="menu">
          <div className="section-heading">
            <div>
              <span className="section-label">
                DISCOVER OUR FOOD
              </span>
              <h2>Explore Our Menu</h2>
              <p>Find something delicious today.</p>
            </div>

            <span className="dish-count">
              {filteredMenu.length} Dishes
            </span>
          </div>

          {/* Search */}
          <div className="menu-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search your favourite food..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          {/* Category filters */}
          <div className="category-filters">
            {categories.map((name) => (
              <button
                key={name}
                type="button"
                className={
                  category === name
                    ? "category-btn active"
                    : "category-btn"
                }
                onClick={() => setCategory(name)}
              >
                {name}
              </button>
            ))}
          </div>

          <label className="veg-filter">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(event) =>
                setVegOnly(event.target.checked)
              }
            />
            Vegetarian Only
          </label>

          {menuLoading && (
            <div className="restaurant-empty">
              Loading delicious food...
            </div>
          )}

          {menuError && (
            <p className="order-error" role="alert">
              {menuError}
            </p>
          )}

          {!menuLoading &&
            !menuError &&
            filteredMenu.length === 0 && (
              <div className="restaurant-empty">
                <span>🍽️</span>
                <h3>No dishes found</h3>
                <p>Try another search or category.</p>
              </div>
            )}

          <div className="menu-grid">
            {filteredMenu.map((item) => {
              const quantity =
                cart.find((food) => food._id === item._id)
                  ?.quantity || 0;

              return (
                <article className="food-card" key={item._id}>
                  <div className="food-image">

                    <div className="food-placeholder">
                      🍽️
                    </div>

                    <img
  src={
    item.imageUrl ||
    foodImages[item.name.toLowerCase().trim()] ||
    foodImages.default
  }
  alt={item.name}
  loading="lazy"
  onError={(event) => {
    event.currentTarget.style.display = "none";
  }}
/>

                    <span
                      className={
                        item.isVeg
                          ? "food-badge veg"
                          : "food-badge nonveg"
                      }
                    >
                      {item.isVeg ? "● VEG" : "● NON-VEG"}
                    </span>
                  </div>

                  <div className="food-content">
                    <span className="food-category">
                      {item.category}
                    </span>

                    <h3>{item.name}</h3>
                    <p>{item.description}</p>

                    <div className="food-bottom">
                      <strong className="food-price">
                        {money(item.price)}
                      </strong>

                      {quantity > 0 ? (
                        <div className="quantity-controls">
                          <button
                            type="button"
                            aria-label={`Remove one ${item.name}`}
                            disabled={loading}
                            onClick={() =>
                              changeQuantity(item._id, -1)
                            }
                          >
                            −
                          </button>

                          <span>{quantity}</span>

                          <button
                            type="button"
                            aria-label={`Add one ${item.name}`}
                            disabled={
                              loading ||
                              quantity >= 50 ||
                              item.isAvailable === false
                            }
                            onClick={() =>
                              changeQuantity(item._id, 1)
                            }
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          className="add-cart-btn"
                          type="button"
                          disabled={
                            loading || item.isAvailable === false
                          }
                          onClick={() => addToCart(item)}
                        >
                          {item.isAvailable === false
                            ? "Unavailable"
                            : "+ Add"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Cart */}
        <aside className="cart-section" id="cart">
          <div className="cart-heading">
            <h2>🛒 Your Cart</h2>
            <span>{cartCount} items</span>
          </div>

          {cart.length === 0 ? (
            <div className="restaurant-empty">
              <span>🛍️</span>
              <h3>Your cart is empty</h3>
              <p>Add something delicious!</p>
            </div>
          ) : (
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item._id}>
                  <div className="cart-item-info">
                    <strong>{item.name}</strong>
                    <p>{money(item.price)} each</p>

                    <div className="quantity-controls">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        disabled={loading}
                        onClick={() =>
                          changeQuantity(item._id, -1)
                        }
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        aria-label={`Add one ${item.name}`}
                        disabled={loading || item.quantity >= 50}
                        onClick={() =>
                          changeQuantity(item._id, 1)
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <strong>
                    {money(item.price * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>
          )}

          <div className="bill-summary">
            <h3>Bill Summary</h3>

            <div>
              <span>Subtotal</span>
              <span>{money(totalAmount)}</span>
            </div>

            <div className="bill-total">
              <strong>Total Amount</strong>
              <strong>{money(totalAmount)}</strong>
            </div>
          </div>

          <form
            className="checkout-form"
            onSubmit={placeOrder}
          >
            <h3>Order Details</h3>

            <label>
              Customer Name
              <input
                type="text"
                value={customerName}
                onChange={(event) =>
                  setCustomerName(event.target.value)
                }
                placeholder="Enter your name"
                maxLength={80}
                disabled={loading}
                required
              />
            </label>

            <label>
              Table Number
              <input
                type="text"
                value={tableNumber}
                onChange={(event) =>
                  setTableNumber(event.target.value)
                }
                placeholder="e.g. 1"
                maxLength={20}
                disabled={loading}
                required
              />
            </label>

            <button
              className="place-order-btn"
              type="submit"
              disabled={loading || cart.length === 0}
            >
              {loading
                ? "Placing Order..."
                : `Place Order • ${money(totalAmount)}`}
            </button>
          </form>

          {message && (
            <p className="order-success" role="status">
              ✓ {message}
            </p>
          )}

          {error && (
            <p className="order-error" role="alert">
              {error}
            </p>
          )}

          <p className="secure-order">
            🔒 Safe and easy ordering
          </p>
        </aside>
      </div>

      {/* Footer */}
      <footer className="restaurant-footer">
        <h3>🍴 SmartBite.</h3>
        <p>Good food. Great experience.</p>
        <p>
          © {new Date().getFullYear()} Smart Restaurant.
          All rights reserved.
        </p>
      </footer>

      {/* Mobile Cart Button */}
      {cartCount > 0 && (
        <a href="#cart" className="mobile-cart-btn">
          <span>🛒 {cartCount} items</span>
          <span>View Cart • {money(totalAmount)} →</span>
        </a>
      )}
    </div>
  );
}

export default App;
