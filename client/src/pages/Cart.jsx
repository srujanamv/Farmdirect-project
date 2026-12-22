import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartAPI, orderAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FALLBACK_IMAGE, getCategoryFallbackImage } from '../components/ProductCard';
import { formatINR } from '../utils/currency';
import useDocumentTitle from '../hooks/useDocumentTitle';

const Cart = () => {
  useDocumentTitle('Shopping Cart');
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [paymentMethod] = useState('Cash on Delivery');
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCart = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await cartAPI.getCart();
      setItems(data.cart?.items || []);
      await refreshCartCount(user);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shopping cart');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const handleUpdateQty = async (itemId, newQty) => {
    if (newQty < 1) return;
    try {
      setUpdatingItemId(itemId);
      setError('');
      const { data } = await cartAPI.updateItem(itemId, { quantity: newQty });
      setItems(data.cart?.items || []);
      await refreshCartCount(user);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update quantity');
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleRemove = async (itemId) => {
    try {
      setUpdatingItemId(itemId);
      setError('');
      const { data } = await cartAPI.removeItem(itemId);
      setItems(data.cart?.items || []);
      await refreshCartCount(user);
      setSuccess('Item removed from cart.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove item');
    } finally {
      setUpdatingItemId(null);
    }
  };

  const totalAmount = items.reduce(
    (sum, item) => sum + (item.product?.price || 0) * item.quantity,
    0
  );

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!deliveryAddress.trim()) {
      setError('Please enter a delivery address.');
      return;
    }

    try {
      setPlacingOrder(true);
      await orderAPI.placeOrder({
        deliveryAddress: deliveryAddress.trim(),
        paymentMethod
      });
      await refreshCartCount(user);
      navigate('/my-orders', {
        state: { orderSuccess: 'Your order has been placed successfully!' }
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" />
        <p>Loading your cart...</p>
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Shopping Cart</h1>
          <p className="section-subtitle">
            Review your farm-fresh items and complete checkout in Indian Rupees.
          </p>
        </div>
        <Link to="/products" className="btn btn-outline btn-sm">
          Continue Shopping
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {items.length === 0 ? (
        <div className="empty-state">
          <h3>Your cart is empty</h3>
          <p>Browse our marketplace to add fresh local produce to your basket.</p>
          <Link to="/products" className="btn btn-primary">
            Explore Produce
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="card">
            {items.map((item) => {
              const product = item.product;
              if (!product) return null;
              const unit = product.unit || 'kg';

              return (
                <div key={item._id} className="cart-item">
                  <img
                    src={product.image || getCategoryFallbackImage(product.category)}
                    alt={product.name}
                    className="cart-thumb"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />

                  <div style={{ flex: 1 }}>
                    <Link
                      to={`/products/${product._id}`}
                      style={{ fontWeight: 700, color: 'var(--forest-900)', fontSize: '1.05rem' }}
                    >
                      {product.name}
                    </Link>
                    <div className="text-muted" style={{ fontSize: '0.86rem' }}>
                      Farmer: {product.farmer?.name || 'Local Farm'} | {formatINR(product.price)} /{' '}
                      {unit}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.83rem' }}>
                      Stock available: {product.quantity} {unit}
                    </div>
                  </div>

                  <div className="qty-controls">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={item.quantity <= 1 || updatingItemId === item._id}
                      onClick={() => handleUpdateQty(item._id, item.quantity - 1)}
                    >
                      -
                    </button>
                    <span style={{ minWidth: '40px', textAlign: 'center', fontWeight: 700 }}>
                      {item.quantity} {unit}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={item.quantity >= product.quantity || updatingItemId === item._id}
                      onClick={() => handleUpdateQty(item._id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  <div style={{ minWidth: '95px', textAlign: 'right', fontWeight: 700 }}>
                    {formatINR(product.price * item.quantity)}
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={updatingItemId === item._id}
                    onClick={() => handleRemove(item._id)}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>

          <div className="card">
            <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem', fontSize: '1.3rem' }}>
              Order Summary
            </h2>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '0.5rem',
                fontSize: '0.96rem'
              }}
            >
              <span>Items ({items.reduce((s, i) => s + i.quantity, 0)})</span>
              <span>{formatINR(totalAmount)}</span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border)',
                marginBottom: '1.25rem',
                fontSize: '1.15rem',
                fontWeight: 800,
                color: 'var(--forest-900)'
              }}
            >
              <span>Total Payable (INR)</span>
              <span>{formatINR(totalAmount)}</span>
            </div>

            <form className="form-grid" onSubmit={handlePlaceOrder}>
              <div className="form-group">
                <label htmlFor="deliveryAddress">Delivery Address</label>
                <textarea
                  id="deliveryAddress"
                  rows={3}
                  className="form-control"
                  placeholder="House/Flat no., Street, Locality, City, PIN Code"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="paymentMethod">Payment Method</label>
                <input
                  id="paymentMethod"
                  type="text"
                  className="form-control"
                  value={paymentMethod}
                  readOnly
                />
                <small className="text-muted">
                  Demo payment: Pay {formatINR(totalAmount)} in cash upon doorstep delivery.
                </small>
              </div>

              <button type="submit" className="btn btn-primary" disabled={placingOrder}>
                {placingOrder ? 'Placing Order...' : `Place Order (${formatINR(totalAmount)})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
