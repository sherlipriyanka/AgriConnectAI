import { useEffect, useState } from 'react';

const API = 'http://localhost:4000/api';

export default function Home() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(`${API}/listings`)
      .then((res) => {
        if (!res.ok) throw new Error('Could not load listings');
        return res.json();
      })
      .then((data) => setListings(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const safeListings = Array.isArray(listings) ? listings : listings?.crops || [];

  const filtered = safeListings.filter((item) =>
    (item.name || item.title || '')
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div>
      <section
        style={{
          textAlign: 'center',
          padding: '56px 20px',
          background: 'linear-gradient(135deg, #14532d, #16a34a)',
          color: '#fff',
        }}
      >
        <h1 style={{ fontSize: 'clamp(2rem, 6vw, 3.2rem)', margin: '0 0 12px' }}>
          Sell Direct. Earn Fair.
        </h1>
        <p style={{ maxWidth: 520, margin: '0 auto 24px' }}>
          AgriConnect AI connects farmers to buyers with live bidding and real
          mandi prices. No middlemen.
        </p>
        <input
          type="text"
          placeholder="Search crops..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: '12px 16px',
            width: '100%',
            maxWidth: 400,
            borderRadius: 10,
            border: 'none',
            fontSize: 16,
          }}
        />
      </section>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
        <h2>Fresh Listings</h2>

        {loading && <p>Loading...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        {!loading && !error && filtered.length === 0 && <p>No listings found.</p>}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
            gap: 20,
          }}
        >
          {filtered.map((item) => (
            <div
              key={item.id || item._id}
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                background: '#fff',
                boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
              }}
            >
              <img
                src={item.image || item.image_url || 'https://placehold.co/400x240?text=Crop'}
                alt={item.name || item.title}
                style={{ width: '100%', height: 150, objectFit: 'cover' }}
              />
              <div style={{ padding: 14 }}>
                <h3 style={{ margin: '0 0 4px' }}>{item.name || item.title}</h3>
                <p style={{ margin: 0, color: '#6b7280' }}>
                  {item.location || 'Karnataka'}
                </p>
                <p style={{ margin: '8px 0 2px', fontWeight: 700, color: '#166534' }}>
                  ₹{item.price || item.basePrice} / quintal
                </p>
                <p style={{ margin: 0, color: '#6b7280' }}>
                  {item.quantity} available
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}