import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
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
  PackageCheck,
  Eye,
  CheckCircle2,
  Clock3,
  Scissors,
  Truck,
  FileText,
} from "lucide-react";
import AtelierJourney from "./AtelierJourney";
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
  const shouldReduceMotion = useReducedMotion();
  const [orders, setOrders] = useState([]);
const [customers, setCustomers] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [garmentTemplates, setGarmentTemplates] = useState([]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timeoutId = window.setTimeout(() => setFeedback(null), 3600);
    return () => window.clearTimeout(timeoutId);
  }, [feedback]);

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
    let isActive = true;

    const loadGarmentTemplates = async () => {
      try {
        const response = await apiFetch(`${API_URL}/garment-templates`);
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load garment templates.");
        }

        if (isActive) {
          setGarmentTemplates(
            (result.data || []).filter((template) => template.isActive !== false)
          );
        }
      } catch (err) {
        // Keep legacy garment choices available if the template service is unavailable.
        console.error("Unable to load garment templates for Orders:", err);
      }
    };

    loadGarmentTemplates();
    return () => {
      isActive = false;
    };
  }, []);

  const garmentOptions = useMemo(() => {
    const names = garmentTemplates
      .map((template) => template.garmentName?.trim())
      .filter(Boolean);
    return [...new Set([...names, "Shirt", "Pant", "Shirt & Pant", "Other"])];
  }, [garmentTemplates]);

  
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

  const openOrderDetails = (order) => {
    setSelectedOrder(order);
  };

  const closeOrderDetails = () => {
    setSelectedOrder(null);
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
    setError("Please select a customer.");
    return;
  }

  if (form.deliveryDate < form.orderDate) {
    setError("Delivery date cannot be earlier than the order date.");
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

    setFeedback({
      title: editingId ? "Order updated" : "Order created",
      message: result.message || "Your order has been saved successfully.",
    });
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

    setFeedback({
      title: "Order deleted",
      message: "The order has been removed successfully.",
    });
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

  const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });

  const statusCounts = orderStatuses.reduce((counts, status) => {
    counts[status] = orders.filter((order) => order.status === status).length;
    return counts;
  }, {});

  const pendingDeliveryCount = orders.filter((order) => {
    if (order.status === "Delivered" || !order.deliveryDate) return false;
    return new Date(`${order.deliveryDate}T23:59:59`) < new Date();
  }).length;

  return (
    <motion.div className="orders-page" initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}>
      {feedback && (
        <motion.div
          className="tn-feedback-toast"
          role="status"
          aria-live="polite"
          initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
        >
          <span className="tn-feedback-toast-icon"><CheckCircle2 size={18} /></span>
          <span className="tn-feedback-toast-copy">
            <strong>{feedback.title}</strong>
            <small>{feedback.message}</small>
          </span>
          <button type="button" aria-label="Dismiss confirmation" onClick={() => setFeedback(null)}>
            <X size={15} />
          </button>
        </motion.div>
      )}
      <header className="orders-hero">
        <div className="orders-hero-copy">
          <p className="orders-eyebrow">THREAD & NEEDLE / PRODUCTION</p>
          <h2>Orders, thoughtfully managed.</h2>
          <p>Keep every garment, fitting and delivery moving with clarity.</p>
        </div>
        <button className="orders-primary-button" onClick={openAddForm}>
          <Plus size={17} strokeWidth={2.1} />
          Create new order
        </button>
      </header>

      {loading && (
        <div className="orders-inline-state" role="status">
          <span className="orders-loading-dot" />
          Loading orders and customers…
        </div>
      )}

      {error && (
        <p role="alert" className="orders-error">
          <X size={15} /> {error}
        </p>
      )}

      <section className="orders-overview" aria-label="Order overview">
        <article className="orders-stat-card orders-stat-card-primary">
          <div className="orders-stat-topline">
            <span className="orders-stat-icon"><ShoppingBag size={18} /></span>
            <span className="orders-stat-index">01 / OVERVIEW</span>
          </div>
          <p className="orders-stat-label">Total orders</p>
          <div className="orders-stat-value-row">
            <h3>{orders.length}</h3>
            <span className="orders-stat-caption">All-time records</span>
          </div>
        </article>

        <article className="orders-stat-card">
          <div className="orders-stat-topline">
            <span className="orders-stat-icon orders-stat-icon-blue"><CalendarDays size={18} /></span>
            <span className="orders-stat-index">02 / WORKFLOW</span>
          </div>
          <p className="orders-stat-label">In production</p>
          <div className="orders-stat-value-row">
            <h3>{orders.filter((order) => order.status === "In Progress").length + statusCounts.Pending}</h3>
            <span className="orders-stat-caption">Pending + in progress</span>
          </div>
        </article>

        <article className="orders-stat-card">
          <div className="orders-stat-topline">
            <span className="orders-stat-icon orders-stat-icon-green"><PackageCheck size={18} /></span>
            <span className="orders-stat-index">03 / COMPLETION</span>
          </div>
          <p className="orders-stat-label">Ready for collection</p>
          <div className="orders-stat-value-row">
            <h3>{statusCounts.Ready}</h3>
            <span className="orders-stat-caption">Awaiting delivery</span>
          </div>
        </article>

        <article className="orders-stat-card">
          <div className="orders-stat-topline">
            <span className="orders-stat-icon orders-stat-icon-gold"><IndianRupee size={18} /></span>
            <span className="orders-stat-index">04 / VALUE</span>
          </div>
          <p className="orders-stat-label">Total order value</p>
          <div className="orders-stat-value-row">
            <h3 className="orders-stat-currency">{formatCurrency(totalRevenue)}</h3>
            <span className="orders-stat-caption">Based on recorded orders</span>
          </div>
        </article>
      </section>

      {pendingDeliveryCount > 0 && (
        <div className="orders-delivery-note">
          <span className="orders-delivery-note-icon"><CalendarDays size={16} /></span>
          <span><strong>{pendingDeliveryCount} overdue {pendingDeliveryCount === 1 ? "delivery" : "deliveries"}</strong> need attention. Review their delivery dates below.</span>
        </div>
      )}

      <section className="orders-list-card">
        <div className="orders-list-heading">
          <div>
            <p className="orders-eyebrow">THE WORKROOM</p>
            <h3>Order register</h3>
            <p>A complete view of customer work, from booking to collection.</p>
          </div>
          <div className="orders-list-meta">
            <span className="orders-register-count">{filteredOrders.length.toString().padStart(2, "0")}</span>
            <span>records shown</span>
          </div>
        </div>

        <div className="orders-toolbar">
          <div className="orders-status-tabs" role="group" aria-label="Filter orders by status">
            <button
              className={statusFilter === "All" ? "is-active" : ""}
              onClick={() => setStatusFilter("All")}
              type="button"
            >
              All <span>{orders.length}</span>
            </button>
            {orderStatuses.map((status) => (
              <button
                key={status}
                className={statusFilter === status ? "is-active" : ""}
                onClick={() => setStatusFilter(status)}
                type="button"
              >
                {status} <span>{statusCounts[status]}</span>
              </button>
            ))}
          </div>
          <div className="orders-toolbar-controls">
            <label className="orders-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search orders, customers or garments"
                aria-label="Search orders, customers or garments"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={14} />
                </button>
              )}
            </label>
          </div>
        </div>

        <div className="orders-results-line">
          <span>Showing <strong>{filteredOrders.length}</strong> of {orders.length} orders</span>
          <span>Sorted by newest order date</span>
        </div>

        {loading ? null : filteredOrders.length === 0 ? (
          <div className="orders-empty">
            <span className="orders-empty-icon"><ShoppingBag size={25} /></span>
            <h3>{orders.length === 0 ? "Your workroom starts here" : "No matching orders"}</h3>
            <p>{orders.length === 0 ? "Create the first order and keep every customer request in one place." : "Try another search term or choose a different status filter."}</p>
            {orders.length === 0 ? (
              <button className="orders-primary-button" onClick={openAddForm}>
                <Plus size={16} /> Create first order
              </button>
            ) : (
              <button className="orders-text-button" onClick={() => { setSearch(""); setStatusFilter("All"); }}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="orders-table-wrap">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>ORDER</th>
                  <th>CUSTOMER / GARMENT</th>
                  <th>ORDERED</th>
                  <th>DELIVERY</th>
                  <th>QTY</th>
                  <th>ORDER VALUE</th>
                  <th>STATUS</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const isOverdue = order.status !== "Delivered" && order.deliveryDate &&
                    new Date(`${order.deliveryDate}T23:59:59`) < new Date();
                  return (
                    <tr key={order.id}>
                      <td>
                        <span className="orders-id">{order.orderId || order.id}</span>
                      </td>
                      <td>
                        <div className="orders-customer-cell">
                          <span className="orders-customer-avatar">{(order.customerName || "C").charAt(0).toUpperCase()}</span>
                          <span>
                            <strong>{order.customerName}</strong>
                            <small>{order.garment}</small>
                          </span>
                        </div>
                      </td>
                      <td><span className="orders-date">{formatDate(order.orderDate)}</span></td>
                      <td>
                        <span className={`orders-date ${isOverdue ? "is-overdue" : ""}`}>
                          {formatDate(order.deliveryDate)}
                          {isOverdue && <small>Overdue</small>}
                        </span>
                      </td>
                      <td><span className="orders-quantity">{String(order.quantity).padStart(2, "0")}</span></td>
                      <td><strong className="orders-total">{formatCurrency(Number(order.price) * Number(order.quantity))}</strong></td>
                      <td>
                        <span className={`orders-status status-${order.status.toLowerCase().replaceAll(" ", "-")}`}>
                          <span /> {order.status}
                        </span>
                      </td>
                      <td>
                        <div className="orders-actions">
                          <button
                            type="button"
                            aria-label={`View order ${order.orderId || ""}`}
                            title="View order details"
                            onClick={() => openOrderDetails(order)}
                          >
                            <Eye size={15} />
                          </button>
                          <button aria-label={`Edit order ${order.orderId || ""}`} onClick={() => openEditForm(order)}>
                            <Pencil size={15} />
                          </button>
                          {role === "admin" && (
                            <button aria-label={`Delete order ${order.orderId || ""}`} onClick={() => deleteOrder(order.id)}>
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && (
        <div className="orders-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowForm(false);
        }}>
          <section className="orders-modal" role="dialog" aria-modal="true" aria-labelledby="orders-modal-title">
            <div className="orders-modal-heading">
              <div>
                <p className="orders-eyebrow">WORKROOM / ORDER ENTRY</p>
                <h3 id="orders-modal-title">{editingId ? "Refine order details" : "Create a new order"}</h3>
                <p>Record the garment, schedule and agreed pricing.</p>
              </div>
              <button className="orders-close-button" onClick={() => setShowForm(false)} aria-label="Close form">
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
                <div className="orders-form-section-label">01 / CUSTOMER & GARMENT</div>
                <label>
                  Customer *
                  <select value={form.customerId} onChange={handleCustomerChange} required={!editingId} disabled={Boolean(editingId)}>
                    <option value="">Select a customer</option>
                    {customers.map((customer) => {
                      const id = String(customer.id || customer._id);
                      return <option key={id} value={id}>{getCustomerName(customer)}</option>;
                    })}
                    {editingId && form.customerName && <option value={form.customerId}>{form.customerName}</option>}
                  </select>
                </label>
                <label>
                  Garment type *
                  <select name="garment" value={form.garment} onChange={updateField} required>
                    {!garmentOptions.includes(form.garment) && form.garment && (
                      <option value={form.garment}>{form.garment}</option>
                    )}
                    {garmentOptions.map((garmentName) => (
                      <option key={garmentName} value={garmentName}>
                        {garmentName}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="orders-form-section-label">02 / SCHEDULE & QUANTITY</div>
                <div className="orders-form-grid">
                  <label>
                    Order date *
                    <input type="date" name="orderDate" value={form.orderDate} onChange={updateField} required />
                  </label>
                  <label>
                    Delivery date *
                    <input type="date" name="deliveryDate" value={form.deliveryDate} onChange={updateField} min={form.orderDate} required />
                  </label>
                  <label>
                    Quantity *
                    <input type="number" name="quantity" min="1" value={form.quantity} onChange={updateField} required />
                  </label>
                  <label>
                    Price per item (₹) *
                    <input type="number" name="price" min="0" step="0.01" value={form.price} onChange={updateField} placeholder="e.g. 850" required />
                  </label>
                </div>

                <div className="orders-form-section-label">03 / PRODUCTION NOTES</div>
                <label>
                  Order status
                  <select name="status" value={form.status} onChange={updateField}>
                    {orderStatuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>
                <label>
                  Notes (optional)
                  <textarea name="notes" value={form.notes} onChange={updateField} rows="3" placeholder="Fabric, design, fitting or special instructions…" />
                </label>

                <div className="orders-form-total">
                  <span><small>ESTIMATED ORDER VALUE</small><strong>{formatCurrency(Number(form.price || 0) * Number(form.quantity || 0))}</strong></span>
                  <span className="orders-total-note">Price × quantity</span>
                </div>

                <div className="orders-form-actions">
                  <button type="button" className="orders-cancel-button" onClick={() => setShowForm(false)}>Cancel</button>
                  <button type="submit" className="orders-primary-button">
                    {editingId ? "Save order changes" : "Create order"} <Plus size={15} />
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}

      {selectedOrder && (
        <div
          className="orders-detail-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeOrderDetails();
          }}
        >
          <section
            className="orders-detail-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="orders-detail-title"
          >
            <header className="orders-detail-header">
              <div>
                <p className="orders-eyebrow">WORKROOM / ORDER DETAILS</p>
                <h3 id="orders-detail-title">Order overview</h3>
                <p className="orders-detail-reference">{selectedOrder.orderId || selectedOrder.id}</p>
              </div>
              <button
                type="button"
                className="orders-close-button"
                onClick={closeOrderDetails}
                aria-label="Close order details"
              >
                <X size={19} />
              </button>
            </header>

            <div className="orders-detail-status-row">
              <div>
                <span className="orders-detail-overline">CURRENT STATUS</span>
                <span className={`orders-status status-${selectedOrder.status.toLowerCase().replaceAll(" ", "-")}`}>
                  <span /> {selectedOrder.status}
                </span>
              </div>
              <div className="orders-detail-customer">
                <span className="orders-customer-avatar">
                  {(selectedOrder.customerName || "C").charAt(0).toUpperCase()}
                </span>
                <span>
                  <strong>{selectedOrder.customerName || "Unknown Customer"}</strong>
                  <small>Customer</small>
                </span>
              </div>
            </div>

            <AtelierJourney
              status={selectedOrder.status}
              orderReference={selectedOrder.orderId || selectedOrder.id}
              shouldReduceMotion={shouldReduceMotion}
            />

            <section className="orders-detail-section">
              <div className="orders-detail-section-heading">
                <span className="orders-detail-section-icon"><Scissors size={16} /></span>
                <div>
                  <h4>Production progress</h4>
                  <p>Current position in the order workflow</p>
                </div>
              </div>
              <ol className="orders-workflow" aria-label={`Order progress: ${selectedOrder.status}`}>
                {[
                  { label: "Order received", description: "The customer order has been recorded.", icon: FileText },
                  { label: "In production", description: "The garment is being prepared.", icon: Scissors },
                  { label: "Ready for collection", description: "The garment is ready for the customer.", icon: CheckCircle2 },
                  { label: "Delivered", description: "The order has been handed over.", icon: Truck },
                ].map((stage, index) => {
                  const currentIndex = orderStatuses.indexOf(selectedOrder.status);
                  const StageIcon = stage.icon;
                  const isComplete = index <= currentIndex;
                  const isCurrent = index === currentIndex;
                  return (
                    <li
                      key={stage.label}
                      className={`orders-workflow-step${isComplete ? " is-complete" : ""}${isCurrent ? " is-current" : ""}`}
                    >
                      <span className="orders-workflow-marker"><StageIcon size={14} /></span>
                      <span className="orders-workflow-copy">
                        <strong>{stage.label}</strong>
                        <small>{stage.description}</small>
                      </span>
                      {isCurrent && <span className="orders-workflow-current">CURRENT</span>}
                    </li>
                  );
                })}
              </ol>
              <p className="orders-workflow-note">
                <Clock3 size={13} />
                This is a status-based progress view. Individual production event dates are not recorded.
              </p>
            </section>

            <section className="orders-detail-section">
              <div className="orders-detail-section-heading">
                <span className="orders-detail-section-icon"><CalendarDays size={16} /></span>
                <div>
                  <h4>Schedule & garment</h4>
                  <p>Recorded order specifications</p>
                </div>
              </div>
              <div className="orders-detail-grid">
                <div className="orders-detail-field">
                  <span>GARMENT</span>
                  <strong>{selectedOrder.garment || "—"}</strong>
                </div>
                <div className="orders-detail-field">
                  <span>QUANTITY</span>
                  <strong>{selectedOrder.quantity ?? "—"}</strong>
                </div>
                <div className="orders-detail-field">
                  <span>ORDER DATE</span>
                  <strong>{formatDate(selectedOrder.orderDate)}</strong>
                </div>
                <div className={`orders-detail-field${selectedOrder.status !== "Delivered" && selectedOrder.deliveryDate && new Date(`${selectedOrder.deliveryDate}T23:59:59`) < new Date() ? " is-overdue" : ""}`}>
                  <span>DELIVERY DATE</span>
                  <strong>{formatDate(selectedOrder.deliveryDate)}</strong>
                  {selectedOrder.status !== "Delivered" && selectedOrder.deliveryDate && new Date(`${selectedOrder.deliveryDate}T23:59:59`) < new Date() && (
                    <small>Overdue</small>
                  )}
                </div>
              </div>
            </section>

            <section className="orders-detail-section">
              <div className="orders-detail-section-heading">
                <span className="orders-detail-section-icon"><IndianRupee size={16} /></span>
                <div>
                  <h4>Order value</h4>
                  <p>Based on the saved unit price and quantity</p>
                </div>
              </div>
              <div className="orders-detail-value">
                <div>
                  <span>PRICE PER ITEM</span>
                  <strong>{formatCurrency(selectedOrder.price)}</strong>
                </div>
                <div>
                  <span>QUANTITY</span>
                  <strong>× {selectedOrder.quantity}</strong>
                </div>
                <div className="orders-detail-total">
                  <span>TOTAL ORDER VALUE</span>
                  <strong>{formatCurrency(Number(selectedOrder.price) * Number(selectedOrder.quantity))}</strong>
                </div>
              </div>
            </section>

            <section className="orders-detail-section orders-detail-notes">
              <div className="orders-detail-section-heading">
                <span className="orders-detail-section-icon"><FileText size={16} /></span>
                <div>
                  <h4>Production notes</h4>
                  <p>Customer requirements and special instructions</p>
                </div>
              </div>
              <p>{selectedOrder.notes?.trim() || "No additional notes were recorded for this order."}</p>
            </section>

            <footer className="orders-detail-footer">
              <button type="button" className="orders-cancel-button" onClick={closeOrderDetails}>Close</button>
              <button
                type="button"
                className="orders-primary-button"
                onClick={() => {
                  const orderToEdit = selectedOrder;
                  closeOrderDetails();
                  openEditForm(orderToEdit);
                }}
              >
                <Pencil size={14} /> Edit order
              </button>
            </footer>
          </section>
        </div>
      )}
    </motion.div>
  );
}

export default Orders;
