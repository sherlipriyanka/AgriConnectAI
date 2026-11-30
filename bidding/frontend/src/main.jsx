import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  fetchListings, createListing, placeBid,
  acceptBid, createBiddingSocket
} from "./api/biddingApi.js";

function App() {
  const [list, setList] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    crop_name: "", quantity: "", unit: "kg",
    starting_price: "", farmer_name: ""
  });
  const [buyer, setBuyer] = useState("");
  const [amounts, setAmounts] = useState({});

  async function refresh() {
    try {
      setList(await fetchListings());
      setError("");
    } catch (e) { setError(e.message); }
  }

  useEffect(() => {
    refresh();
    const socket = createBiddingSocket();
    socket.onAny(() => refresh());
    return () => socket.disconnect();
  }, []);

  async function run(action) {
    try { await action(); await refresh(); }
    catch (e) { setError(e.message); }
  }

  const field = (key, label, type = "text") => (
    <label style={{display:"block", margin:8}}>
      {label}
      <input required type={type} value={form[key]}
        onChange={e => setForm({...form, [key]:e.target.value})}
        style={{display:"block", padding:8, width:"90%"}} />
    </label>
  );

  return (
    <main style={{fontFamily:"Arial", maxWidth:850, margin:"auto", padding:24}}>
      <h1>AgriConnectAI � Live Bidding</h1>
      {error && <p style={{color:"crimson"}}>{error}</p>}
      <h2>Create crop listing</h2>
      <form onSubmit={e => {
        e.preventDefault();
        run(() => createListing({
          ...form,
          quantity:Number(form.quantity),
          starting_price:Number(form.starting_price)
        }));
      }}>
        {field("crop_name","Crop name")}
        {field("quantity","Quantity","number")}
        {field("unit","Unit")}
        {field("starting_price","Starting price","number")}
        {field("farmer_name","Farmer name")}
        <button type="submit">Create listing</button>
      </form>

      <h2>Live listings</h2>
      <input placeholder="Buyer name" value={buyer}
        onChange={e => setBuyer(e.target.value)} />
      {list.map(item => (
        <section key={item.id}
          style={{border:"1px solid #ccc", padding:16, margin:12}}>
          <h3>{item.crop_name}</h3>
          <p>{item.quantity} {item.unit} | Farmer: {item.farmer_name}</p>
          <p>Status: {item.status} | Starting price: ?{item.starting_price}</p>
          <p>Highest bid: ?{item.highest_bid ?? "�"} {item.highest_bidder ?? ""}</p>
          {item.status === "open" && <>
            <input type="number" placeholder="Bid amount"
              value={amounts[item.id] || ""}
              onChange={e => setAmounts({...amounts,[item.id]:e.target.value})} />
            <button onClick={() => run(() => placeBid(item.id,{
              buyer_name:buyer, amount:Number(amounts[item.id])
            }))}>Place bid</button>
            {item.highest_bid != null &&
              <button onClick={() => run(() => acceptBid(item.id,{
                farmer_name:item.farmer_name
              }))}>Accept highest bid</button>}
          </>}
        </section>
      ))}
      <button onClick={refresh}>Refresh listings</button>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
