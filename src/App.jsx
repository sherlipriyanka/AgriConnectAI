import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Login from './pages/Login'
import FarmerDashboard from './pages/FarmerDashboard'
import BuyerDashboard from './pages/BuyerDashboard'
import Wallet from './pages/Wallet'

const Page = ({ name }) => <div className="p-6 text-2xl font-bold">{name}</div>

export default function App() {
  return (
    <BrowserRouter>
      <nav className="flex flex-wrap gap-4 bg-green-700 p-4 text-white">
        <Link to="/">Home</Link>
        <Link to="/login">Login</Link>
        <Link to="/farmer">Farmer</Link>
        <Link to="/buyer">Buyer</Link>
        <Link to="/wallet">Wallet</Link>
        <Link to="/market">Marketplace</Link>
        <Link to="/bidding">Live Bidding</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Page name="AgriConnect AI" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/farmer" element={<FarmerDashboard />} />
        <Route path="/buyer" element={<BuyerDashboard />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/market" element={<Page name="Marketplace" />} />
        <Route path="/bidding" element={<Page name="Live Bidding" />} />
      </Routes>
    </BrowserRouter>
  )
}