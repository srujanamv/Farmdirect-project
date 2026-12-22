import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartAPI, productAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import useDocumentTitle from '../hooks/useDocumentTitle';
import heroFarmImg from '../assets/hero_farm.png';
import freshProduceImg from '../assets/fresh_produce.png';
import farmDairyImg from '../assets/farm_dairy.png';
import grainsPulsesImg from '../assets/grains_pulses.png';

const CATEGORY_CARDS = [
  { name: 'Vegetables', image: freshProduceImg, subtitle: 'Farm-fresh greens & roots' },
  { name: 'Fruits', image: freshProduceImg, subtitle: 'Seasonal orchard harvests' },
  { name: 'Grains', image: grainsPulsesImg, subtitle: 'Millets, wheat & basmati' },
  { name: 'Dairy', image: farmDairyImg, subtitle: 'Pure A2 milk, paneer & ghee' },
  { name: 'Spices', image: grainsPulsesImg, subtitle: 'Sun-dried whole spices' },
  { name: 'Organic', image: freshProduceImg, subtitle: 'Chemical-free natural produce' }
];

const DEMO_TESTIMONIALS = [
  {
    quote:
      'Ordering directly from verified farms around Nashik has transformed our weekly kitchen basket. Vegetables stay crisp for days and farmers receive fair value.',
    author: 'Ananya Deshmukh',
    role: 'Home Chef, Pune'
  },
  {
    quote:
      'Without mandi intermediaries, I list my organic turmeric and jaggery in rupees per kg and manage every customer order right from my dashboard.',
    author: 'Ramesh Gowda',
    role: 'Organic Farmer, Mandya'
  },
  {
    quote:
      'Transparent INR pricing, clear stock units, and Cash on Delivery make FarmDirect effortless for our entire family.',
    author: 'Vikram Nair',
    role: 'Verified Customer, Bengaluru'
  }
];

