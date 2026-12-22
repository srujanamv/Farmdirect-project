import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { cartAPI, productAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FALLBACK_IMAGE, getCategoryFallbackImage } from '../components/ProductCard';
import { formatINR } from '../utils/currency';
import useDocumentTitle from '../hooks/useDocumentTitle';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshCartCount } = useAuth();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [comparisons, setComparisons] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [imgSrc, setImgSrc] = useState(FALLBACK_IMAGE);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [adding, setAdding] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  useDocumentTitle(product ? product.name : 'Product Details');

  const loadProduct = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await productAPI.getById(id);
      setProduct(data.product);
      setImgSrc(data.product.image || getCategoryFallbackImage(data.product.category));
      setReviews(data.reviews || []);
      setComparisons(data.comparisons || []);
      setAverageRating(data.averageRating || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load product details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      setFeedback({ type: 'error', text: 'Only customers can add items to cart.' });
      return;
    }

    try {
      setAdding(true);
      setFeedback({ type: '', text: '' });
      await cartAPI.addItem({ productId: product._id, quantity });
      await refreshCartCount(user);
      setFeedback({
        type: 'success',
        text: `Added ${quantity} ${product.unit || 'kg'} to your cart.`
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to add product to cart'
      });
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a review comment.' });
      return;
    }

    try {
      setReviewing(true);
      setFeedback({ type: '', text: '' });
      await productAPI.addReview(product._id, { rating: Number(rating), comment: comment.trim() });
      setComment('');
      await loadProduct();
      setFeedback({ type: 'success', text: 'Your review has been saved!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not submit review'
      });
    } finally {
      setReviewing(false);
    }
  };

  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" />
        <p>Loading product details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Product not found'}</div>
        <Link to="/products" className="btn btn-outline">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const isOutOfStock = !product.isAvailable || product.quantity <= 0;
  const unit = product.unit || 'kg';

  return (
    <div className="container section">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/products" className="btn btn-secondary btn-sm">
          ← Back to Marketplace
        </Link>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="details-grid">
        <div className="details-image-card">
          <img
            src={imgSrc}
            alt={product.name}
            onError={() => setImgSrc(FALLBACK_IMAGE)}
          />
        </div>

        <div className="card">
          <span className="status-badge status-approved" style={{ marginBottom: '0.65rem' }}>
            {product.category}
          </span>
          <h1 style={{ color: 'var(--forest-900)', marginBottom: '0.4rem' }}>{product.name}</h1>
          <div
            style={{
              fontSize: '1.65rem',
              fontWeight: 800,
              color: 'var(--forest-700)',
              marginBottom: '0.75rem'
            }}
          >
            {formatINR(product.price)}{' '}
            <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              / {unit}
            </span>
          </div>

          <p style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>{product.description}</p>

          <div
            style={{
              background: 'var(--leaf-50)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '0.95rem',
              marginBottom: '1.25rem',
              display: 'grid',
              gap: '0.4rem',
              fontSize: '0.93rem'
            }}
          >
            <div>
              <strong>Availability:</strong>{' '}
              <span className={isOutOfStock ? 'stock-out' : 'stock-in'}>
                {isOutOfStock
                  ? 'Unavailable / Out of Stock'
                  : `${product.quantity} ${unit} available`}
              </span>
            </div>
            <div>
              <strong>Farmer:</strong>{' '}
              {product.farmer?._id ? (
                <Link
                  to={`/farmers/${product.farmer._id}`}
                  style={{ color: 'var(--forest-700)', textDecoration: 'underline' }}
                >
                  {product.farmer.farmName || product.farmer.name}
                </Link>
              ) : (
                'Local Farmer'
              )}
            </div>
            {(product.farmer?.district || product.farmer?.village || product.farmer?.address) && (
              <div>
                <strong>Farm Location:</strong>{' '}
                {[product.farmer.village, product.farmer.district].filter(Boolean).join(', ') ||
                  product.farmer.address}
              </div>
            )}
            {product.harvestDate && (
              <div>
                <strong>Harvest Date:</strong>{' '}
                {new Date(product.harvestDate).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </div>
            )}
            {product.farmer?.phone && (
              <div>
                <strong>Contact Phone:</strong> {product.farmer.phone}
              </div>
            )}
            <div>
              <strong>Customer Rating:</strong>{' '}
              {reviews.length > 0
                ? `${averageRating} / 5 (${reviews.length} review${reviews.length > 1 ? 's' : ''})`
                : 'No reviews yet'}
            </div>
          </div>

          {(!user || user.role === 'customer') && (
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="qty-controls">
                <label htmlFor="qty" style={{ fontWeight: 600 }}>
                  Qty ({unit}):
                </label>
                <input
                  id="qty"
                  type="number"
                  min={1}
                  max={Math.max(1, product.quantity)}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="form-control"
                  style={{ width: '85px' }}
                  disabled={isOutOfStock}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isOutOfStock || adding}
                onClick={handleAddToCart}
              >
                {adding
                  ? 'Adding...'
                  : isOutOfStock
                    ? 'Out of Stock'
                    : `Add to Cart (${formatINR(product.price * quantity)})`}
              </button>
            </div>
          )}
        </div>
      </div>

      {comparisons.length > 1 && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="section-header" style={{ marginBottom: '1rem' }}>
            <div>
              <h2 style={{ color: 'var(--forest-900)', fontSize: '1.3rem' }}>
                Smart Price Comparison ({comparisons.length} Farmers Offering)
              </h2>
              <p className="section-subtitle" style={{ fontSize: '0.88rem' }}>
                Compare INR rates, harvest freshness, and stock across farmers for this crop.
              </p>
            </div>
            <Link to="/compare" className="btn btn-outline btn-sm">
              Full Price Comparison
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Farmer</th>
                  <th>Location</th>
                  <th>Harvest Date</th>
                  <th>Stock</th>
                  <th>Unit Price</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map((offer, idx) => (
                  <tr key={offer._id}>
                    <td>
                      <strong>{offer.farmer?.farmName || offer.farmer?.name}</strong>
                    </td>
                    <td>
                      {[offer.farmer?.village, offer.farmer?.district].filter(Boolean).join(', ') ||
                        offer.farmer?.address ||
                        '-'}
                    </td>
                    <td>
                      {offer.harvestDate
                        ? new Date(offer.harvestDate).toLocaleDateString('en-IN')
                        : 'Fresh'}
                    </td>
                    <td>
                      {offer.quantity} {offer.unit || 'kg'}
                    </td>
                    <td>
                      <strong>{formatINR(offer.price)}</strong> / {offer.unit || 'kg'}
                      {idx === 0 && (
                        <span
                          className="status-badge status-approved"
                          style={{ marginLeft: '0.45rem' }}
                        >
                          Lowest
                        </span>
                      )}
                    </td>
                    <td>
                      {offer._id === product._id ? (
                        <span className="text-muted">Current Listing</span>
                      ) : (
                        <Link to={`/products/${offer._id}`} className="btn btn-primary btn-sm">
                          View Offer
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: '2rem' }}>
        <h2 style={{ color: 'var(--forest-900)', marginBottom: '1rem' }}>
          Customer Reviews ({reviews.length})
        </h2>

        {user && user.role === 'customer' && (
          <form
            className="form-grid"
            onSubmit={handleReviewSubmit}
            style={{
              background: 'var(--leaf-50)',
              padding: '1rem',
              borderRadius: '10px',
              marginBottom: '1.5rem'
            }}
          >
            <h3 style={{ fontSize: '1.05rem', color: 'var(--forest-900)' }}>Write a Review</h3>
            <div className="form-group">
              <label htmlFor="rating">Rating</label>
              <select
                id="rating"
                className="form-control"
                style={{ maxWidth: '220px' }}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                <option value={5}>5 Stars - Excellent</option>
                <option value={4}>4 Stars - Very Good</option>
                <option value={3}>3 Stars - Good</option>
                <option value={2}>2 Stars - Fair</option>
                <option value={1}>1 Star - Poor</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="comment">Comment</label>
              <textarea
                id="comment"
                rows={3}
                className="form-control"
                placeholder="Share how fresh and tasty the produce was..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={reviewing}>
                {reviewing ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-muted">No reviews yet. Be the first customer to review this product!</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev._id} className="review-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <strong>{rev.customer?.name || 'Customer'}</strong>
                <span style={{ color: 'var(--warning)', fontWeight: 700 }}>
                  {'★'.repeat(rev.rating)}
                  {'☆'.repeat(5 - rev.rating)} ({rev.rating}/5)
                </span>
              </div>
              <p>{rev.comment}</p>
              <small className="text-muted">
                {new Date(rev.createdAt).toLocaleDateString('en-IN')}
              </small>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ProductDetails;
