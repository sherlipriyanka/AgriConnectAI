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

export default function Wallet(props) {
  const user = getUser(props.user);

  const [wallet, setWallet] = useState({ balance: 0, txns: [] });
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('UPI');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!user?.mobile) return;
    try {
      const res = await fetch(`${API}/wallet/${user.mobile}`);
      const w = await res.json();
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
    return <p style={{ padding: 24 }}>Please log in to see your wallet.</p>;
  }

  const addFunds = async (e) => {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value < 100) {
      setMessage('Minimum amount is ₹100.');
      return;
    }
    const res = await fetch(`${API}/wallet/${user.mobile}/add-funds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: value, method }),
    });
    const data = await res.json();
    if (res.ok) {
      setAmount('');
      setMessage(`₹${value} added through ${method}. This is a sandbox, so no real money moves.`);
      load();
    } else {
      setMessage(data.error || 'Could not add funds.');
    }
  };

  const box = { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff' };
  const input = { padding: '8px 10px', border: '1px solid #ccc', borderRadius: 6, fontSize: 16 };
  const btn = { padding: '8px 14px', border: 'none', borderRadius: 6, background: '#2e7d32', color: '#fff', cursor: 'pointer', fontSize: 15 };

  return (
    <div style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>Wallet</h1>
      <p style={{ marginTop: 0, color: '#555' }}>{user.name} ({user.role})</p>

      <div style={{ ...box, marginBottom: 20 }}>
        <div style={{ color: '#555' }}>Available balance</div>
        <h2 style={{ margin: 0, fontSize: 36 }}>₹{wallet.balance.toLocaleString('en-IN')}</h2>
      </div>

      {message && <p style={{ background: '#fff8e1', padding: 10, borderRadius: 6 }}>{message}</p>}

      <form onSubmit={addFunds} style={{ ...box, display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        <input
          style={input}
          type="number"
          placeholder="Amount (min ₹100)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select style={input} value={method} onChange={(e) => setMethod(e.target.value)}>
          <option>UPI</option>
          <option>Card</option>
          <option>Net banking</option>
        </select>
        <button type="submit" style={btn}>Add funds</button>
      </form>

      <h2>Transactions</h2>
      {wallet.txns.length === 0 && <p>No transactions yet.</p>}
      {wallet.txns.map((t) => (
        <div
          key={t.id}
          style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid #eee' }}
        >
          <div>
            <div>{t.note}</div>
            <div style={{ fontSize: 13, color: '#777' }}>{t.time}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong style={{ color: t.type === 'credit' ? '#2e7d32' : '#b00020' }}>
              {t.type === 'credit' ? '+' : '-'}₹{Number(t.amount).toLocaleString('en-IN')}
            </strong>
            <div style={{ fontSize: 13, color: '#777' }}>Balance: ₹{Number(t.balance).toLocaleString('en-IN')}</div>
          </div>
        </div>
      ))}
    </div>
  );
}