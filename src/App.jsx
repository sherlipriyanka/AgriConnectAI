import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import FarmerDashboard from './pages/FarmerDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import Wallet from './pages/Wallet';
import Store from './pages/Store';
import Marketplace from './pages/Marketplace';
import Bidding from './pages/Bidding';
import MarketInsights from './pages/MarketInsights';
import AIAssistant from './pages/AIAssistant';
import Admin from './pages/Admin';
import { getStoredUser, isAuthenticated, isUserSuspended, clearSession } from './api/client';

function ProtectedRoute({ children }) {
  const [authed, setAuthed] = useState(() => {
    const ok = isAuthenticated() && !isUserSuspended(getStoredUser());
    if (!ok) clearSession();
    return ok;
  });

  useEffect(() => {
    const syncAuth = () => {
      const ok = isAuthenticated() && !isUserSuspended(getStoredUser());
      if (!ok) clearSession();
      setAuthed(ok);
    };
    window.addEventListener('storage', syncAuth);
    window.addEventListener('agri-auth-change', syncAuth);
    window.addEventListener('agri-admin-controls-change', syncAuth);
    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('agri-auth-change', syncAuth);
      window.removeEventListener('agri-admin-controls-change', syncAuth);
    };
  }, []);

  if (!authed) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#F8FAF5] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
        <Navbar />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/insights" element={<MarketInsights />} />
            <Route path="/ai-assistant" element={<AIAssistant />} />
            
            {/* Authenticated Portal Routes */}
            <Route
              path="/farmer"
              element={
                <ProtectedRoute>
                  <FarmerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer"
              element={
                <ProtectedRoute>
                  <BuyerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/wallet"
              element={
                <ProtectedRoute>
                  <Wallet />
                </ProtectedRoute>
              }
            />
            <Route
              path="/store"
              element={
                <ProtectedRoute>
                  <Store />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rewards"
              element={
                <ProtectedRoute>
                  <FarmerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/market"
              element={
                <ProtectedRoute>
                  <Marketplace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bidding"
              element={
                <ProtectedRoute>
                  <Bidding />
                </ProtectedRoute>
              }
            />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
