import { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import { formatINR } from '../utils/currency';
import useDocumentTitle from '../hooks/useDocumentTitle';

const AdminDashboard = () => {
  useDocumentTitle('Admin Dashboard');
  const [activeTab, setActiveTab] = useState('farmers');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalFarmers: 0,
    pendingFarmersCount: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    deliveredRevenue: 0
  });
  const [farmers, setFarmers] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const [dashRes, farmersRes, usersRes, productsRes, ordersRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.getFarmers(),
        adminAPI.getUsers(),
        adminAPI.getProducts(),
        adminAPI.getOrders()
      ]);

      setStats(dashRes.data.stats);
      setFarmers(farmersRes.data.farmers || []);
      setUsers(usersRes.data.users || []);
      setProducts(productsRes.data.products || []);
      setOrders(ordersRes.data.orders || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load admin dashboard data'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleApproveFarmer = async (farmerId) => {
    try {
      setFeedback({ type: '', text: '' });
      const { data } = await adminAPI.approveFarmer(farmerId);
      setFeedback({ type: 'success', text: data.message });
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to approve farmer'
      });
    }
  };

  const handleRejectFarmer = async (farmerId) => {
    try {
      setFeedback({ type: '', text: '' });
      const { data } = await adminAPI.rejectFarmer(farmerId);
      setFeedback({ type: 'success', text: data.message });
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to reject farmer'
      });
    }
  };

  const handleToggleUserStatus = async (userId, currentActive) => {
    try {
      setFeedback({ type: '', text: '' });
      const { data } = await adminAPI.updateUserStatus(userId, !currentActive);
      setFeedback({ type: 'success', text: data.message });
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update user status'
      });
    }
  };

  const handleToggleProductAvailability = async (productId, currentAvailability) => {
    try {
      setFeedback({ type: '', text: '' });
      const { data } = await adminAPI.updateProductAvailability(productId, !currentAvailability);
      setFeedback({ type: 'success', text: data.message });
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update product availability'
      });
    }
  };

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" />
        <p>Loading administrator console...</p>
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Admin Dashboard</h1>
          <p className="section-subtitle">
            Review farmer applications, manage users, moderate products, and monitor INR revenue.
          </p>
        </div>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Registered Users</div>
          <div className="stat-value">{stats.totalUsers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Farmers</div>
          <div className="stat-value">{stats.totalFarmers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Farmer Apps</div>
          <div className="stat-value">{stats.pendingFarmersCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Products</div>
          <div className="stat-value">{stats.totalProducts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{stats.totalOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Platform Sales (INR)</div>
          <div className="stat-value">{formatINR(stats.totalRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Delivered Revenue</div>
          <div className="stat-value">{formatINR(stats.deliveredRevenue)}</div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'farmers' ? 'active' : ''}`}
          onClick={() => setActiveTab('farmers')}
        >
          Farmer Applications ({farmers.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          All Users ({users.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          All Products ({products.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          All Orders ({orders.length})
        </button>
      </div>

      {activeTab === 'farmers' && (
        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
            Farmer Registrations &amp; Approvals
          </h2>
          {farmers.length === 0 ? (
            <div className="empty-state">
              <h3>No farmers registered</h3>
              <p>Farmer applications will appear here once farmers register.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Farmer / Farm Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th>Approval Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {farmers.map((farmer) => (
                    <tr key={farmer._id}>
                      <td>
                        <strong>{farmer.name}</strong>
                      </td>
                      <td>{farmer.email}</td>
                      <td>{farmer.phone || '-'}</td>
                      <td>{farmer.address || '-'}</td>
                      <td>
                        <span className={`status-badge status-${farmer.farmerApprovalStatus}`}>
                          {farmer.farmerApprovalStatus}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          {farmer.farmerApprovalStatus !== 'approved' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleApproveFarmer(farmer._id)}
                            >
                              Approve
                            </button>
                          )}
                          {farmer.farmerApprovalStatus !== 'rejected' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleRejectFarmer(farmer._id)}
                            >
                              Reject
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
        </div>
      )}

      {activeTab === 'users' && (
        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
            User Management
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Account Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                    <td>
                      <span
                        className={`status-badge ${u.isActive ? 'status-active' : 'status-inactive'}`}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                    <td>
                      {u.role !== 'admin' ? (
                        <button
                          type="button"
                          className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-primary'}`}
                          onClick={() => handleToggleUserStatus(u._id, u.isActive)}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-muted">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
            Marketplace Products
          </h2>
          {products.length === 0 ? (
            <div className="empty-state">
              <h3>No products on the platform</h3>
              <p>Products listed by approved farmers will appear here.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Farmer</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Manage Availability</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((prod) => (
                    <tr key={prod._id}>
                      <td>
                        <strong>{prod.name}</strong>
                      </td>
                      <td>{prod.farmer?.name || 'Unknown'}</td>
                      <td>{prod.category}</td>
                      <td>
                        {formatINR(prod.price)} / {prod.unit || 'kg'}
                      </td>
                      <td>
                        {prod.quantity} {prod.unit || 'kg'}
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
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            prod.isAvailable ? 'btn-danger' : 'btn-primary'
                          }`}
                          onClick={() =>
                            handleToggleProductAvailability(prod._id, prod.isAvailable)
                          }
                        >
                          {prod.isAvailable ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.25rem' }}>
            All Platform Orders
          </h2>
          {orders.length === 0 ? (
            <div className="empty-state">
              <h3>No orders placed yet</h3>
              <p>Customer orders will appear here once transactions begin.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Farmer</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Order Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td>#{order._id.slice(-8).toUpperCase()}</td>
                      <td>{order.customer?.name || 'Customer'}</td>
                      <td>{order.farmer?.name || 'Farmer'}</td>
                      <td>{formatINR(order.totalAmount)}</td>
                      <td>
                        <span
                          className={`status-badge status-${order.paymentStatus.toLowerCase()}`}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-badge status-${order.orderStatus.toLowerCase()}`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>
                      <td>{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
