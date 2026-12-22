import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="footer-brand">
            <span>🌿</span>
            <span>
              Farm<strong>Direct</strong>
            </span>
          </div>
          <p className="footer-desc">
            India&apos;s farmer-to-customer agricultural marketplace. Fresh harvest straight from
            verified local growers to your doorstep with transparent INR pricing and zero middlemen.
          </p>
        </div>

        <div>
          <h4>Marketplace</h4>
          <ul className="footer-links">
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/products">Browse Produce</Link>
            </li>
            <li>
              <Link to="/register">Register as Farmer or Customer</Link>
            </li>
            <li>
              <Link to="/login">Sign In</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Contact &amp; Support</h4>
          <ul className="footer-contact">
            <li>Email: support@farmdirect.in</li>
            <li>Helpline: +91 98765 43210</li>
            <li>Hub: Krishi Bhavan Road, AgriTech Park, Bengaluru</li>
            <li>Hours: Mon – Sat, 6:30 AM – 8:00 PM IST</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <p>
            &copy; {new Date().getFullYear()} FarmDirect Marketplace India. Built exclusively on the
            MERN Stack.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
