import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI, farmerAPI } from '../services/api';
import { formatINR } from '../utils/currency';
import useDocumentTitle from '../hooks/useDocumentTitle';

const PRODUCT_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Grains',
  'Dairy',
  'Spices',
  'Organic',
  'Honey & Preserves',
  'Other'
];

const PRODUCT_UNITS = ['kg', 'gram', 'litre', 'piece', 'dozen', 'bundle'];

const todayDateString = () => new Date().toISOString().split('T')[0];

const INITIAL_PRODUCT_FORM = {
  name: '',
  description: '',
  price: '',
  quantity: '',
  unit: 'kg',
  category: 'Vegetables',
  harvestDate: todayDateString(),
  image: '',
  isAvailable: true
};

const FarmerDashboard = () => {
  useDocumentTitle('Farmer Studio & Insights');
  const { user, refreshUser } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState({
    totalProducts: 0,
    activeProducts: 0,
    lowStockCount: 0,
    lowStockProducts: [],
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalRevenue: 0,
    deliveredRevenue: 0,
    monthlyChart: [],
    topProducts: [],
    recentTransactions: []
  });
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState(INITIAL_PRODUCT_FORM);
  const [editingId, setEditingId] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    farmName: user?.farmName || '',
    phone: user?.phone || '',
    district: user?.district || '',
    village: user?.village || '',
    address: user?.address || '',
    bio: user?.bio || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [feedback, setFeedback] = useState({
    type: location.state?.welcomeMessage ? 'success' : '',
    text: location.state?.welcomeMessage || ''
  });

  const isApproved = user?.farmerApprovalStatus === 'approved';

  const loadFarmerData = async () => {
    try {
      setLoading(true);
      const [productsRes, ordersRes, analyticsRes] = await Promise.all([
        farmerAPI.getMyProducts(),
        farmerAPI.getOrders(),
        farmerAPI.getAnalytics()
      ]);
      setProducts(productsRes.data.products || []);
      setOrders(ordersRes.data.orders || []);
      if (analyticsRes.data.analytics) {
        setAnalytics(analyticsRes.data.analytics);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load farmer dashboard data'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    loadFarmerData();
  }, []);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        farmName: user.farmName || '',
        phone: user.phone || '',
        district: user.district || '',
        village: user.village || '',
        address: user.address || '',
        bio: user.bio || ''
      });
    }
  }, [user]);

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const resetForm = () => {
    setForm({ ...INITIAL_PRODUCT_FORM, harvestDate: todayDateString() });
    setEditingId(null);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    if (!isApproved) {
      setFeedback({
        type: 'error',
        text: 'Only approved farmers can add or edit products.'
      });
      return;
    }

    if (!form.name.trim() || !form.description.trim() || form.price === '' || form.quantity === '') {
      setFeedback({ type: 'error', text: 'Please fill in all required product fields.' });
      return;
    }

    try {
      setSavingProduct(true);
      setFeedback({ type: '', text: '' });
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        quantity: Number(form.quantity),
        unit: form.unit,
        category: form.category,
        harvestDate: form.harvestDate || todayDateString(),
        image: form.image.trim(),
        isAvailable: form.isAvailable
      };

      if (editingId) {
        await farmerAPI.updateProduct(editingId, payload);
        setFeedback({ type: 'success', text: 'Product updated successfully.' });
      } else {
        await farmerAPI.createProduct(payload);
        setFeedback({ type: 'success', text: 'New product added to the marketplace!' });
      }

      resetForm();
      await loadFarmerData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save product'
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleEditClick = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      quantity: String(product.quantity),
      unit: product.unit || 'kg',
      category: product.category,
      harvestDate: product.harvestDate
        ? new Date(product.harvestDate).toISOString().split('T')[0]
        : todayDateString(),
      image: product.image || '',
      isAvailable: product.isAvailable
    });
    setActiveTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      setFeedback({ type: '', text: '' });
      await farmerAPI.deleteProduct(productId);
      setFeedback({ type: 'success', text: 'Product deleted successfully.' });
      await loadFarmerData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete product'
      });
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      setFeedback({ type: '', text: '' });
      await farmerAPI.updateOrderStatus(orderId, { orderStatus: newStatus });
      setFeedback({ type: 'success', text: `Order status updated to "${newStatus}".` });
      await loadFarmerData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not update order status'
      });
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      setFeedback({ type: '', text: '' });
      await authAPI.updateProfile(profileForm);
      await refreshUser();
      setFeedback({ type: 'success', text: 'Farm profile & location updated successfully!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not update profile'
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const maxMonthlyRevenue =
    analytics.monthlyChart.length > 0
      ? Math.max(...analytics.monthlyChart.map((m) => m.revenue), 1)
      : 1;

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Farmer Studio &amp; Insights</h1>
          <p className="section-subtitle">
            Manage your farm profile, produce listings in INR, 6-month revenue analytics, and
            customer orders.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {isApproved && user?._id && (
            <Link to={`/farmers/${user._id}`} className="btn btn-outline btn-sm">
              View Public Storefront
            </Link>
          )}
          <span className={`status-badge status-${user?.farmerApprovalStatus || 'pending'}`}>
            Approval Status: {user?.farmerApprovalStatus || 'pending'}
          </span>
        </div>
      </div>

      {!isApproved && (
        <div
          className={`alert ${
            user?.farmerApprovalStatus === 'rejected' ? 'alert-error' : 'alert-warning'
          }`}
        >
          {user?.farmerApprovalStatus === 'rejected'
            ? 'Your farmer application was rejected by an administrator. You cannot add or manage product listings.'
            : 'Your farmer account is currently pending administrator approval. Once approved, you will be able to add and manage products.'}
        </div>
      )}

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Listings</div>
          <div className="stat-value">
            {analytics.activeProducts} <small style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/ {analytics.totalProducts}</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Incoming Orders</div>
          <div className="stat-value">{analytics.totalOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Fulfilment</div>
          <div className="stat-value">{analytics.pendingOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Sales Revenue</div>
          <div className="stat-value">{formatINR(analytics.totalRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Delivered Earnings</div>
          <div className="stat-value">{formatINR(analytics.deliveredRevenue)}</div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          My Products ({products.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveTab('analytics')}
        >
          Analytics &amp; Insights
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          Farm Profile &amp; Location
        </button>
      </div>

      {activeTab === 'products' && (
        <div className="form-grid" style={{ gap: '1.5rem' }}>
          {isApproved && (
            <div className="card">
              <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>

              <form className="form-grid" onSubmit={handleProductSubmit}>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label htmlFor="prodName">Product Name</label>
                    <input
                      id="prodName"
                      name="name"
                      type="text"
                      className="form-control"
                      placeholder="e.g., Organic Heirloom Tomatoes"
                      value={form.name}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="prodCategory">Category</label>
                    <select
                      id="prodCategory"
                      name="category"
                      className="form-control"
                      value={form.category}
                      onChange={handleFormChange}
                    >
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="prodHarvest">Harvest Date</label>
                    <input
                      id="prodHarvest"
                      name="harvestDate"
                      type="date"
                      className="form-control"
                      value={form.harvestDate}
                      onChange={handleFormChange}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label htmlFor="prodPrice">Price (₹ INR per unit)</label>
                    <input
                      id="prodPrice"
                      name="price"
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      placeholder="120"
                      value={form.price}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="prodQty">Available Stock Quantity</label>
                    <input
                      id="prodQty"
                      name="quantity"
                      type="number"
                      min="0"
                      className="form-control"
                      placeholder="50"
                      value={form.quantity}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="prodUnit">Quantity Unit</label>
                    <select
                      id="prodUnit"
                      name="unit"
                      className="form-control"
                      value={form.unit}
                      onChange={handleFormChange}
                    >
                      {PRODUCT_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="prodImage">Image URL (optional)</label>
                  <input
                    id="prodImage"
                    name="image"
                    type="url"
                    className="form-control"
                    placeholder="https://example.com/tomatoes.jpg"
                    value={form.image}
                    onChange={handleFormChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prodDesc">Description</label>
                  <textarea
                    id="prodDesc"
                    name="description"
                    rows={3}
                    className="form-control"
                    placeholder="Describe harvest freshness, farming practices, and packaging..."
                    value={form.description}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    name="isAvailable"
                    checked={form.isAvailable}
                    onChange={handleFormChange}
                  />
                  Available for customers to purchase
                </label>

                <div style={{ display: 'flex', gap: '0.65rem' }}>
                  <button type="submit" className="btn btn-primary" disabled={savingProduct}>
                    {savingProduct
                      ? 'Saving...'
                      : editingId
                        ? 'Update Product'
                        : 'Add Product'}
                  </button>
                  {editingId && (
                    <button type="button" className="btn btn-outline" onClick={resetForm}>
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          <div className="card">
            <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
              My Product Listings
            </h2>

            {loading ? (
              <p className="text-muted">Loading products...</p>
            ) : products.length === 0 ? (
              <div className="empty-state">
                <h3>No products listed yet</h3>
                <p>
                  {isApproved
                    ? 'Use the form above to publish your first agricultural product.'
                    : 'Once your account is approved, you can start listing your produce here.'}
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Harvest Date</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Availability</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((prod) => (
                      <tr key={prod._id}>
                        <td>
                          <strong>{prod.name}</strong>
                        </td>
                        <td>{prod.category}</td>
                        <td>
                          {prod.harvestDate
                            ? new Date(prod.harvestDate).toLocaleDateString('en-IN')
                            : '-'}
                        </td>
                        <td>
                          {formatINR(prod.price)} / {prod.unit || 'kg'}
                        </td>
                        <td>
                          {prod.quantity} {prod.unit || 'kg'}
                          {prod.quantity > 0 && prod.quantity <= 10 && (
                            <span
                              className="status-badge status-pending"
                              style={{ marginLeft: '0.45rem' }}
                            >
                              Low Stock
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              prod.isAvailable ? 'status-approved' : 'status-inactive'
                            }`}
                          >
                            {prod.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.45rem' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={!isApproved}
                              onClick={() => handleEditClick(prod)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={!isApproved}
                              onClick={() => handleDeleteProduct(prod._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
            Customer Orders for Your Products
          </h2>

          {loading ? (
            <p className="text-muted">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <h3>No incoming orders yet</h3>
              <p>Orders containing your farm&apos;s products will appear here.</p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order._id} className="order-card">
                <div className="order-header">
                  <div>
                    <strong>Order #{order._id.slice(-8).toUpperCase()}</strong>
                    <div className="text-muted" style={{ fontSize: '0.86rem' }}>
                      Customer: <strong>{order.customer?.name || 'Customer'}</strong> (
                      {order.customer?.phone || order.customer?.email || 'No contact'})
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.86rem' }}>
                      Delivery Address: {order.deliveryAddress}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                    <label
                      htmlFor={`status-${order._id}`}
                      style={{ fontSize: '0.86rem', fontWeight: 600 }}
                    >
                      Fulfilment:
                    </label>
                    <select
                      id={`status-${order._id}`}
                      className="form-control"
                      style={{ width: 'auto' }}
                      value={order.orderStatus}
                      onChange={(e) => handleOrderStatusChange(order._id, e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: '0.35rem', marginBottom: '0.7rem' }}>
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order._id}-${idx}`}
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.93rem' }}
                    >
                      <span>
                        {item.name} &times; {item.quantity} {item.unit || item.product?.unit || 'kg'}
                      </span>
                      <strong>{formatINR(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderTop: '1px solid var(--border)',
                    paddingTop: '0.65rem',
                    fontSize: '0.92rem'
                  }}
                >
                  <span>
                    Payment: {order.paymentMethod} ({order.paymentStatus})
                  </span>
                  <strong style={{ color: 'var(--forest-800)' }}>
                    Total: {formatINR(order.totalAmount)}
                  </strong>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="form-grid" style={{ gap: '1.5rem' }}>
          <div className="card">
            <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
              6-Month Revenue Trend (INR)
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(6, 1fr)',
                gap: '0.75rem',
                alignItems: 'end',
                minHeight: '210px',
                paddingTop: '1rem'
              }}
            >
              {analytics.monthlyChart.map((bucket) => {
                const barHeight =
                  bucket.revenue > 0
                    ? Math.max(14, Math.round((bucket.revenue / maxMonthlyRevenue) * 140))
                    : 6;
                return (
                  <div
                    key={bucket.key}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <small style={{ fontWeight: 700, color: 'var(--forest-800)', fontSize: '0.78rem' }}>
                      {formatINR(bucket.revenue)}
                    </small>
                    <div
                      title={`${bucket.label}: ${formatINR(bucket.revenue)} (${bucket.orders} orders)`}
                      style={{
                        width: '100%',
                        maxWidth: '48px',
                        height: `${barHeight}px`,
                        borderRadius: '8px 8px 4px 4px',
                        background:
                          bucket.revenue > 0
                            ? 'linear-gradient(180deg, var(--leaf-500), var(--forest-800))'
                            : 'var(--leaf-100)',
                        transition: 'height 0.25s ease'
                      }}
                    />
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="benefits-grid">
            <div className="card">
              <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.2rem' }}>
                Top-Selling Produce
              </h2>
              {analytics.topProducts.length === 0 ? (
                <p className="text-muted">No product sales recorded yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Crop</th>
                        <th>Qty Sold</th>
                        <th>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.topProducts.map((tp) => (
                        <tr key={tp.name}>
                          <td>
                            <strong>{tp.name}</strong>
                          </td>
                          <td>
                            {tp.qtySold} {tp.unit}
                          </td>
                          <td style={{ fontWeight: 700, color: 'var(--forest-700)' }}>
                            {formatINR(tp.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.2rem' }}>
                Low-Stock Alerts (&le; 10 units)
              </h2>
              {analytics.lowStockProducts.length === 0 ? (
                <p className="text-muted">All active products have healthy stock levels.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.65rem' }}>
                  {analytics.lowStockProducts.map((item) => (
                    <div
                      key={item._id}
                      className="alert alert-warning"
                      style={{
                        marginBottom: 0,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <strong>{item.name}</strong>
                      <span>
                        Only {item.quantity} {item.unit} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
            Farm Profile &amp; Location Settings
          </h2>
          <p className="text-muted" style={{ marginBottom: '1.25rem', fontSize: '0.92rem' }}>
            Setting your District and Village allows customers to discover your farm when filtering
            by location in the Marketplace and Smart Price Comparison.
          </p>

          <form className="form-grid" onSubmit={handleProfileSave}>
            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="profFarmName">Farm / Storefront Name</label>
                <input
                  id="profFarmName"
                  type="text"
                  className="form-control"
                  value={profileForm.farmName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, farmName: e.target.value }))}
                  placeholder="Sahyadri Organic Farm"
                />
              </div>

              <div className="form-group">
                <label htmlFor="profName">Farmer Full Name</label>
                <input
                  id="profName"
                  type="text"
                  className="form-control"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="profDistrict">District</label>
                <input
                  id="profDistrict"
                  type="text"
                  className="form-control"
                  value={profileForm.district}
                  onChange={(e) => setProfileForm((p) => ({ ...p, district: e.target.value }))}
                  placeholder="Nashik"
                />
              </div>

              <div className="form-group">
                <label htmlFor="profVillage">Village / Taluk</label>
                <input
                  id="profVillage"
                  type="text"
                  className="form-control"
                  value={profileForm.village}
                  onChange={(e) => setProfileForm((p) => ({ ...p, village: e.target.value }))}
                  placeholder="Niphad"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="profPhone">Phone Number</label>
                <input
                  id="profPhone"
                  type="tel"
                  className="form-control"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="form-group">
                <label htmlFor="profAddress">Full Farm Address</label>
                <input
                  id="profAddress"
                  type="text"
                  className="form-control"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Plot 12, Niphad, Nashik, Maharashtra"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="profBio">About Your Farm (Shown on Public Storefront)</label>
              <textarea
                id="profBio"
                rows={3}
                className="form-control"
                value={profileForm.bio}
                onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                placeholder="Tell customers about your farming practices, soil care, and seasonal crops..."
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving Profile...' : 'Save Farm Profile'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default FarmerDashboard;
