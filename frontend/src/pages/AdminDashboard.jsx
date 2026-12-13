
import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import TableQR from "../components/TableQR.jsx";
import "./AdminDashboard.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5001/api`;

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  `http://${window.location.hostname}:5001`;

const initialForm = {
  name: "",
  description: "",
  price: "",
  category: "Fast Food",
  imageUrl: "",
  isVeg: true,
  isAvailable: true,
};

const orderStatuses = [
  "placed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

const categories = [
  "Fast Food",
  "Starters",
  "Main Course",
  "Desserts",
  "Beverages",
];

const money = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
  });

const formatStatus = (status) =>
  status
    ? status.charAt(0).toUpperCase() + status.slice(1)
    : "Unknown";

function AdminDashboard() {
  const [activePage, setActivePage] = useState("dashboard");
  const [form, setForm] = useState({ ...initialForm });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [menu, setMenu] = useState([]);
  const [menuError, setMenuError] = useState("");
  const [menuLoading, setMenuLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [connected, setConnected] = useState(false);

  const token = localStorage.getItem("token");

  // Load customer orders
  const loadOrders = useCallback(async () => {
    if (!token) {
      setOrdersError("Please log in as admin.");
      setOrdersLoading(false);
      return;
    }

    try {
      setOrdersLoading(true);
      setOrdersError("");

      const response = await fetch(`${API_URL}/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load orders.");
      }

      setOrders(data.orders || []);
    } catch (error) {
      setOrdersError(error.message);
    } finally {
      setOrdersLoading(false);
    }
  }, [token]);

  // Load food menu
  const loadMenu = useCallback(async () => {
    try {
      setMenuLoading(true);
      setMenuError("");

      const response = await fetch(`${API_URL}/menu`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load menu.");
      }

      setMenu(data.menu || []);
    } catch (error) {
      setMenuError(error.message);
    } finally {
      setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    loadMenu();
  }, [loadOrders, loadMenu]);

  // Socket.IO live updates
  useEffect(() => {
    if (!token) return;

   const socket = io(SOCKET_URL, {
  auth: {
    token: token,
  },
});

    socket.on("connect", () => {
      setConnected(true);
      loadOrders();
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", () => {
      setConnected(false);
    });

    socket.on("newOrder", (newOrder) => {
      setOrders((previous) => {
        const exists = previous.some(
          (order) => order._id === newOrder._id
        );

        return exists ? previous : [newOrder, ...previous];
      });
    });

    socket.on("orderUpdated", (updatedOrder) => {
      setOrders((previous) =>
        previous.map((order) =>
          order._id === updatedOrder._id
            ? updatedOrder
            : order
        )
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [token, loadOrders]);

  // Dashboard statistics
  const completedOrders = orders.filter(
    (order) => order.status === "completed"
  );

  const activeOrders = orders.filter((order) =>
    ["placed", "preparing", "ready"].includes(order.status)
  );

  const totalRevenue = completedOrders.reduce(
    (total, order) => total + Number(order.totalAmount || 0),
    0
  );

  const filteredOrders = orders.filter((order) => {
    const query = search.toLowerCase().trim();

    const matchesSearch = [
      order.customerName,
      order.tableNumber,
      order._id,
    ].some((value) =>
      String(value || "").toLowerCase().includes(query)
    );

    const matchesStatus =
      statusFilter === "all" ||
      order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Handle food form
  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function resetForm() {
    setForm({ ...initialForm });
    setEditingId(null);
  }

  // Add or edit food item
  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!token) {
      setMessage("Please log in as admin.");
      return;
    }

    try {
      setLoading(true);

      const url = editingId
        ? `${API_URL}/menu/${editingId}`
        : `${API_URL}/menu`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save food.");
      }

      setMessage(
        editingId
          ? "Food item updated successfully!"
          : "Food item added successfully!"
      );

      resetForm();
      await loadMenu();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Edit food
  function editFood(item) {
    setEditingId(item._id);
    setMessage("");

    setForm({
      name: item.name || "",
      description: item.description || "",
      price: item.price ?? "",
      category: item.category || "Fast Food",
      imageUrl: item.imageUrl || "",
      isVeg: item.isVeg ?? true,
      isAvailable: item.isAvailable !== false,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Delete food
  async function deleteFood(id) {
    if (!window.confirm("Delete this food item?")) return;

    try {
      setDeletingId(id);
      setMessage("");

      const response = await fetch(`${API_URL}/menu/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Delete failed.");
      }

      if (editingId === id) resetForm();

      setMessage("Food item deleted successfully!");
      await loadMenu();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  // Update order status
  async function updateOrderStatus(orderId, status) {
    try {
      setUpdatingOrderId(orderId);
      setStatusMessage("");

      const response = await fetch(
        `${API_URL}/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Update failed.");
      }

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId ? data.order : order
        )
      );

      setStatusMessage(`Order status updated to ${status}.`);
    } catch (error) {
      setStatusMessage(error.message);
      await loadOrders();
    } finally {
      setUpdatingOrderId("");
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }

  const navigation = [
    { id: "dashboard", icon: "▦", label: "Dashboard" },
    { id: "orders", icon: "🛍", label: "Orders" },
    { id: "menu", icon: "🍴", label: "Food Menu" },
    { id: "qr", icon: "▣", label: "Table QR Codes" },
  ];

  return (
    <div className="smart-admin">

      {/* Sidebar */}
      <aside className="sa-sidebar">
        <div className="sa-brand">
          🍴 Smart<span>Bite.</span>
          <small>RESTAURANT ADMIN</small>
        </div>

        <p className="sa-nav-label">MANAGEMENT</p>

        <nav className="sa-navigation">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={
                activePage === item.id ? "sa-active" : ""
              }
              onClick={() => setActivePage(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sa-sidebar-bottom">
          <a href="/menu">↗ Customer Menu</a>
          <button onClick={logout}>↪ Logout</button>
        </div>
      </aside>

      <main className="sa-main">

        {/* Header */}
        <header className="sa-topbar">
          <div>
            <h2>
              {navigation.find(
                (item) => item.id === activePage
              )?.label}
            </h2>
            <p>Manage your restaurant effortlessly.</p>
          </div>

          <div className="sa-profile">
            <span
              className={
                connected
                  ? "sa-live online"
                  : "sa-live offline"
              }
            >
              ● {connected ? "Live" : "Disconnected"}
            </span>

            <div className="sa-avatar">A</div>

            <div className="sa-profile-name">
              <strong>Admin</strong>
              <small>Restaurant Manager</small>
            </div>
          </div>
        </header>

        <div className="sa-content">

          {/* Dashboard */}
          {activePage === "dashboard" && (
            <>
              <div className="sa-welcome">
                <div>
                  <p>SMART RESTAURANT MANAGEMENT</p>
                  <h1>Welcome back, Admin!</h1>
                  <span>
                    Here is your restaurant overview.
                  </span>
                </div>
                <div className="sa-welcome-icon">🍽️</div>
              </div>

              {ordersError && (
                <p className="sa-message" role="alert">
                  {ordersError}
                </p>
              )}

              <div className="sa-stats">
                {[
                  {
                    title: "Total Orders",
                    value: orders.length,
                    icon: "🛍",
                    color: "orange",
                  },
                  {
                    title: "Completed Order Value",
                    value: money(totalRevenue),
                    icon: "₹",
                    color: "green",
                  },
                  {
                    title: "Active Orders",
                    value: activeOrders.length,
                    icon: "◷",
                    color: "blue",
                  },
                  {
                    title: "Completed Orders",
                    value: completedOrders.length,
                    icon: "✓",
                    color: "purple",
                  },
                ].map((stat) => (
                  <article className="sa-stat" key={stat.title}>
                    <div
                      className={`sa-stat-icon ${stat.color}`}
                    >
                      {stat.icon}
                    </div>
                    <p>{stat.title}</p>
                    <h2>
                      {ordersLoading || ordersError
                        ? "—"
                        : stat.value}
                    </h2>
                  </article>
                ))}
              </div>

              <section className="sa-panel">
                <div className="sa-panel-heading">
                  <div>
                    <h2>Order Overview</h2>
                    <p>Current order status distribution</p>
                  </div>
                </div>

                <div className="sa-progress-list">
                  {orderStatuses.map((status) => {
                    const count = orders.filter(
                      (order) => order.status === status
                    ).length;

                    return (
                      <div key={status}>
                        <div className="sa-progress-label">
                          <span>{formatStatus(status)}</span>
                          <strong>{count}</strong>
                        </div>

                        <div className="sa-progress-track">
                          <div
                            className={`sa-progress-fill ${status}`}
                            style={{
                              width: `${
                                orders.length
                                  ? (count / orders.length) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="sa-panel">
                <div className="sa-panel-heading">
                  <div>
                    <h2>Recent Orders</h2>
                    <p>Latest customer orders</p>
                  </div>

                  <button
                    className="sa-primary"
                    onClick={() => setActivePage("orders")}
                  >
                    View All
                  </button>
                </div>

                <div className="sa-table-wrap">
                  <table className="sa-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Table</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...orders]
                        .sort(
                          (a, b) =>
                            new Date(b.createdAt) -
                            new Date(a.createdAt)
                        )
                        .slice(0, 5)
                        .map((order) => (
                          <tr key={order._id}>
                            <td>
                              #{order._id.slice(-6).toUpperCase()}
                            </td>
                            <td>{order.customerName}</td>
                            <td>{order.tableNumber}</td>
                            <td>{money(order.totalAmount)}</td>
                            <td>
                              <span
                                className={`sa-status ${order.status}`}
                              >
                                {formatStatus(order.status)}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>

                  {!ordersLoading && !orders.length && (
                    <p className="sa-empty">No orders yet.</p>
                  )}
                </div>
              </section>
            </>
          )}

          {/* Orders */}
          {activePage === "orders" && (
            <section className="sa-panel">
              <div className="sa-panel-heading">
                <div>
                  <h2>Customer Orders</h2>
                  <p>Manage all restaurant orders</p>
                </div>

                <button
                  className="sa-primary"
                  onClick={loadOrders}
                  disabled={ordersLoading}
                >
                  {ordersLoading ? "Loading..." : "↻ Refresh"}
                </button>
              </div>

              <div className="sa-filters">
                <input
                  type="search"
                  placeholder="Search customer, table or order..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value)
                  }
                >
                  <option value="all">All Statuses</option>

                  {orderStatuses.map((status) => (
                    <option key={status} value={status}>
                      {formatStatus(status)}
                    </option>
                  ))}
                </select>
              </div>

              {ordersError && (
                <p className="sa-message" role="alert">
                  {ordersError}
                </p>
              )}

              {statusMessage && (
                <p className="sa-message" role="status">
                  {statusMessage}
                </p>
              )}

              {ordersLoading && <p>Loading orders...</p>}

              {!ordersLoading && !filteredOrders.length && (
                <p className="sa-empty">No matching orders.</p>
              )}

              <div className="sa-order-grid">
                {filteredOrders.map((order) => (
                  <article
                    className="sa-order-card"
                    key={order._id}
                  >
                    <div className="sa-order-header">
                      <h3>
                        #{order._id.slice(-6).toUpperCase()}
                      </h3>

                      <span
                        className={`sa-status ${order.status}`}
                      >
                        {formatStatus(order.status)}
                      </span>
                    </div>

                    <p>👤 {order.customerName}</p>
                    <p>📍 Table {order.tableNumber}</p>

                    <small>
                      {order.createdAt
                        ? new Date(
                            order.createdAt
                          ).toLocaleString()
                        : "Date unavailable"}
                    </small>

                    <div className="sa-order-items">
                      {(order.items || []).map((item, i) => (
                        <div key={i}>
                          <span>
                            {item.name} × {item.quantity}
                          </span>
                          <strong>
                            {money(item.price * item.quantity)}
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div className="sa-order-total">
                      <strong>Total Amount</strong>
                      <strong>{money(order.totalAmount)}</strong>
                    </div>

                    <label>
                      Update Status
                      <select
                        value={order.status}
                        disabled={Boolean(updatingOrderId)}
                        onChange={(e) =>
                          updateOrderStatus(
                            order._id,
                            e.target.value
                          )
                        }
                      >
                        {orderStatuses.map((status) => (
                          <option key={status} value={status}>
                            {formatStatus(status)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Food Menu */}
          {activePage === "menu" && (
            <>
              <section className="sa-panel">
                <div className="sa-panel-heading">
                  <div>
                    <h2>
                      {editingId ? "Edit Food Item" : "Add Food Item"}
                    </h2>
                    <p>Manage your restaurant dishes</p>
                  </div>
                </div>

                {message && (
                  <p className="sa-message" role="status">
                    {message}
                  </p>
                )}

                <form
                  className="sa-food-form"
                  onSubmit={handleSubmit}
                >
                  <label>
                    Food Name
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="e.g. Veg Burger"
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>
                    Price (₹)
                    <input
                      name="price"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.price}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    Category
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                    >
                      {categories.map((category) => (
                        <option key={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Image URL
                    <input
                      name="imageUrl"
                      value={form.imageUrl}
                      onChange={handleChange}
                      placeholder="https://example.com/food.jpg"
                    />
                  </label>

                  <label className="sa-full">
                    Description
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Describe your dish..."
                      maxLength={500}
                      rows={4}
                    />
                  </label>

                  {form.imageUrl && (
                    <div className="sa-full">
                      <img
                        key={form.imageUrl}
                        className="sa-image-preview"
                        src={form.imageUrl}
                        alt="Food preview"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    </div>
                  )}

                  <label className="sa-checkbox">
                    <input
                      type="checkbox"
                      name="isVeg"
                      checked={form.isVeg}
                      onChange={handleChange}
                    />
                    Vegetarian
                  </label>

                  <label className="sa-checkbox">
                    <input
                      type="checkbox"
                      name="isAvailable"
                      checked={form.isAvailable}
                      onChange={handleChange}
                    />
                    Available
                  </label>

                  <div className="sa-form-actions sa-full">
                    <button
                      className="sa-primary"
                      type="submit"
                      disabled={loading}
                    >
                      {loading
                        ? "Saving..."
                        : editingId
                        ? "Save Changes"
                        : "+ Add Food Item"}
                    </button>

                    {editingId && (
                      <button
                        className="sa-secondary"
                        type="button"
                        onClick={resetForm}
                        disabled={loading}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="sa-panel">
                <div className="sa-panel-heading">
                  <div>
                    <h2>Food Menu</h2>
                    <p>{menu.length} food items returned</p>
                  </div>
                  <button
                    className="sa-secondary"
                    onClick={loadMenu}
                    disabled={menuLoading}
                  >
                    ↻ Refresh
                  </button>
                </div>

                {menuError && (
                  <p className="sa-message" role="alert">
                    {menuError}
                  </p>
                )}

                {menuLoading && <p>Loading menu...</p>}

                <div className="sa-food-grid">
                  {menu.map((item) => (
                    <article
                      className="sa-food-card"
                      key={item._id}
                    >
                      <div className="sa-food-image">
                        <span>🍽️</span>

                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.style.display =
                                "none";
                            }}
                          />
                        )}
                      </div>

                      <div className="sa-food-body">
                        <small>{item.category}</small>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                        <h3>{money(item.price)}</h3>

                        <p>
                          {item.isVeg ? "🟢 Veg" : "🔴 Non-Veg"}
                          {" · "}
                          {item.isAvailable === false
                            ? "Unavailable"
                            : "Available"}
                        </p>

                        <div className="sa-food-actions">
                          <button
                            className="sa-secondary"
                            onClick={() => editFood(item)}
                            disabled={loading}
                          >
                            Edit
                          </button>

                          <button
                            className="sa-danger"
                            onClick={() => deleteFood(item._id)}
                            disabled={Boolean(deletingId) || loading}
                          >
                            {deletingId === item._id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* QR Codes */}
          {activePage === "qr" && (
            <section className="sa-panel">
              <div className="sa-panel-heading">
                <div>
                  <h2>Restaurant Table QR Codes</h2>
                  <p>Scan to open the digital restaurant menu.</p>
                </div>

                <button
                  className="sa-primary"
                  onClick={() => window.print()}
                >
                  Print QR Codes
                </button>
              </div>

              <div className="sa-qr-grid">
                {[1, 2, 3, 4, 5, 6].map((tableNumber) => (
                  <div
                    className="sa-qr-card"
                    key={tableNumber}
                  >
                    <TableQR tableNumber={tableNumber} />
                  </div>
                ))}
              </div>
            </section>
          )}

          <footer className="sa-footer">
            © {new Date().getFullYear()} SmartBite Restaurant
            Management System
          </footer>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
