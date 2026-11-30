import { useEffect, useState } from 'react';

const API = 'http://localhost:4000/api';

export default function MarketInsights() {
  const [listings, setListings] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API}/listings`);
        const data = await res.json();
        setListings(Array.isArray(data) ? data : []);
        setError('');
      } catch (err) {
        console.error(err);
        setError('Could not reach the server. Is node server/index.js running?');
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  const safe = Array.isArray(listings) ? listings : [];

  // Group listings by crop
  const byCrop = {};
  safe.forEach((l) => {
    const key = (l.crop || 'Unknown').trim();
    if (!byCrop[key]) byCrop[key] = { crop: key, count: 0, qty: 0, priceSum: 0, topBid: 0, bids: 0 };
    const g = byCrop[key];
    g.count += 1;
    g.qty += Number(l.quantity) || 0;
    g.priceSum += Number(l.basePrice) || 0;
    (Array.isArray(l.bids) ? l.bids : []).forEach((b) => {
      g.bids += 1;
      g.topBid = Math.max(g.topBid, Number(b.price) || 0);
    });
  });

  const rows = Object.values(byCrop)
    .map((g) => ({ ...g, avgBase: g.count ? Math.round(g.priceSum / g.count) : 0 }))
    .sort((a, b) => b.avgBase - a.avgBase);

  const maxPrice = Math.max(1, ...rows.map((r) => Math.max(r.avgBase, r.topBid)));
  const sold = safe.filter((l) => l.status === 'sold');
  const volumeSold = sold.reduce((sum, l) => sum + (l.acceptedBid?.total || 0), 0);
  const totalBids = rows.reduce((sum, r) => sum + r.bids, 0);

  const box = { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff' };

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>Market insights</h1>
      <p style={{ marginTop: 0, color: '#555' }}>Prices and demand, calculated from live listings.</p>
      {error && <p style={{ color: '#b00020' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={box}><div style={{ color: '#555' }}>Total listings</div><h2 style={{ margin: 0 }}>{safe.length}</h2></div>
        <div style={box}><div style={{ color: '#555' }}>Crops sold</div><h2 style={{ margin: 0 }}>{sold.length}</h2></div>
        <div style={box}><div style={{ color: '#555' }}>Total bids</div><h2 style={{ margin: 0 }}>{totalBids}</h2></div>
        <div style={box}><div style={{ color: '#555' }}>Trade value</div><h2 style={{ margin: 0 }}>₹{volumeSold.toLocaleString('en-IN')}</h2></div>
      </div>

      <h2>Price by crop (₹ per qtl)</h2>
      {rows.length === 0 && <p>No data yet. Add listings as a farmer to see insights.</p>}

      {rows.map((r) => (
        <div key={r.crop} style={{ ...box, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <strong>{r.crop}</strong>
            <span style={{ color: '#555' }}>
              {r.count} listing{r.count > 1 ? 's' : ''}, {r.qty} qtl, {r.bids} bid{r.bids === 1 ? '' : 's'}
            </span>
          </div>

          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 14 }}>Average base price: ₹{r.avgBase}</div>
            <div style={{ background: '#e8f5e9', borderRadius: 4, height: 12 }}>
              <div style={{ width: `${(r.avgBase / maxPrice) * 100}%`, background: '#2e7d32', height: 12, borderRadius: 4 }} />
            </div>
          </div>

          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 14 }}>Highest bid: {r.topBid ? `₹${r.topBid}` : 'no bids yet'}</div>
            <div style={{ background: '#fff3e0', borderRadius: 4, height: 12 }}>
              <div style={{ width: `${(r.topBid / maxPrice) * 100}%`, background: '#ef6c00', height: 12, borderRadius: 4 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}