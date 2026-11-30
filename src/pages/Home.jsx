import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:4000/api/listings';

export default function Home() {
  // Always start as an empty array so .filter() never crashes
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(API_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        return res.json();
      })
      .then((data) => {
        // Accept either [...] or { listings: [...] }
        const list = Array.isArray(data) ? data : data.listings;
        setListings(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        console.error(err);
        setError('Could not load listings. Is the API server running on port 4000?');
        setListings([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const safeListings = Array.isArray(listings) ? listings : [];

  const filtered = safeListings.filter((item) =>
    (item.name || item.title || '')
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: '24px' }}>
      <h1>AgriConnectAI</h1>

      <input
        type="text"
        placeholder="Search listings..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ padding: '8px', width: '100%', maxWidth: '400px', marginBottom: '16px' }}
      />

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!loading && !error && filtered.length === 0 && <p>No listings found.</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
        {filtered.map((item, index) => (
          <div key={item.id || index} style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '16px' }}>
            <h3>{item.name || item.title}</h3>
            {item.category && <p>{item.category}</p>}
            {item.price !== undefined && <p>₹{item.price}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}