import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { cartAPI, productAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import useDocumentTitle from '../hooks/useDocumentTitle';

const CATEGORY_OPTIONS = [
  'All',
  'Vegetables',
  'Fruits',
  'Grains',
  'Dairy',
  'Spices',
  'Organic',
  'Honey & Preserves',
  'Other'
];

const Products = () => {
  useDocumentTitle('Marketplace');
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [location, setLocation] = useState(searchParams.get('location') || 'All');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  const [locations, setLocations] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [addingId, setAddingId] = useState(null);

  const fetchProducts = async (overrides = {}) => {
    const s = overrides.search !== undefined ? overrides.search : search;
    const cat = overrides.category !== undefined ? overrides.category : category;
    const loc = overrides.location !== undefined ? overrides.location : location;
    const minP = overrides.minPrice !== undefined ? overrides.minPrice : minPrice;
    const maxP = overrides.maxPrice !== undefined ? overrides.maxPrice : maxPrice;
    const sortVal = overrides.sort !== undefined ? overrides.sort : sort;

    try {
      setLoading(true);
      setError('');
      const params = {};
      if (s.trim()) params.search = s.trim();
      if (cat && cat !== 'All') params.category = cat;
      if (loc && loc !== 'All') params.location = loc;
      if (minP !== '') params.minPrice = minP;
      if (maxP !== '') params.maxPrice = maxP;
      if (sortVal) params.sort = sortVal;

      const { data } = await productAPI.getAll(params);
      setProducts(data.products || []);
      if (Array.isArray(data.locations)) {
        setLocations(data.locations);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [category, location, sort]);

  const syncUrlParams = (next = {}) => {
    const s = next.search !== undefined ? next.search : search;
    const cat = next.category !== undefined ? next.category : category;
    const loc = next.location !== undefined ? next.location : location;
    const minP = next.minPrice !== undefined ? next.minPrice : minPrice;
    const maxP = next.maxPrice !== undefined ? next.maxPrice : maxPrice;
    const sortVal = next.sort !== undefined ? next.sort : sort;

    const nextParams = {};
    if (s.trim()) nextParams.search = s.trim();
    if (cat !== 'All') nextParams.category = cat;
    if (loc !== 'All') nextParams.location = loc;
    if (minP !== '') nextParams.minPrice = minP;
    if (maxP !== '') nextParams.maxPrice = maxP;
    if (sortVal && sortVal !== 'newest') nextParams.sort = sortVal;
    setSearchParams(nextParams);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    syncUrlParams();
    fetchProducts();
  };

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    syncUrlParams({ category: cat });
  };

  const handleLocationChange = (loc) => {
    setLocation(loc);
    syncUrlParams({ location: loc });
  };

  const handleSortChange = (nextSort) => {
    setSort(nextSort);
    syncUrlParams({ sort: nextSort });
  };

  const handleReset = () => {
    setSearch('');
    setCategory('All');
    setLocation('All');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setSearchParams({});
    fetchProducts({
      search: '',
      category: 'All',
      location: 'All',
      minPrice: '',
      maxPrice: '',
      sort: 'newest'
    });
  };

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

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <span className="section-eyebrow">Direct From Farms</span>
          <h1 className="section-title">Agricultural Marketplace</h1>
          <p className="section-subtitle">
            Select your district, filter by price in ₹ INR, check harvest dates, and order fresh
            produce directly from farmers.
          </p>
        </div>
        <Link to="/compare" className="btn btn-outline btn-sm">
          📊 Compare Farm Prices
        </Link>
      </div>

      <form className="card" style={{ marginBottom: '1.25rem', padding: '1.1rem' }} onSubmit={handleSearchSubmit}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '0.75rem',
            alignItems: 'end'
          }}
        >
          <div className="form-group">
            <label htmlFor="mkt-search">Search Produce or District</label>
            <input
              id="mkt-search"
              type="text"
              className="form-control"
              placeholder="Tomatoes, Mangoes, Pune..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="mkt-location">Select Location / District</label>
            <select
              id="mkt-location"
              className="form-control"
              value={location}
              onChange={(e) => handleLocationChange(e.target.value)}
            >
              <option value="All">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="mkt-min">Min Price (₹)</label>
            <input
              id="mkt-min"
              type="number"
              min="0"
              className="form-control"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="mkt-max">Max Price (₹)</label>
            <input
              id="mkt-max"
              type="number"
              min="0"
              className="form-control"
              placeholder="500"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="mkt-sort">Sort By</label>
            <select
              id="mkt-sort"
              className="form-control"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
            >
              <option value="newest">Newest Listed</option>
              <option value="harvest">Freshest Harvest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
              Apply
            </button>
            {(search || category !== 'All' || location !== 'All' || minPrice || maxPrice || sort !== 'newest') && (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
                Reset
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="category-pills" style={{ marginBottom: '1.5rem' }}>
        {CATEGORY_OPTIONS.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-btn ${category === cat ? 'active' : ''}`}
            onClick={() => handleCategoryChange(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="page-center">
          <div className="spinner" />
          <p>Loading agricultural products...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <h3>No matching products found</h3>
          <p>Try clearing your location/price filters or selecting another produce category.</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
            Show All Products
          </button>
        </div>
      ) : (
        <div className="products-grid">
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
    </div>
  );
};

export default Products;
