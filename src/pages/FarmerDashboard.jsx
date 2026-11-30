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

export default function FarmerDashboard(props) {
  const user = getUser(props.user);

  const [listings, setListings] = useState([]);
  const [wallet, setWallet] = useState({ balance: 0, txns: [] });
  const [points, setPoints] = useState(0);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ crop: '', quantity: '', basePrice: '' });

  const load = useCallback(async () => {
    if (!user?.mobile) return;
    try {
      const [lRes, wRes, pRes] = await Promise.all([
        fetch(`${API}/listings`),
        fetch(`${API}/wallet/${user.mobile}`),
        fetch(`${API}/points/${user.mobile}`),
      ]);
      const l = await lRes.json();
      const w = await wRes.json();
      const p = await pRes.json();
      setListings(Array.isArray(l) ? l : []);
      setWallet({ balance: w?.balance || 0, txns: Array.isArray(w?.txns) ? w.txns : [] });
      setPoints(p?.points || 0);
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
    return <p style={{ padding: 24 }}>Please log in as a farmer to see this page.</p>;
  }

  const myListings = (Array.isArray(listings) ? listings : []).filter(
    (l) => l.farmerMobile === user.mobile
  );

  const addListing = async (e) => {
    e.preventDefault();
    if (!form.crop || !form.quantity || !form.basePrice) {
      setMessage('Fill in crop, quantity and base price.');
      return;
    }
    const res = await fetch(`${API}/listings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crop: form.crop,
        quantity: Number(form.quantity),
        basePrice: Number(form.basePrice),
        farmerName: user.name,
        farmerMobile: user.mobile,
      }),
    });
    if (res.ok) {
      setForm({ crop: '', quantity: '', basePrice: '' });
      setMessage('Listing added. You earned 10 points.');
      load();
    } else {
      setMessage('Could not add the listing.');
    }
  };

  const acceptBid = async (listingId, bidId) => {
    const res = await fetch(`${API}/listings/${listingId}/bids/${bidId}/accept`, { method: 'POST' });
    const data = await res.json();
    setMessage(res.ok ? 'Bid accepted. Payment added to your wallet.' : data.error || 'Could not accept the bid.');
    load();
  };

  const removeListing = async (id) => {
    await fetch(`${API}/listings/${id}`, { method: 'DELETE' });
    load();
  };

  const box = { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff' };
  const input = { padding: '8px 10px', border: '1px solid #ccc', borderRadius: 6, fontSize: 16 };
  const btn = { padding: '8px 14px', border: 'none', borderRadius: 6, background: '#2e7d32', color: '#fff', cursor: 'pointer', fontSize: 15 };

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>Welcome, {user.name}</h1>
      <p style={{ marginTop: 0, color: '#555' }}>
        Wallet: <strong>₹{wallet.balance.toLocaleString('en-IN')}</strong> &nbsp;|&nbsp; Reward points:{' '}
        <strong>{points}</strong>
      </p>

      {message && (
        <p style={{ background: '#fff8e1', padding: 10, borderRadius: 6 }}>{message}</p>
      )}

      <form onSubmit={addListing} style={{ ...box, display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        <input
          style={input}
          placeholder="Crop (e.g. Tomato)"
          value={form.crop}
          onChange={(e) => setForm({ ...form, crop: e.target.value })}
        />
        <input
          style={input}
          type="number"
          placeholder="Quantity (qtl)"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
        />
        <input
          style={input}
          type="number"
          placeholder="Base price (₹ per qtl)"
          value={form.basePrice}
          onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
        />
        <button type="submit" style={btn}>Add listing</button>
      </form>

      <h2>Your listings</h2>
      {myListings.length === 0 && <p>You have no listings yet. Add your first crop above.</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {myListings.map((l) => {
          const bids = Array.isArray(l.bids) ? l.bids : [];
          const open = l.status === 'open';
          return (
            <div key={l.id} style={box}>
              <h3 style={{ margin: '0 0 6px' }}>{l.crop}</h3>
              <p style={{ margin: '4px 0' }}>
                {l.quantity} qtl, base ₹{l.basePrice} per qtl
              </p>
              <p style={{ margin: '4px 0', fontWeight: 600, color: open ? '#2e7d32' : '#b00020' }}>
                {open ? 'Open for bidding' : 'Sold'}
              </p>

              {l.acceptedBid && (
                <p style={{ margin: '4px 0' }}>
                  Sold to {l.acceptedBid.buyerName} for ₹{l.acceptedBid.total?.toLocaleString('en-IN')}
                </p>
              )}

              {open && (
                <>
                  <h4 style={{ margin: '12px 0 6px' }}>Bids ({bids.length})</h4>
                  {bids.length === 0 && <p style={{ margin: 0 }}>No bids yet.</p>}
                  {bids.map((b) => (
                    <div
                      key={b.id}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderTop: '1px solid #eee' }}
                    >
                      <span>
                        {b.buyerName}: ₹{b.price} per qtl
                      </span>
                      <button style={btn} onClick={() => acceptBid(l.id, b.id)}>Accept</button>
                    </div>
                  ))}
                  <button
                    style={{ ...btn, background: '#b00020', marginTop: 12 }}
                    onClick={() => removeListing(l.id)}
                  >
                    Remove listing
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>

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