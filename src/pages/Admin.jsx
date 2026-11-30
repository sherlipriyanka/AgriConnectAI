import { useCallback, useEffect, useState } from 'react';

const API = 'http://localhost:4000/api';
const toUserList = (u) => {
  if (Array.isArray(u)) return u;
  if (u && Array.isArray(u.users)) return u.users;
  const out = [];
  if (u && typeof u === 'object') {
    for (const [key, val] of Object.entries(u)) {
      if (Array.isArray(val)) {
        val.forEach((x) => out.push({ role: key.replace(/s$/, ''), ...x }));
      } else if (val && typeof val === 'object') {
        if ('name' in val || 'mobile' in val) {
          out.push({ mobile: key, ...val });
        } else {
          Object.entries(val).forEach(([m, x]) =>
            out.push({ mobile: m, role: key.replace(/s$/, ''), ...x })
          );
        }
      }
    }
  }
  return out;
};

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [wallets, setWallets] = useState({});
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const [uRes, lRes, wRes] = await Promise.all([
        fetch(`${API}/users`),
        fetch(`${API}/listings`),
        fetch(`${API}/wallets`),
      ]);
      const u = await uRes.json();
      const l = await lRes.json();
      const w = await wRes.json();
      setUsers(toUserList(u));
      setListings(Array.isArray(l) ? l : []);
      setWallets(w && typeof w === 'object' && !Array.isArray(w) ? w : {});
      setMessage('');
    } catch (err) {
      console.error(err);
      setMessage('Could not reach the server. Is node server/index.js running?');
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [load]);

  const removeUser = async (u) => {
    if (!window.confirm(`Remove ${u.name} (${u.role})?`)) return;
    await fetch(`${API}/users/${u.mobile}/${u.role}`, { method: 'DELETE' });
    load();
  };

  const removeListing = async (l) => {
    if (!window.confirm(`Remove the ${l.crop} listing?`)) return;
    await fetch(`${API}/listings/${l.id}`, { method: 'DELETE' });
    load();
  };

  const totalWallet = Object.values(wallets).reduce((sum, w) => sum + (w?.balance || 0), 0);
  const farmers = users.filter((u) => u.role === 'farmer').length;
  const buyers = users.filter((u) => u.role === 'buyer').length;

  const box = { border: '1px solid #ddd', borderRadius: 8, padding: 16, background: '#fff' };
  const cell = { padding: '8px 10px', borderBottom: '1px solid #eee', textAlign: 'left' };
  const del = { padding: '4px 10px', border: 'none', borderRadius: 6, background: '#b00020', color: '#fff', cursor: 'pointer' };

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>Admin</h1>
      <p style={{ marginTop: 0, color: '#555' }}>Manage users and listings.</p>
      {message && <p style={{ color: '#b00020' }}>{message}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={box}><div style={{ color: '#555' }}>Farmers</div><h2 style={{ margin: 0 }}>{farmers}</h2></div>
        <div style={box}><div style={{ color: '#555' }}>Buyers</div><h2 style={{ margin: 0 }}>{buyers}</h2></div>
        <div style={box}><div style={{ color: '#555' }}>Listings</div><h2 style={{ margin: 0 }}>{listings.length}</h2></div>
        <div style={box}><div style={{ color: '#555' }}>Money in wallets</div><h2 style={{ margin: 0 }}>₹{totalWallet.toLocaleString('en-IN')}</h2></div>
      </div>

      <h2>Users</h2>
      <div style={{ overflowX: 'auto', marginBottom: 24 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
          <thead>
            <tr><th style={cell}>Name</th><th style={cell}>Mobile</th><th style={cell}>Role</th><th style={cell}>Joined</th><th style={cell}>Wallet</th><th style={cell}></th></tr>
          </thead>
          <tbody>
            {users.length === 0 && <tr><td style={cell} colSpan={6}>No users yet.</td></tr>}
            {users.map((u) => (
              <tr key={`${u.mobile}-${u.role}`}>
                <td style={cell}>{u.name}</td>
                <td style={cell}>{u.mobile}</td>
                <td style={cell}>{u.role}</td>
                <td style={cell}>{u.joined}</td>
                <td style={cell}>₹{(wallets[u.mobile]?.balance || 0).toLocaleString('en-IN')}</td>
                <td style={cell}><button style={del} onClick={() => removeUser(u)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Listings</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
          <thead>
            <tr><th style={cell}>Crop</th><th style={cell}>Farmer</th><th style={cell}>Qty (qtl)</th><th style={cell}>Base price</th><th style={cell}>Bids</th><th style={cell}>Status</th><th style={cell}></th></tr>
          </thead>
          <tbody>
            {listings.length === 0 && <tr><td style={cell} colSpan={7}>No listings yet.</td></tr>}
            {listings.map((l) => (
              <tr key={l.id}>
                <td style={cell}>{l.crop}</td>
                <td style={cell}>{l.farmerName}</td>
                <td style={cell}>{l.quantity}</td>
                <td style={cell}>₹{l.basePrice}</td>
                <td style={cell}>{Array.isArray(l.bids) ? l.bids.length : 0}</td>
                <td style={cell}>{l.status}</td>
                <td style={cell}><button style={del} onClick={() => removeListing(l)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}