import { useCallback, useEffect, useState } from 'react';

const API = 'http://localhost:4000/api';

// Uses the `user` prop if App.jsx passes one, otherwise looks in localStorage
function getUser(propUser) {
  if (propUser) return propUser;
  for (const key of ['user', 'agriconnect_user', 'currentUser', 'agriUser']) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {
      /* ignore */
    }
  }
  return null;
}

export default function BuyerDashboard(props) {
  const user = getUser(props.user);

  const [listings, setListings] = useState([]);
  const [wallet, setWallet] = useState({ balance: 0, txns: [] });
  const [bidInputs, setBidInputs] = useState({});
  const [fundAmount, setFundAmount] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    if (!user?.mobile) return;
    try {
      const [lRes, wRes] = await Promise.all([
        fetch(`${API}/listings`),
        fetch(`${API}/wallet/${user.mobile}`),
      ]);
      const l = await lRes.json();
      const w = await wRes.json();
      setListings(Array.isArray(l) ? l : []);
      setWallet({ balance: w?.balance || 0, txns: Array.isArray(w?.txns) ? w.txns : [] });
    } catch (err) {
      console.error(err);
      setMessage('Could not reach the server. Is node server/index.js running?');
    }
  }, [user?.mobile]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [load]);

  if (!user?.mobile) {
    return <p style={{ padding: 24 }}>Please log in as a buyer to see this page.</p>;
  }

  const safeListings = Array.isArray(listings) ? listings : [];

  const openListings = safeListings.filter(
    (l) => l.status === 'open' && (l.crop || '').toLowerCase().includes(search.toLowerCase())
  );

  const myBidListings = safeListings.filter((l) =>
    (Array.isArray(l.bids) ? l.bids : []).some((b) => b.buyerMobile === user.mobile)
  );

  const placeBid = async (listing) => {
    const price = Number(bidInputs[listing.id]);
    if (!price || price <= 0) {
      setMessage('Enter a valid bid price.');
      return;
    }
    const res = await fetch(`${API}/listings/${listing.id}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ buyerName: user.name, buyerMobile: user.mobile, price }),
    });
    const data = await res.json();
    if (res.ok) {
      setBidInputs({ ...bidInputs, [listing.id]: '' });
      setMessage(`Bid of ₹${price} per qtl placed on ${listing.crop}.`);
      load();
    } else {
      setMessage(data.error || 'Could not place the bid.');
    }
  };

  const addFunds = async (e) => {
    e.preventDefault();
    const amount = Number(fundAmount);
    if (!amount || amount < 100) {
      setMessage('Minimum amount is ₹100.');
      return;
    }
    const res = await fetch(`${API}/wallet/${user.mobile}/add-funds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, method: 'UPI' }),
    });
    const data = await res.json();
    if (res.ok) {
      setFundAmount('');
      setMessage(`₹${amount} added to your wallet.`);
      load();
    } else {
      setMessage(data.error || 'Could not add funds.');
    }
  };

  const bidStatus = (listing) => {
    const mine = (listing.bids || []).filter((b) => b.buyerMobile === user.mobile);
    const best = mine.length ? Math.max(...mine.map((b) => Number(b.price) || 0)) : 0;
    if (listing.status === 'sold') {
      return listing.acceptedBid?.buyerMobile === user.mobile
        ? `You won this at ₹${listing.acceptedBid.price} per qtl (total ₹${listing.acceptedBid.total?.toLocaleString('en-IN')})`
        : 'Sold to another buyer';
    }
    return `Your highest bid: ₹${best} per qtl. Waiting for the farmer.`;
  };

  const box = { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff' };
  const input = { padding: '8px 10px', border: '1px solid #ccc', borderRadius: 6, fontSize: 16 };
  const btn = { padding: '8px 14px', border: 'none', borderRadius: 6, background: '#2e7d32', color: '#fff', cursor: 'pointer', fontSize: 15 };

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>Welcome, {user.name}</h1>
      <p style={{ marginTop: 0, color: '#555' }}>
        Wallet balance: <strong>₹{wallet.balance.toLocaleString('en-IN')}</strong>
      </p>

      {message && (
        <p style={{ background: '#fff8e1', padding: 10, borderRadius: 6 }}>{message}</p>
      )}

      <form onSubmit={addFunds} style={{ ...box, display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        <input
          style={input}
          type="number"
          placeholder="Amount to add (min ₹100)"
          value={fundAmount}
          onChange={(e) => setFundAmount(e.target.value)}
        />
        <button type="submit" style={btn}>Add funds</button>
      </form>

      <h2>Crops open for bidding</h2>
      <input
        style={{ ...input, width: '100%', maxWidth: 400, marginBottom: 16 }}
        placeholder="Search by crop"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {openListings.length === 0 && <p>No open listings right now.</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {openListings.map((l) => {
          const bids = Array.isArray(l.bids) ? l.bids : [];
          const top = bids.length ? Math.max(...bids.map((b) => Number(b.price) || 0)) : null;
          return (
            <div key={l.id} style={box}>
              <h3 style={{ margin: '0 0 6px' }}>{l.crop}</h3>
              <p style={{ margin: '4px 0' }}>
                {l.quantity} qtl from {l.farmerName}
              </p>
              <p style={{ margin: '4px 0' }}>Base price: ₹{l.basePrice} per qtl</p>
              <p style={{ margin: '4px 0' }}>
                {top !== null ? `Highest bid: ₹${top} per qtl` : 'No bids yet'}
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <input
                  style={{ ...input, width: '100%' }}
                  type="number"
                  placeholder="Your price per qtl"
                  value={bidInputs[l.id] || ''}
                  onChange={(e) => setBidInputs({ ...bidInputs, [l.id]: e.target.value })}
                />
                <button style={btn} onClick={() => placeBid(l)}>Bid</button>
              </div>
            </div>
          );
        })}
      </div>

      <h2 style={{ marginTop: 32 }}>Your bids</h2>
      {myBidListings.length === 0 && <p>You haven't placed any bids yet.</p>}
      {myBidListings.map((l) => (
        <div key={l.id} style={{ ...box, marginBottom: 10 }}>
          <strong>{l.crop}</strong> ({l.quantity} qtl from {l.farmerName})
          <div>{bidStatus(l)}</div>
        </div>
      ))}

      <h2 style={{ marginTop: 32 }}>Recent wallet activity</h2>
      {wallet.txns.length === 0 && <p>No transactions yet.</p>}
      {wallet.txns.slice(0, 5).map((t) => (
        <p key={t.id} style={{ margin: '4px 0' }}>
          {t.time}: {t.type === 'credit' ? '+' : '-'}₹{t.amount} ({t.note})
        </p>
      ))}
    </div>
  );
}