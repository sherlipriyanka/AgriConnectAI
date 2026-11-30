import { useCallback, useEffect, useState } from 'react';

const API = 'http://localhost:4000/api';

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

export default function Marketplace(props) {
  const user = getUser(props.user);
  const isBuyer = user?.role === 'buyer';

  const [listings, setListings] = useState([]);
  const [bidInputs, setBidInputs] = useState({});
  const [filter, setFilter] = useState('open');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API}/listings`);
      const data = await res.json();
      setListings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setMessage('Could not reach the server. Is node server/index.js running?');
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, [load]);

  const visible = (Array.isArray(listings) ? listings : []).filter((l) => {
    const matchStatus = filter === 'all' || l.status === filter;
    const matchSearch = (l.crop || '').toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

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

  const box = { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff' };
  const input = { padding: '8px 10px', border: '1px solid #ccc', borderRadius: 6, fontSize: 16 };
  const btn = { padding: '8px 14px', border: 'none', borderRadius: 6, background: '#2e7d32', color: '#fff', cursor: 'pointer', fontSize: 15 };
  const tab = (active) => ({
    ...btn,
    background: active ? '#2e7d32' : '#e8f5e9',
    color: active ? '#fff' : '#2e7d32',
  });

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>Marketplace and live bidding</h1>
      <p style={{ marginTop: 0, color: '#555' }}>
        {isBuyer
          ? 'Place bids on any open crop. Prices update live.'
          : 'Log in as a buyer to place bids. You can browse as anyone.'}
      </p>

      {message && <p style={{ background: '#fff8e1', padding: 10, borderRadius: 6 }}>{message}</p>}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button style={tab(filter === 'open')} onClick={() => setFilter('open')}>Open</button>
        <button style={tab(filter === 'sold')} onClick={() => setFilter('sold')}>Sold</button>
        <button style={tab(filter === 'all')} onClick={() => setFilter('all')}>All</button>
        <input
          style={{ ...input, flex: 1, minWidth: 200 }}
          placeholder="Search by crop"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {visible.length === 0 && <p>No listings match.</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 16 }}>
        {visible.map((l) => {
          const bids = Array.isArray(l.bids) ? l.bids : [];
          const sorted = [...bids].sort((a, b) => Number(b.price) - Number(a.price));
          const open = l.status === 'open';
          return (
            <div key={l.id} style={{ ...box, opacity: open ? 1 : 0.75 }}>
              <h3 style={{ margin: '0 0 6px' }}>{l.crop}</h3>
              <p style={{ margin: '4px 0' }}>{l.quantity} qtl from {l.farmerName}</p>
              <p style={{ margin: '4px 0' }}>Base price: ₹{l.basePrice} per qtl</p>
              <p style={{ margin: '4px 0', fontWeight: 600, color: open ? '#2e7d32' : '#b00020' }}>
                {open ? 'Open for bidding' : `Sold to ${l.acceptedBid?.buyerName || 'a buyer'}`}
              </p>

              <h4 style={{ margin: '10px 0 4px' }}>Bids ({bids.length})</h4>
              {sorted.length === 0 && <p style={{ margin: 0 }}>No bids yet.</p>}
              {sorted.slice(0, 3).map((b, i) => (
                <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                  <span>{i === 0 ? 'Top: ' : ''}{b.buyerName}</span>
                  <strong>₹{b.price}</strong>
                </div>
              ))}

              {open && isBuyer && (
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
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}