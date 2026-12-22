import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';

const Register = () => {
  useDocumentTitle('Create Account');
  const { register, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'customer',
    phone: '',
    address: '',
    farmName: '',
    district: '',
    village: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Name, email, and password are required.');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const data = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        phone: form.phone.trim(),
        address: form.address.trim(),
        ...(form.role === 'farmer'
          ? {
              farmName: form.farmName.trim(),
              district: form.district.trim(),
              village: form.village.trim()
            }
          : {})
      });

      navigate(getDashboardPath(data.user.role), {
        replace: true,
        state: { welcomeMessage: data.message }
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container auth-container">
      <div className="card auth-card">
        <h1>Create Account</h1>
        <p>Join FarmDirect to buy fresh local produce or sell directly from your farm.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="role">Account Type</label>
            <select
              id="role"
              name="role"
              className="form-control"
              value={form.role}
              onChange={handleChange}
            >
              <option value="customer">Customer (Browse &amp; Buy Produce)</option>
              <option value="farmer">Farmer (Sell Farm Produce)</option>
            </select>
          </div>

          {form.role === 'farmer' && (
            <>
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                Newly registered farmers start with <strong>pending</strong> status and must be
                approved by an administrator before adding products.
              </div>
              <div className="form-group">
                <label htmlFor="farmName">Farm / Storefront Name</label>
                <input
                  id="farmName"
                  name="farmName"
                  type="text"
                  className="form-control"
                  placeholder="Sahyadri Organic Farm"
                  value={form.farmName}
                  onChange={handleChange}
                />
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="district">District</label>
                  <input
                    id="district"
                    name="district"
                    type="text"
                    className="form-control"
                    placeholder="Nashik"
                    value={form.district}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="village">Village / Taluk</label>
                  <input
                    id="village"
                    name="village"
                    type="text"
                    className="form-control"
                    placeholder="Niphad"
                    value={form.village}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="name">Full Name / Farm Name</label>
            <input
              id="name"
              name="name"
              type="text"
              className="form-control"
              placeholder={form.role === 'farmer' ? 'Sahyadri Organic Farm' : 'Aarav Sharma'}
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              className="form-control"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                className="form-control"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="address">Address / Location</label>
              <input
                id="address"
                name="address"
                type="text"
                className="form-control"
                placeholder="Pune, Maharashtra"
                value={form.address}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                className="form-control"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                className="form-control"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p style={{ marginTop: '1.25rem', fontSize: '0.92rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--green-700)', fontWeight: 700 }}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
