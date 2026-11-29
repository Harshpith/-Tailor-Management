import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../utils/api";
import {
  ShoppingBag,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  IndianRupee,
} from "lucide-react";
import "./Orders.css";

const API_URL = "http://localhost:5001/api";

const orderStatuses = ["Pending", "In Progress", "Ready", "Delivered"];

function getToday() {
  const today = new Date();
  const offset = today.getTimezoneOffset();
  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}



function getCustomerName(customer) {
  return customer.name || customer.customerName || customer.fullName || "Unnamed Customer";
}

function Orders({ autoOpenAddForm, onAddFormOpened, role }) {
  const [orders, setOrders] = useState([]);
const [customers, setCustomers] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = useMemo(() => ({
  customerId: "",
  customerName: "",
  garment: "Shirt",
  orderDate: new Date().toISOString().split("T")[0],
  deliveryDate: "",
  quantity: 1,
  price: "",
  status: "Pending",
  notes: "",
}), []);

  const [form, setForm] = useState(emptyForm);

  
useEffect(() => {
  const loadOrdersAndCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const [ordersResponse, customersResponse] = await Promise.all([
        apiFetch(`${API_URL}/orders`),
        apiFetch(`${API_URL}/customers`),
      ]);

      const [ordersResult, customersResult] = await Promise.all([
        ordersResponse.json(),
        customersResponse.json(),
      ]);

      if (!ordersResponse.ok || !ordersResult.success) {
        throw new Error("Could not load orders.");
      }

      if (!customersResponse.ok || !customersResult.success) {
        throw new Error("Could not load customers.");
      }

      const formattedOrders = (ordersResult.data || []).map((order) => ({
        id: order._id,
        orderId: order.orderNumber,
        customerId: order.customer?._id || "",
        customerName: order.customer?.name || "Unknown Customer",
        garment: order.garment,
        orderDate: String(order.orderDate).slice(0, 10),
        deliveryDate: String(order.deliveryDate).slice(0, 10),
        quantity: order.quantity,
        price: order.price,
        status: order.status,
        notes: order.notes || "",
      }));

      setOrders(formattedOrders);
      setCustomers(customersResult.data || []);
    } catch (err) {
      setError(err.message || "Failed to load data.");
    } finally {
      setLoading(false);
    }
  };

  loadOrdersAndCustomers();
}, []);


  const totalRevenue = orders.reduce(
    (sum, order) => sum + Number(order.price || 0) * Number(order.quantity || 1),
    0
  );

  const filteredOrders = useMemo(() => {
    return orders
      .filter((order) => {
        const searchText = search.toLowerCase();
        const matchesSearch =
          (order.customerName || "").toLowerCase().includes(searchText) ||
          (order.orderId || "").toLowerCase().includes(searchText) ||
          (order.garment || "").toLowerCase().includes(searchText);

        const matchesStatus =
          statusFilter === "All" || order.status === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort(
        (a, b) =>
          new Date(b.orderDate).getTime() -
          new Date(a.orderDate).getTime()
      );
  }, [orders, search, statusFilter]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const openAddForm = useCallback(() => {
  setEditingId(null);
  setForm({
    ...emptyForm,
    customerId: customers[0]?.id || customers[0]?._id || "",
    customerName: customers[0] ? getCustomerName(customers[0]) : "",
  });
  setShowForm(true);
}, [customers, emptyForm]);
 useEffect(() => {
  if (!autoOpenAddForm || loading) return;

  const timer = setTimeout(() => {
    openAddForm();
    onAddFormOpened?.();
  }, 0);

  return () => clearTimeout(timer);
}, [autoOpenAddForm, loading, onAddFormOpened, openAddForm]);
  const openEditForm = (order) => {
    setEditingId(order.id);
    setForm({
      customerId: order.customerId || "",
      customerName: order.customerName || "",
      garment: order.garment || "Shirt",
      orderDate: order.orderDate || getToday(),
      deliveryDate: order.deliveryDate || "",
      quantity: order.quantity || 1,
      price: order.price ?? "",
      status: order.status || "Pending",
      notes: order.notes || "",
    });
    setShowForm(true);
  };

  const handleCustomerChange = (event) => {
    const customerId = event.target.value;
    const selectedCustomer = customers.find(
      (customer) => String(customer.id || customer._id) === customerId
    );

    setForm((previous) => ({
      ...previous,
      customerId,
      customerName: selectedCustomer
        ? getCustomerName(selectedCustomer)
        : "",
    }));
  };

  
const handleSubmit = async (event) => {
  event.preventDefault();

  if (!form.customerId) {
    alert("Please select a customer.");
    return;
  }

  if (form.deliveryDate < form.orderDate) {
    alert("Delivery date cannot be earlier than the order date.");
    return;
  }

  try {
    setError("");

    const orderData = {
      customer: form.customerId,
      garment: form.garment,
      orderDate: form.orderDate,
      deliveryDate: form.deliveryDate,
      quantity: Number(form.quantity),
      price: Number(form.price),
      status: form.status,
      notes: form.notes,
    };

    const url = editingId
      ? `${API_URL}/orders/${editingId}`
      : `${API_URL}/orders`;

    const response = await apiFetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderData),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Could not save order.");
    }

    const savedOrder = result.data;

    const formattedOrder = {
      id: savedOrder._id,
      orderId: savedOrder.orderNumber,
      customerId: savedOrder.customer?._id || form.customerId,
      customerName: savedOrder.customer?.name || form.customerName,
      garment: savedOrder.garment,
      orderDate: String(savedOrder.orderDate).slice(0, 10),
      deliveryDate: String(savedOrder.deliveryDate).slice(0, 10),
      quantity: savedOrder.quantity,
      price: savedOrder.price,
      status: savedOrder.status,
      notes: savedOrder.notes || "",
    };

    if (editingId) {
      setOrders((previous) =>
        previous.map((order) =>
          order.id === editingId ? formattedOrder : order
        )
      );
    } else {
      setOrders((previous) => [formattedOrder, ...previous]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);

    alert(result.message || "Order saved successfully!");
  } catch (err) {
    setError(err.message || "Failed to save order.");
  }
};


  
const deleteOrder = async (id) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this order?"
  );

  if (!confirmed) return;

  try {
    setError("");

    const response = await apiFetch(`${API_URL}/orders/${id}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Could not delete order.");
    }

    setOrders((previous) =>
      previous.filter((order) => order.id !== id)
    );

    alert("Order deleted successfully!");
  } catch (err) {
    setError(err.message || "Failed to delete order.");
  }
};


  const formatDate = (date) => {
    if (!date) return "—";
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="orders-page">
      <div className="orders-heading">
        <div>
          <p className="orders-eyebrow">TAILORING WORKSPACE</p>
          <h2>Orders Management</h2>
          <p>Create, track, and manage customer clothing orders.</p>
        </div>

        <button className="orders-primary-button" onClick={openAddForm}>
          <Plus size={17} />
          New Order
        </button>
      </div>

    {loading && (
      <p role="status">Loading orders and customers...</p>
    )}

    {error && (
      <p role="alert" className="orders-error">
        {error}
      </p>
    )}


      <div className="orders-stats">
        <div className="orders-stat-card">
          <span className="orders-stat-icon"><ShoppingBag size={20} /></span>
          <div>
            <p>Total Orders</p>
            <h3>{orders.length}</h3>
          </div>
        </div>

        <div className="orders-stat-card">
          <span className="orders-stat-icon"><CalendarDays size={20} /></span>
          <div>
            <p>Active Orders</p>
            <h3>{orders.filter((order) => order.status !== "Delivered").length}</h3>
          </div>
        </div>

        <div className="orders-stat-card">
          <span className="orders-stat-icon"><IndianRupee size={20} /></span>
          <div>
            <p>Order Value</p>
            <h3>
              {totalRevenue.toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              })}
            </h3>
          </div>
        </div>
      </div>

      <section className="orders-list-card">
        <div className="orders-list-heading">
          <div>
            <h3>All Orders</h3>
            <p>{filteredOrders.length} order records found</p>
          </div>

          <div className="orders-filters">
            <div className="orders-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search customer or order ID..."
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="orders-status-filter"
            >
              <option value="All">All Statuses</option>
              {orderStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="orders-empty">
            <ShoppingBag size={38} />
            <h3>No orders yet</h3>
            <p>Create your first order to start tracking customer work.</p>
            <button className="orders-primary-button" onClick={openAddForm}>
              <Plus size={16} />
              Create First Order
            </button>
          </div>
        ) : (
          <div className="orders-table-wrap">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Garment</th>
                  <th>Order Date</th>
                  <th>Delivery Date</th>
                  <th>Quantity</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.orderId || order.id}</td>
                    <td>{order.customerName}</td>
                    <td>{order.garment}</td>
                    <td>{formatDate(order.orderDate)}</td>
                    <td>{formatDate(order.deliveryDate)}</td>
                    <td>{order.quantity}</td>
                    <td>
                      {(Number(order.price) * Number(order.quantity)).toLocaleString(
                        "en-IN",
                        { style: "currency", currency: "INR", maximumFractionDigits: 0 }
                      )}
                    </td>
                    <td>
                      <span className={`orders-status status-${order.status.toLowerCase().replaceAll(" ", "-")}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      <div className="orders-actions">
                        <button
                          aria-label="Edit order"
                          onClick={() => openEditForm(order)}
                        >
                          <Pencil size={15} />
                        </button>
                        {role === "admin" && (
  <button
    aria-label="Delete order"
    onClick={() => deleteOrder(order.id)}
  >
    <Trash2 size={15} />
  </button>
)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && (
        <div className="orders-modal-backdrop">
          <section className="orders-modal">
            <div className="orders-modal-heading">
              <div>
                <p className="orders-eyebrow">ORDER DETAILS</p>
                <h3>{editingId ? "Edit Order" : "Create New Order"}</h3>
              </div>
              <button
                className="orders-close-button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            {customers.length === 0 && !editingId ? (
              <div className="orders-no-customers">
                <p>You need to add a customer before creating an order.</p>
                <p>Open the Customers section and add a customer first.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="orders-form">
                <label>
                  Customer *
                  <select
                    value={form.customerId}
                    onChange={handleCustomerChange}
                    required={!editingId}
                    disabled={Boolean(editingId)}
                  >
                    <option value="">Select a customer</option>
                    {customers.map((customer) => {
                      const id = String(customer.id || customer._id);
                      return (
                        <option key={id} value={id}>
                          {getCustomerName(customer)}
                        </option>
                      );
                    })}
                    {editingId && form.customerName && (
                      <option value={form.customerId}>{form.customerName}</option>
                    )}
                  </select>
                </label>

                <label>
                  Garment Type *
                  <select name="garment" value={form.garment} onChange={updateField}>
                    <option>Shirt</option>
                    <option>Pant</option>
                    <option>Shirt & Pant</option>
                    <option>Other</option>
                  </select>
                </label>

                <div className="orders-form-grid">
                  <label>
                    Order Date *
                    <input
                      type="date"
                      name="orderDate"
                      value={form.orderDate}
                      onChange={updateField}
                      required
                    />
                  </label>

                  <label>
                    Delivery Date *
                    <input
                      type="date"
                      name="deliveryDate"
                      value={form.deliveryDate}
                      onChange={updateField}
                      min={form.orderDate}
                      required
                    />
                  </label>

                  <label>
                    Quantity *
                    <input
                      type="number"
                      name="quantity"
                      min="1"
                      value={form.quantity}
                      onChange={updateField}
                      required
                    />
                  </label>

                  <label>
                    Price per item (₹) *
                    <input
                      type="number"
                      name="price"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={updateField}
                      placeholder="e.g. 850"
                      required
                    />
                  </label>
                </div>

                <label>
                  Order Status
                  <select name="status" value={form.status} onChange={updateField}>
                    {orderStatuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Notes (optional)
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateField}
                    rows="3"
                    placeholder="Add fabric, design, or special instructions..."
                  />
                </label>

                <div className="orders-form-total">
                  Estimated Total:{" "}
                  <strong>
                    {(Number(form.price || 0) * Number(form.quantity || 0)).toLocaleString(
                      "en-IN",
                      { style: "currency", currency: "INR", maximumFractionDigits: 2 }
                    )}
                  </strong>
                </div>

                <div className="orders-form-actions">
                  <button
                    type="button"
                    className="orders-cancel-button"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="orders-primary-button">
                    {editingId ? "Save Changes" : "Create Order"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default Orders;
