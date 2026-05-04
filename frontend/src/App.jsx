import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ChatPage from './pages/ChatPage';
import AdminChatPage from './pages/AdminChatPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import DepositPage from './pages/DepositPage';
import KYCPage from './pages/KYCPage';
import TradePage from './pages/TradePage';
import MarketPage from './pages/MarketPage';
import AdminTradesPage from './pages/AdminTradesPage';
import WithdrawPage from './pages/WithdrawPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

const PrivateRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  return user?.role === 'admin' ? children : <Navigate to="/" replace />;
};

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Routes>
          <Route path="/" element={<PrivateRoute><Layout><DashboardPage /></Layout></PrivateRoute>} />
          <Route path="/chat" element={<PrivateRoute><Layout><ChatPage /></Layout></PrivateRoute>} />
          <Route path="/deposit" element={<PrivateRoute><Layout><DepositPage /></Layout></PrivateRoute>} />
          <Route path="/withdraw" element={<PrivateRoute><Layout><WithdrawPage /></Layout></PrivateRoute>} />
          <Route path="/trade" element={<PrivateRoute><Layout><TradePage /></Layout></PrivateRoute>} />
          <Route path="/kyc" element={<PrivateRoute><Layout><KYCPage /></Layout></PrivateRoute>} />
          <Route path="/market" element={<PrivateRoute><Layout><MarketPage /></Layout></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute><AdminRoute><Layout><AdminDashboardPage /></Layout></AdminRoute></PrivateRoute>} />
          <Route path="/admin/trades" element={<PrivateRoute><AdminRoute><Layout><AdminTradesPage /></Layout></AdminRoute></PrivateRoute>} />
          <Route path="/admin/chat" element={<PrivateRoute><AdminRoute><Layout><AdminChatPage /></Layout></AdminRoute></PrivateRoute>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
