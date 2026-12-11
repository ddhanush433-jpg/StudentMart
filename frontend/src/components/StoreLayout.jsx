import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

const StoreLayout = () => (
  <div className="store-shell">
    <Navbar />
    <main className="store-main">
      <Outlet />
    </main>
    <Footer />
  </div>
);

export default StoreLayout;
