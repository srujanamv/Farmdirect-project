import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { cartAPI, productAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import useDocumentTitle from '../hooks/useDocumentTitle';

const FarmerPublicProfile = () => {
  const { farmerId } = useParams();
  const navigate = useNavigate();
  const { user, refreshCartCount } = useAuth();

  const [farmer, setFarmer] = useState(null);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [addingId, setAddingId] = useState(null);

  useDocumentTitle(farmer ? farmer.farmName || farmer.name : 'Farm Storefront');

  useEffect(() => {
    const loadFarmerStore = async () => {
      try {
        setLoading(true);
        setError('');
        const { data } = await productAPI.getFarmerProfile(farmerId);
        setFarmer(data.farmer);
        setProducts(data.products || []);
        setReviews(data.reviews || []);
        setAverageRating(data.averageRating || 0);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load farmer storefront');
      } finally {
        setLoading(false);
      }
    };
    loadFarmerStore();
  }, [farmerId]);

  const handleAddToCart = async (productId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      setFeedback({ type: 'error', text: 'Only customer accounts can add items to cart.' });
      return;
    }
    try {
      setAddingId(productId);
      setFeedback({ type: '', text: '' });
      await cartAPI.addItem({ productId, quantity: 1 });
      await refreshCartCount(user);
      setFeedback({ type: 'success', text: 'Product added to cart!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not add item to cart'
      });
    } finally {
      setAddingId(null);
    }
  };

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" />
        <p>Loading farm storefront...</p>
      </div>
    );
  }

  if (error || !farmer) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Farmer storefront not found'}</div>
        <Link to="/products" className="btn btn-outline">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="container section">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/products" className="btn btn-secondary btn-sm">
          ← Back to Marketplace
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '1.75rem' }}>
        <div className="section-header" style={{ marginBottom: '0.75rem' }}>
          <div>
            <span className="section-eyebrow">Verified Farm Storefront</span>
            <h1 className="section-title">{farmer.farmName || farmer.name}</h1>
            <p className="section-subtitle">
              Grower: <strong>{farmer.name}</strong>
              {farmer.locationLabel ? ` • 📍 ${farmer.locationLabel}` : ''}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="status-badge status-approved">Verified Farmer</span>
            <div style={{ marginTop: '0.45rem', fontWeight: 700, color: 'var(--forest-800)' }}>
              {reviews.length > 0
                ? `★ ${averageRating} / 5 (${reviews.length} reviews)`
                : 'New Verified Farm'}
            </div>
          </div>
        </div>

        {farmer.bio && <p style={{ marginBottom: '0.85rem' }}>{farmer.bio}</p>}

        <div className="form-grid-2" style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
          {farmer.district && (
            <div>
              <strong>District:</strong> {farmer.district}
            </div>
          )}
          {farmer.village && (
            <div>
              <strong>Village / Locality:</strong> {farmer.village}
            </div>
          )}
          {farmer.phone && (
            <div>
              <strong>Contact:</strong> {farmer.phone}
            </div>
          )}
          <div>
            <strong>Active Listings:</strong> {products.length} produce item
            {products.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="section-header">
        <h2 className="section-title">Fresh Produce From This Farm</h2>
      </div>

      {products.length === 0 ? (
        <div className="empty-state">
          <h3>No active produce listed right now</h3>
          <p>Check back soon for fresh harvests from {farmer.farmName || farmer.name}.</p>
        </div>
      ) : (
        <div className="products-grid" style={{ marginBottom: '2rem' }}>
          {products.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onAddToCart={handleAddToCart}
              addingId={addingId}
            />
          ))}
        </div>
      )}

      <div className="card">
        <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem' }}>
          Customer Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-muted">No reviews recorded for this farm&apos;s products yet.</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev._id} className="review-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <div>
                  <strong>{rev.customer?.name || 'Customer'}</strong>{' '}
                  {rev.product?.name && (
                    <span className="text-muted" style={{ fontSize: '0.86rem' }}>
                      on {rev.product.name}
                    </span>
                  )}
                </div>
                <span style={{ color: 'var(--warning)', fontWeight: 700 }}>
                  {'★'.repeat(rev.rating)}
                  {'☆'.repeat(5 - rev.rating)} ({rev.rating}/5)
                </span>
              </div>
              <p>{rev.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default FarmerPublicProfile;
