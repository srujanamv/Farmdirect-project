import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productAPI } from '../services/api';
import { formatINR } from '../utils/currency';
import useDocumentTitle from '../hooks/useDocumentTitle';

const getLocationText = (farmer) => {
  if (!farmer) return 'India';
  if (farmer.village && farmer.district) return `${farmer.village}, ${farmer.district}`;
  if (farmer.district) return farmer.district;
  return farmer.address || 'Local Farm';
};

const ComparePrices = () => {
  useDocumentTitle('Compare Farm Prices');
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('All');
  const [locations, setLocations] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchComparisons = async (qVal = search, locVal = location) => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (qVal.trim()) params.q = qVal.trim();
      if (locVal && locVal !== 'All') params.location = locVal;

      const [compareRes, prodRes] = await Promise.all([
        productAPI.compare(params),
        productAPI.getAll()
      ]);
      setGroups(compareRes.data.groups || []);
      setLocations(prodRes.data.locations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load price comparisons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComparisons('', 'All');
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchComparisons(search, location);
  };

  const handleReset = () => {
    setSearch('');
    setLocation('All');
    fetchComparisons('', 'All');
  };

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <span className="section-eyebrow">Smart Price Insights</span>
          <h1 className="section-title">Compare Farm-Gate Prices</h1>
          <p className="section-subtitle">
            Compare live INR prices, harvest dates, locations, and available stock across verified
            farmers offering the same crop.
          </p>
        </div>
        <Link to="/products" className="btn btn-outline btn-sm">
          ← Back to Marketplace
        </Link>
      </div>

      <form className="filter-bar" onSubmit={handleSubmit}>
        <input
          type="text"
          className="form-control filter-search"
          placeholder="Search crop name to compare (e.g., Tomatoes, Basmati Rice)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-control"
          style={{ maxWidth: '240px' }}
          value={location}
          onChange={(e) => {
            const nextLoc = e.target.value;
            setLocation(nextLoc);
            fetchComparisons(search, nextLoc);
          }}
        >
          <option value="All">All Districts / Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary btn-sm">
          Compare
        </button>
        {(search || location !== 'All') && (
          <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
            Reset
          </button>
        )}
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="page-center">
          <div className="spinner" />
          <p>Comparing farm-gate offers...</p>
        </div>
      ) : groups.length === 0 ? (
        <div className="empty-state">
          <h3>No multi-farmer comparisons found</h3>
          <p>
            When two or more approved farmers list the same crop, or when you search for a specific
            produce name, side-by-side INR price comparisons appear here.
          </p>
          <Link to="/products" className="btn btn-primary btn-sm">
            Browse All Produce
          </Link>
        </div>
      ) : (
        groups.map((group) => (
          <div key={group.normalizedName} className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="section-header" style={{ marginBottom: '1rem' }}>
              <div>
                <h2 style={{ color: 'var(--forest-900)', textTransform: 'capitalize' }}>
                  {group.cropName}
                </h2>
                <p className="section-subtitle" style={{ fontSize: '0.88rem' }}>
                  Price range: {formatINR(group.lowestPrice)} – {formatINR(group.highestPrice)}
                </p>
              </div>
              <span className="status-badge status-approved">
                {group.offersCount} Farmer{group.offersCount > 1 ? 's' : ''} Offering
              </span>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Farmer / Farm</th>
                    <th>Location</th>
                    <th>Harvest Date</th>
                    <th>Available Stock</th>
                    <th>Unit Price (INR)</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {group.offers.map((offer, idx) => (
                    <tr key={offer._id}>
                      <td>
                        <Link
                          to={`/farmers/${offer.farmer?._id}`}
                          style={{ fontWeight: 700, color: 'var(--forest-800)' }}
                        >
                          {offer.farmer?.farmName || offer.farmer?.name || 'Local Farm'}
                        </Link>
                        <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                          {offer.farmer?.name}
                        </div>
                      </td>
                      <td>{getLocationText(offer.farmer)}</td>
                      <td>
                        {offer.harvestDate
                          ? new Date(offer.harvestDate).toLocaleDateString('en-IN')
                          : 'Fresh'}
                      </td>
                      <td>
                        {offer.quantity} {offer.unit || 'kg'}
                      </td>
                      <td>
                        <strong style={{ color: 'var(--forest-700)' }}>
                          {formatINR(offer.price)}
                        </strong>{' '}
                        / {offer.unit || 'kg'}
                        {idx === 0 && (
                          <span
                            className="status-badge status-approved"
                            style={{ marginLeft: '0.5rem' }}
                          >
                            Lowest Price
                          </span>
                        )}
                      </td>
                      <td>
                        <Link to={`/products/${offer._id}`} className="btn btn-primary btn-sm">
                          View &amp; Buy
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default ComparePrices;
