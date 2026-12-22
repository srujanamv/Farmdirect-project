import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../services/api';
import { formatINR } from '../utils/currency';
import useDocumentTitle from '../hooks/useDocumentTitle';

const CustomerDashboard = () => {
  useDocumentTitle('Customer Dashboard');
  const { user, cartCount } = useAuth();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [insights, setInsights] = useState({
    totalOrders: 0,
    activeOrders: 0,
    deliveredOrders: 0,
    totalSpent: 0,
    categoryBreakdown: [],
    topFarms: []
  });
  const [loading, setLoading] = useState(true);

  const welcomeMessage = location.state?.welcomeMessage || '';

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await orderAPI.getMyOrders();
        const fetchedOrders = data.orders || [];
        setOrders(fetchedOrders);
        if (data.customerInsights) {
          setInsights(data.customerInsights);
        } else {
          const spent = fetchedOrders
            .filter((o) => o.orderStatus !== 'Cancelled')
            .reduce((sum, ord) => sum + Number(ord.totalAmount || 0), 0);
          setInsights((prev) => ({
            ...prev,
            totalOrders: fetchedOrders.length,
            totalSpent: spent
          }));
        }
      } catch {
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const maxCategorySpend =
    insights.categoryBreakdown.length > 0
      ? Math.max(...insights.categoryBreakdown.map((c) => c.amount), 1)
      : 1;

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Customer Dashboard</h1>
          <p className="section-subtitle">
            Welcome back, {user?.name}! Track your orders, category spending insights, and favorite
            farms.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/products" className="btn btn-primary btn-sm">
            Browse Products
          </Link>
          <Link to="/compare" className="btn btn-outline btn-sm">
            Compare Farm Prices
          </Link>
          <Link to="/cart" className="btn btn-outline btn-sm">
            View Cart ({cartCount})
          </Link>
        </div>
      </div>

      {welcomeMessage && <div className="alert alert-success">{welcomeMessage}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{insights.totalOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Orders</div>
          <div className="stat-value">{insights.activeOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Delivered Orders</div>
          <div className="stat-value">{insights.deliveredOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Items in Cart</div>
          <div className="stat-value">{cartCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Purchased</div>
          <div className="stat-value">{formatINR(insights.totalSpent)}</div>
        </div>
      </div>

      <div className="benefits-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '0.85rem', fontSize: '1.2rem' }}>
            Category Spending Insights (INR)
          </h2>
          {insights.categoryBreakdown.length === 0 ? (
            <p className="text-muted">
              Place your first order to see your category spending breakdown in ₹ INR.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.8rem' }}>
              {insights.categoryBreakdown.map((entry) => {
                const widthPct = Math.max(8, Math.round((entry.amount / maxCategorySpend) * 100));
                return (
                  <div key={entry.category}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        marginBottom: '0.25rem'
                      }}
                    >
                      <span>{entry.category}</span>
                      <span>{formatINR(entry.amount)}</span>
                    </div>
                    <div
                      style={{
                        height: '10px',
                        background: 'var(--leaf-100)',
                        borderRadius: '999px',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${widthPct}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, var(--forest-800), var(--leaf-500))',
                          borderRadius: '999px'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ color: 'var(--forest-900)', marginBottom: '0.85rem', fontSize: '1.2rem' }}>
            Farms You&apos;ve Ordered From
          </h2>
          {insights.topFarms.length === 0 ? (
            <p className="text-muted">
              Your favorite local farms will appear here for quick reordering.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {insights.topFarms.map((farm) => (
                <div
                  key={farm.farmerId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.65rem 0.85rem',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    background: 'var(--leaf-50)'
                  }}
                >
                  <div>
                    <Link
                      to={`/farmers/${farm.farmerId}`}
                      style={{ fontWeight: 700, color: 'var(--forest-900)' }}
                    >
                      {farm.name}
                    </Link>
                    <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                      {farm.location ? `📍 ${farm.location} • ` : ''}
                      {farm.orderCount} order{farm.orderCount > 1 ? 's' : ''} ({formatINR(farm.totalSpent)})
                    </div>
                  </div>
                  <Link to={`/farmers/${farm.farmerId}`} className="btn btn-outline btn-sm">
                    Visit Farm
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ color: 'var(--forest-900)', marginBottom: '0.75rem', fontSize: '1.2rem' }}>
          Account Profile
        </h2>
        <div className="form-grid-2" style={{ fontSize: '0.94rem' }}>
          <div>
            <strong>Name:</strong> {user?.name}
          </div>
          <div>
            <strong>Email:</strong> {user?.email}
          </div>
          <div>
            <strong>Phone:</strong> {user?.phone || 'Not provided'}
          </div>
          <div>
            <strong>Address:</strong> {user?.address || 'Not provided'}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-header" style={{ marginBottom: '1rem' }}>
          <h2 style={{ color: 'var(--forest-900)', fontSize: '1.25rem' }}>Recent Orders</h2>
          <Link to="/my-orders" className="btn btn-secondary btn-sm">
            View All Orders
          </Link>
        </div>

        {loading ? (
          <p className="text-muted">Loading recent orders...</p>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <h3>No orders yet</h3>
            <p>Start shopping directly from local farms today.</p>
            <Link to="/products" className="btn btn-primary btn-sm">
              Go to Marketplace
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Farmer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((order) => (
                  <tr key={order._id}>
                    <td>#{order._id.slice(-8).toUpperCase()}</td>
                    <td>{order.farmer?.farmName || order.farmer?.name || 'Local Farm'}</td>
                    <td>{order.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                    <td>{formatINR(order.totalAmount)}</td>
                    <td>
                      <span className={`status-badge status-${order.orderStatus.toLowerCase()}`}>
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
    </div>
  );
};

export default CustomerDashboard;
