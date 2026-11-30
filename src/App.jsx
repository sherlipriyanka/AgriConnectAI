import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import FarmerDashboard from './pages/FarmerDashboard'
import BuyerDashboard from './pages/BuyerDashboard'
import Wallet from './pages/Wallet'
import Store from './pages/Store'
import Marketplace from './pages/Marketplace'
import MarketInsights from './pages/MarketInsights'
import Admin from './pages/Admin'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/farmer" element={<FarmerDashboard />} />
          <Route path="/buyer" element={<BuyerDashboard />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/store" element={<Store />} />
          <Route path="/market" element={<Marketplace key="market" mode="market" />} />
          <Route path="/bidding" element={<Marketplace key="bidding" mode="bidding" />} />
          <Route path="/insights" element={<MarketInsights />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}