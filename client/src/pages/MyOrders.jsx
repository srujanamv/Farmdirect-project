import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { orderAPI } from '../services/api';
import { formatINR } from '../utils/currency';
import useDocumentTitle from '../hooks/useDocumentTitle';

const MyOrders = () => {
  useDocumentTitle('My Orders');
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const orderSuccess = location.state?.orderSuccess || '';

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const { data } = await orderAPI.getMyOrders();
        setOrders(data.orders || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load your orders');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" />
        <p>Loading your orders...</p>
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">My Orders</h1>
          <p className="section-subtitle">Track the status of your farm produce orders.</p>
        </div>
        <Link to="/products" className="btn btn-primary btn-sm">
          Shop More Produce
        </Link>
      </div>

      {orderSuccess && <div className="alert alert-success">{orderSuccess}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {orders.length === 0 ? (
        <div className="empty-state">
          <h3>You haven&apos;t placed any orders yet</h3>
          <p>Browse our marketplace and order fresh agricultural products directly from farmers.</p>
          <Link to="/products" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        orders.map((order) => (
          <div key={order._id} className="order-card">
            <div className="order-header">
              <div>
                <strong>Order #{order._id.slice(-8).toUpperCase()}</strong>
                <div className="text-muted" style={{ fontSize: '0.86rem' }}>
                  Placed on {new Date(order.createdAt).toLocaleString('en-IN')} | Farmer:{' '}
                  <strong>{order.farmer?.name || 'Local Farm'}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className={`status-badge status-${order.orderStatus.toLowerCase()}`}>
                  Order: {order.orderStatus}
                </span>
                <span className={`status-badge status-${order.paymentStatus.toLowerCase()}`}>
                  Payment: {order.paymentStatus}
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.45rem', marginBottom: '0.85rem' }}>
              {order.items.map((item, idx) => (
                <div
                  key={`${order._id}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.94rem'
                  }}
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
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border)',
                fontSize: '0.92rem'
              }}
            >
              <div>
                <strong>Delivery Address:</strong> {order.deliveryAddress} |{' '}
                <strong>Method:</strong> {order.paymentMethod}
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--forest-800)' }}>
                Total: {formatINR(order.totalAmount)}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default MyOrders;