const Home = () => {
  useDocumentTitle('From Farm to Your Table, Directly.');
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [platformStats, setPlatformStats] = useState({
    verifiedFarmers: 0,
    activeProducts: 0,
    fulfilledOrders: 0,
    districtsCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [addingId, setAddingId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [prodRes, statsRes] = await Promise.all([
          productAPI.getAll(),
          productAPI.getStats()
        ]);
        setProducts((prodRes.data.products || []).slice(0, 6));
        setLocations(prodRes.data.locations || []);
        if (statsRes.data.stats) setPlatformStats(statsRes.data.stats);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    if (selectedLocation !== 'All') params.set('location', selectedLocation);
    const qs = params.toString();
    navigate(qs ? `/products?${qs}` : '/products');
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
      setFeedback({ type: 'success', text: 'Product added to your shopping cart!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to add product to cart'
      });
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div>
      {/* 2 & 3 & 4. Hero Section */}
      <section className="hero" style={{ backgroundImage: `url(${heroFarmImg})` }}>
        <div className="container hero-inner hero-grid">
          <div>
            <span className="hero-badge">🌾 Direct Indian Farmer-to-Customer Marketplace</span>
            <h1>From Farm to Your Table, Directly.</h1>
            <p>
              Buy farm-fresh vegetables, orchard fruits, native grains, and pure dairy directly from
              verified Indian farmers. Fair INR pricing for growers, peak freshness for your family,
              and zero middlemen.
            </p>
            <div className="hero-actions">
              <Link to="/products" className="btn btn-primary btn-lg">
                Explore Fresh Produce
              </Link>
              {!user ? (
                <Link to="/register" className="btn btn-outline btn-lg">
                  Join as Farmer or Customer
                </Link>
              ) : (
                <Link
                  to={
                    user.role === 'admin'
                      ? '/admin/dashboard'
                      : user.role === 'farmer'
                        ? '/farmer/dashboard'
                        : '/customer/dashboard'
                  }
                  className="btn btn-outline btn-lg"
                >
                  Open My Dashboard
                </Link>
              )}
            </div>

            <div className="hero-metrics">
              <div className="hero-metric">
                <strong>{platformStats.verifiedFarmers}</strong>
                <span>Verified Farmers</span>
              </div>
              <div className="hero-metric">
                <strong>{platformStats.activeProducts}</strong>
                <span>Active Farm Listings</span>
              </div>
              <div className="hero-metric">
                <strong>{platformStats.fulfilledOrders}</strong>
                <span>Orders Placed</span>
              </div>
              <div className="hero-metric">
                <strong>{platformStats.districtsCount}</strong>
                <span>Districts Covered</span>
              </div>
            </div>
          </div>

          <div className="hero-card">
            <h3>Direct Agricultural Supply Chain</h3>
            <ul className="hero-highlights">
              <li>
                <span>🌱</span>
                <span>
                  <strong>Verified Local Farmers:</strong> Every farmer registration undergoes
                  platform admin approval before publishing produce.
                </span>
              </li>
              <li>
                <span>🚜</span>
                <span>
                  <strong>Transparent Farm Origin:</strong> See exact farm location, grower contact,
                  stock units (kg, litre, piece), and genuine buyer reviews.
                </span>
              </li>
              <li>
                <span>🧺</span>
                <span>
                  <strong>Doorstep Cash on Delivery:</strong> Order from multiple farms in a single
                  cart and track live fulfilment updates.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 5. Search Products Section */}
      <div className="container">
        <div className="home-search-box">
          <form
            className="home-search-form"
            style={{ gridTemplateColumns: '1.3fr 0.8fr 0.8fr auto' }}
            onSubmit={handleSearchSubmit}
          >
            <input
              type="text"
              className="form-control"
              placeholder="Search produce or district (e.g., Tomatoes, Nashik, A2 Ghee)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className="form-control"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
            >
              <option value="All">All Locations / Districts</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            <select
              className="form-control"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Vegetables">Vegetables</option>
              <option value="Fruits">Fruits</option>
              <option value="Grains">Grains</option>
              <option value="Dairy">Dairy</option>
              <option value="Spices">Spices</option>
              <option value="Organic">Organic</option>
              <option value="Honey & Preserves">Honey &amp; Preserves</option>
              <option value="Other">Other</option>
            </select>
            <button type="submit" className="btn btn-primary">
              Search Produce
            </button>
          </form>
        </div>
      </div>

      {/* 6. Explore Categories */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Categories</span>
              <h2 className="section-title">Explore Agricultural Categories</h2>
              <p className="section-subtitle">
                Discover seasonal harvests sourced straight from regional farms.
              </p>
            </div>
            <Link to="/products" className="btn btn-outline btn-sm">
              All Categories →
            </Link>
          </div>

          <div className="category-grid">
            {CATEGORY_CARDS.map((cat) => (
              <Link
                key={cat.name}
                to={`/products?category=${encodeURIComponent(cat.name)}`}
                className="category-card"
              >
                <img src={cat.image} alt={cat.name} className="category-thumb" />
                <div className="category-card-body">
                  <div>
                    <div className="category-card-title">{cat.name}</div>
                    <small className="text-muted">{cat.subtitle}</small>
                  </div>
                  <span className="category-arrow">→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Featured Agricultural Products */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Harvest Picks</span>
              <h2 className="section-title">Featured Agricultural Products</h2>
              <p className="section-subtitle">
                Fresh produce available right now from approved FarmDirect growers.
              </p>
            </div>
            <Link to="/products" className="btn btn-outline btn-sm">
              View Full Marketplace
            </Link>
          </div>

          {feedback.text && (
            <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {feedback.text}
            </div>
          )}

          {loading ? (
            <div className="page-center">
              <div className="spinner" />
              <p>Loading fresh farm produce...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <h3>Fresh harvests are being listed</h3>
              <p>
                Approved farmers can publish produce listings in seconds from their Farmer
                Dashboard.
              </p>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register as a Farmer
              </Link>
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
      </section>

      {/* 8. How FarmDirect Works */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Simple Workflow</span>
              <h2 className="section-title">How FarmDirect Works</h2>
              <p className="section-subtitle">
                Four transparent steps from farm harvest to household kitchen.
              </p>
            </div>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <span className="step-num">1</span>
              <h3>Farmer Verification</h3>
              <p>
                Farmers register with farm details and receive administrator approval to ensure
                authentic, trusted produce listings.
              </p>
            </div>
            <div className="feature-card">
              <span className="step-num">2</span>
              <h3>Direct Harvest Listing</h3>
              <p>
                Approved farmers publish produce with clear ₹ INR prices, units (kg, litre, piece),
                and live stock counts.
              </p>
            </div>
            <div className="feature-card">
              <span className="step-num">3</span>
              <h3>Cart &amp; Checkout</h3>
              <p>
                Customers search, filter by category, add produce from multiple farms, and place
                orders via Cash on Delivery.
              </p>
            </div>
            <div className="feature-card">
              <span className="step-num">4</span>
              <h3>Direct Fulfilment</h3>
              <p>
                Farmers receive orders instantly, update status from Confirmed to Delivered, and
                customers leave verified reviews.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9 & 10. Benefits for Farmers & Customers */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Built For Everyone</span>
              <h2 className="section-title">Empowering Farmers &amp; Delighting Customers</h2>
            </div>
          </div>

          <div className="benefits-grid">
            <div className="benefit-panel farmer-panel">
              <h3>Benefits for Farmers</h3>
              <p className="text-muted">
                Take control of your harvest pricing, inventory, and direct customer relationships.
              </p>
              <ul className="benefit-list">
                <li>
                  <span className="check-dot">✓</span>
                  <span>Earn higher margins by selling directly without mandi intermediaries.</span>
                </li>
                <li>
                  <span className="check-dot">✓</span>
                  <span>Manage listings, stock quantities, units, and INR pricing anytime.</span>
                </li>
                <li>
                  <span className="check-dot">✓</span>
                  <span>Track incoming orders and total INR sales revenue in real time.</span>
                </li>
                <li>
                  <span className="check-dot">✓</span>
                  <span>Build lasting trust through customer ratings and farm profiles.</span>
                </li>
              </ul>
            </div>

            <div className="benefit-panel customer-panel">
              <h3>Benefits for Customers</h3>
              <p className="text-muted">
                Get fresher, traceable agricultural goods at honest farm-gate prices.
              </p>
              <ul className="benefit-list">
                <li>
                  <span className="check-dot">✓</span>
                  <span>Shop freshly harvested produce directly from verified local growers.</span>
                </li>
                <li>
                  <span className="check-dot">✓</span>
                  <span>Clear Indian Rupee pricing per kg, gram, litre, or piece.</span>
                </li>
                <li>
                  <span className="check-dot">✓</span>
                  <span>Know the exact farmer, farm location, and community review score.</span>
                </li>
                <li>
                  <span className="check-dot">✓</span>
                  <span>Convenient Cash on Delivery and live order tracking from farm to door.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Why Choose FarmDirect */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Our Advantage</span>
              <h2 className="section-title">Why Choose FarmDirect</h2>
            </div>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🛡️</div>
              <h3>Admin-Vetted Growers</h3>
              <p>
                Role-based platform moderation ensures only approved, active farmers can publish
                listings.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🥬</div>
              <h3>Peak Harvest Freshness</h3>
              <p>
                Produce moves directly from farm to customer without multi-layer cold-storage delays.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">₹</div>
              <h3>100% Transparent INR</h3>
              <p>
                Standardized Indian Rupee formatting and clear unit measurements on every listing.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⭐</div>
              <h3>Community Accountability</h3>
              <p>
                Verified customer reviews help great farms stand out and keep quality consistently
                high.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 12. Testimonials (Clearly Identified Demo Content) */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Community Voices</span>
              <h2 className="section-title">What Farmers &amp; Families Say</h2>
              <p className="section-subtitle">
                Sample testimonials illustrating the FarmDirect marketplace experience (Demo
                Content).
              </p>
            </div>
          </div>

          <div className="features-grid">
            {DEMO_TESTIMONIALS.map((item) => (
              <article key={item.author} className="testimonial-card">
                <span className="demo-tag">Demo Testimonial</span>
                <p className="testimonial-quote">&ldquo;{item.quote}&rdquo;</p>
                <div className="testimonial-author">
                  <strong>{item.author}</strong>
                  <span>{item.role}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Call-To-Action Section */}
      <section className="section">
        <div className="container">
          <div className="cta-banner">
            <div>
              <h2>Ready to Experience Direct Farm-to-Table Commerce?</h2>
              <p>
                Start browsing fresh local harvests in Indian Rupees today, or register your farm to
                reach customers directly across your community.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <Link
                to="/products"
                className="btn btn-lg"
                style={{ background: '#ffffff', color: '#143d1d' }}
              >
                Shop Produce Now
              </Link>
              {!user && (
                <Link
                  to="/register"
                  className="btn btn-outline btn-lg"
                  style={{
                    background: 'transparent',
                    color: '#ffffff',
                    borderColor: 'rgba(255,255,255,0.7)'
                  }}
                >
                  Create Free Account
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
