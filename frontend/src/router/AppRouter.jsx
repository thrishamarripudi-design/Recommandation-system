import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import LoginPage           from '../pages/LoginPage';
import SignupPage          from '../pages/SignupPage';
import HomePage            from '../pages/HomePage';
import ProductListPage     from '../pages/ProductListPage';
import ProductDetailPage   from '../pages/ProductDetailPage';
import ProfilePage         from '../pages/ProfilePage';
import CheckoutPage        from '../pages/CheckoutPage';
import PaymentStatusPage   from '../pages/PaymentStatusPage';
import TransactionHistory  from '../pages/TransactionHistoryPage';
import Navbar              from '../components/Navbar';

function PrivateRoute({ children }) {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? children : <Navigate to="/login" replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/"              element={<HomePage />} />
        <Route path="/login"         element={<LoginPage />} />
        <Route path="/signup"        element={<SignupPage />} />
        <Route path="/products"      element={<ProductListPage />} />
        <Route path="/products/:id"  element={<ProductDetailPage />} />
        <Route path="/checkout"      element={<PrivateRoute><CheckoutPage /></PrivateRoute>} />
        <Route path="/payment-status" element={<PrivateRoute><PaymentStatusPage /></PrivateRoute>} />
        <Route path="/history"       element={<PrivateRoute><TransactionHistory /></PrivateRoute>} />
        <Route path="/profile"       element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
        <Route path="*"              element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
