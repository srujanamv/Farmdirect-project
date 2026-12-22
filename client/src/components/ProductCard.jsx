import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/currency';
import fallbackProduce from '../assets/produce_fallback.svg';
import freshProduceImg from '../assets/fresh_produce.png';
import farmDairyImg from '../assets/farm_dairy.png';
import grainsPulsesImg from '../assets/grains_pulses.png';

export const getCategoryFallbackImage = (category) => {
  if (category === 'Dairy') return farmDairyImg;
  if (category === 'Grains' || category === 'Spices') return grainsPulsesImg;
  if (category === 'Vegetables' || category === 'Fruits' || category === 'Organic') {
    return freshProduceImg;
  }
  return fallbackProduce;
};

export const FALLBACK_IMAGE = fallbackProduce;

const ProductCard = ({ product, onAddToCart, addingId }) => {
  const { user } = useAuth();
  const initialImage = product.image || getCategoryFallbackImage(product.category);
  const [imgSrc, setImgSrc] = useState(initialImage);

  const isOutOfStock = !product.isAvailable || product.quantity <= 0;
  const isCustomer = user?.role === 'customer';
  const unit = product.unit || 'kg';
  const locationLabel =
    product.farmer?.village && product.farmer?.district
      ? `${product.farmer.village}, ${product.farmer.district}`
      : product.farmer?.district || product.farmer?.address || '';
  const harvestLabel = product.harvestDate
    ? new Date(product.harvestDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '';

  return (
    <article className="product-card">
      <Link to={`/products/${product._id}`} className="product-image-wrap">
        <img
          src={imgSrc}
          alt={product.name}
          className="product-image"
          onError={() => setImgSrc(fallbackProduce)}
        />
        <span className="category-badge">{product.category}</span>
        {harvestLabel && (
          <span
            className="category-badge"
            style={{ left: 'auto', right: '0.75rem', background: '#e8f5e9', color: '#143d1d' }}
          >
            Harvest: {harvestLabel}
          </span>
        )}
      </Link>

      <div className="product-body">
        <div className="product-header">
          <Link to={`/products/${product._id}`} className="product-title">
            {product.name}
          </Link>
          <span className="product-price">
            {formatINR(product.price)} <small>/ {unit}</small>
          </span>
        </div>

        <p className="product-desc">
          {product.description?.length > 85
            ? `${product.description.slice(0, 85)}...`
            : product.description}
        </p>

        <div className="product-meta">
          <span>
            <strong>Farmer:</strong>{' '}
            {product.farmer?._id ? (
              <Link
                to={`/farmers/${product.farmer._id}`}
                style={{ color: 'var(--forest-700)', textDecoration: 'underline' }}
              >
                {product.farmer.farmName || product.farmer.name}
              </Link>
            ) : (
              'Local Farm'
            )}
          </span>
          {locationLabel && <span className="text-muted">📍 {locationLabel}</span>}
          <span className={isOutOfStock ? 'stock-out' : 'stock-in'}>
            {isOutOfStock ? 'Out of stock' : `${product.quantity} ${unit} available`}
          </span>
        </div>

        <div className="product-actions">
          <Link to={`/products/${product._id}`} className="btn btn-outline btn-sm">
            View Details
          </Link>

          {(!user || isCustomer) && onAddToCart && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isOutOfStock || addingId === product._id}
              onClick={() => onAddToCart(product._id)}
            >
              {addingId === product._id
                ? 'Adding...'
                : isOutOfStock
                  ? 'Unavailable'
                  : 'Add to Cart'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
