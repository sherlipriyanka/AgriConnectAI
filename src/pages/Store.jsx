import { useCallback, useEffect, useState } from 'react';

const API = 'http://localhost:4000/api';

const PRODUCTS = [
  { id: 'p1', name: 'Hybrid tomato seeds (100 g)', price: 450 },
  { id: 'p2', name: 'Organic compost (25 kg)', price: 600 },
  { id: 'p3', name: 'Urea fertilizer (50 kg)', price: 300 },
  { id: 'p4', name: 'Neem oil pesticide (1 L)', price: 380 },
  { id: 'p5', name: 'Drip irrigation kit', price: 2200 },
  { id: 'p6', name: 'Hand sprayer (16 L)', price: 1250 },
];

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

export default function Store(props) {
  const user = getUser(props.user);

  const [cart, setCart] = useState({});
  const [points, setPoints] = useState(0);
  const [orders, setOrders] = useState([]);
  const [usePoints, setUsePoints] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!user?.mobile) return;
    try {
      const [pRes, oRes] = await Promise.all([
        fetch(`${API}/points/${user.mobile}`),
        fetch(`${API}/orders/${user.mobile}`),
      ]);
      const p = await pRes.json();
      const o = await oRes.json();
      setPoints(p?.points || 0);
      setOrders(Array.isArray(o) ? o : []);
    } catch (err) {
      console.error(err);
      setMessage('Could not reach the server. Is node server/index.js running?');
    }
  }, [user?.mobile]);

  useEffect(() => {
    load();
  }, [load]);

  if (!user?.mobile) {
    return <p style={{ padding: 24 }}>Please log in to use the store.</p>;
  }

  const change = (id, delta) => {
    const next = Math.max(0, (cart[id] || 0) + delta);
    setCart({ ...cart, [id]: next });
  };

  const items = PRODUCTS.filter((p) => (cart[p.id] || 0) > 0).map((p) => ({
    name: p.name,
    price: p.price,
    qty: cart[p.id],
  }));
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const pointsUsed = usePoints ? Math.min(points, subtotal) : 0;
  const total = subtotal - pointsUsed;

  const checkout = async () => {
    if (items.length === 0) {
      setMessage('Your cart is empty.');
      return;
    }
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: user.mobile, items, subtotal, total, pointsUsed }),
    });
    if (res.ok) {
      setCart({});
      setUsePoints(false);
      setMessage(`Order confirmed. Total ₹${total.toLocaleString('en-IN')}${pointsUsed ? ` after using ${pointsUsed} points` : ''}.`);
      load();
    } else {
      setMessage('Could not place the order.');
    }
  };

  const box = { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff' };
  const btn = { padding: '8px 14px', border: 'none', borderRadius: 6, background: '#2e7d32', color: '#fff', cursor: 'pointer', fontSize: 15 };
  const small = { ...btn, padding: '4px 12px', fontSize: 18 };

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>Farm supplies store</h1>
      <p style={{ marginTop: 0, color: '#555' }}>
        Your reward points: <strong>{points}</strong> (₹1 each at checkout)
      </p>

      {message && <p style={{ background: '#fff8e1', padding: 10, borderRadius: 6 }}>{message}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16 }}>
        {PRODUCTS.map((p) => (
          <div key={p.id} style={box}>
            <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{p.name}</h3>
            <p style={{ margin: '4px 0 12px' }}>₹{p.price.toLocaleString('en-IN')}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button style={small} onClick={() => change(p.id, -1)}>-</button>
              <strong>{cart[p.id] || 0}</strong>
              <button style={small} onClick={() => change(p.id, 1)}>+</button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...box, marginTop: 24 }}>
        <h2 style={{ marginTop: 0 }}>Your cart</h2>
        {items.length === 0 && <p>Nothing added yet.</p>}
        {items.map((i) => (
          <div key={i.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
            <span>{i.name} x {i.qty}</span>
            <span>₹{(i.price * i.qty).toLocaleString('en-IN')}</span>
          </div>
        ))}
        {items.length > 0 && (
          <>
            <label style={{ display: 'block', margin: '12px 0' }}>
              <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} />
              {' '}Use my reward points ({points} available)
            </label>
            <p style={{ margin: '4px 0' }}>Subtotal: ₹{subtotal.toLocaleString('en-IN')}</p>
            {pointsUsed > 0 && <p style={{ margin: '4px 0' }}>Points discount: -₹{pointsUsed}</p>}
            <h3 style={{ margin: '8px 0' }}>Total: ₹{total.toLocaleString('en-IN')}</h3>
            <button style={btn} onClick={checkout}>Place order</button>
          </>
        )}
      </div>

      <h2 style={{ marginTop: 32 }}>Your orders</h2>
      {orders.length === 0 && <p>No orders yet.</p>}
      {orders.map((o) => (
        <div key={o.id} style={{ ...box, marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <strong>{o.status}</strong>
            <span style={{ color: '#777' }}>{o.time}</span>
          </div>
          {(Array.isArray(o.items) ? o.items : []).map((i, idx) => (
            <div key={idx}>{i.name} x {i.qty}</div>
          ))}
          <div style={{ marginTop: 4 }}>Total paid: ₹{Number(o.total || 0).toLocaleString('en-IN')}</div>
        </div>
      ))}
    </div>
  );
}