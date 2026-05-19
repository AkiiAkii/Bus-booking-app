import React, { useState, useEffect } from 'react';

const API = "http://localhost:8080/api";

function App() {
  const [view, setView] = useState('login'); 
  const [user, setUser] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [myTrips, setMyTrips] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [tempSeats, setTempSeats] = useState([]);

  // Connection Helper
  const apiCall = async (endpoint, method = 'GET', body = null) => {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    
    try {
      const res = await fetch(`${API}${endpoint}`, options);
      return await res.json();
    } catch (e) {
      alert("CONNECTION ERROR: Make sure Terminal says PORT 8080 is running.");
      throw e;
    }
  };

  const handleAuth = async (type) => {
    const email = document.getElementById('email').value;
    const pass = document.getElementById('pass').value;
    const data = await apiCall(`/${type}`, 'POST', { email, password: pass });
    if (data.success) {
      if (type === 'login') { setUser({ email: data.email }); setView('search'); }
      else { alert("Signup Success!"); setView('login'); }
    }
  };

  const fetchTrips = async () => {
    const data = await apiCall(`/user/bookings?email=${user.email}`);
    setMyTrips(data);
    setView('trips');
  };

  const handleBooking = async () => {
    await apiCall('/book', 'POST', {
      userEmail: user.email,
      route: `${selectedBus.from} to ${selectedBus.to}`,
      routeId: selectedBus.id,
      seats: tempSeats,
      total: tempSeats.length * selectedBus.price
    });
    setSelectedBus(null);
    setTempSeats([]);
    fetchTrips();
  };

  if (view === 'login' || view === 'signup') return (
    <div style={s.authPage}>
      <div style={s.authCard}>
        <h1 style={{color:'#ffcc00'}}>TRAVELHUB</h1>
        <input id="email" placeholder="Email" style={s.input} />
        <input id="pass" type="password" placeholder="Password" style={s.input} />
        <button onClick={() => handleAuth(view)} style={s.goldBtn}>{view === 'login' ? 'LOGIN' : 'SIGNUP'}</button>
        <p onClick={() => setView(view === 'login' ? 'signup' : 'login')} style={s.toggle}>
          {view === 'login' ? "Create Account" : "Back to Login"}
        </p>
      </div>
    </div>
  );

  return (
    <div style={s.app}>
      <nav style={s.nav}>
        <h2 onClick={() => setView('search')} style={{cursor:'pointer', color:'#ffcc00'}}>TRAVELHUB</h2>
        <div>
          <span onClick={() => setView('search')} style={s.link}>BOOKING</span>
          <span onClick={fetchTrips} style={{...s.link, marginLeft:'20px'}}>MY TRIPS</span>
        </div>
      </nav>

      {view === 'search' && (
        <div style={{padding:'40px 10%'}}>
          <button style={s.goldBtn} onClick={async () => setRoutes(await apiCall('/routes'))}>SEARCH BUSES</button>
          <div style={s.grid}>
            {routes.map(r => (
              <div key={r.id} style={s.card}>
                <h3>{r.type}</h3>
                <p>₹{r.price}</p>
                <button onClick={() => setSelectedBus(r)} style={s.whiteBtn}>SELECT SEATS</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'trips' && (
        <div style={{padding:'40px 10%'}}>
          <h2>My Active Bookings</h2>
          {myTrips.map(t => (
            <div key={t.id} style={s.ticket}>
              <span>{t.route} - Seats: {t.seats.join(',')}</span>
              <button style={s.payBtn}>PAY ₹{t.total}</button>
            </div>
          ))}
        </div>
      )}

      {selectedBus && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <h3>Seats for {selectedBus.type}</h3>
            <div style={s.seatGrid}>
              {[...Array(12)].map((_, i) => (
                <div key={i} onClick={() => setTempSeats([...tempSeats, i+1])} 
                     style={{...s.seat, background: tempSeats.includes(i+1) ? '#ffcc00' : '#fff'}}>{i+1}</div>
              ))}
            </div>
            <button style={s.goldBtn} onClick={handleBooking}>CONFIRM BOOKING</button>
            <button onClick={() => setSelectedBus(null)} style={{color:'#fff', background:'none', border:'none', marginTop:'10px'}}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  app: { background: '#000', color: '#fff', minHeight: '100vh', fontFamily: 'sans-serif' },
  authPage: { height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#000' },
  authCard: { background: '#111', padding: '40px', borderRadius: '15px', border: '1px solid #333', textAlign: 'center', width: '300px' },
  nav: { display: 'flex', justifyContent: 'space-between', padding: '15px 10%', background: '#111' },
  input: { width: '100%', padding: '10px', marginBottom: '10px', background: '#222', color: '#fff', border: 'none', borderRadius: '5px' },
  goldBtn: { width: '100%', padding: '12px', background: '#ffcc00', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' },
  whiteBtn: { width: '100%', padding: '10px', background: '#fff', border: 'none', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px', marginTop: '30px' },
  card: { background: '#111', padding: '20px', borderRadius: '10px', border: '1px solid #222' },
  overlay: { position: 'fixed', top:0, left:0, width:'100%', height:'100%', background:'rgba(0,0,0,0.8)', display:'flex', justifyContent:'center', alignItems:'center' },
  modal: { background: '#111', padding: '30px', borderRadius: '20px', textAlign:'center' },
  seatGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', margin: '20px 0' },
  seat: { height: '35px', width: '35px', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '5px', cursor: 'pointer' },
  ticket: { background: '#111', padding: '20px', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', border: '1px solid #222' },
  payBtn: { background: '#00ff00', border: 'none', padding: '5px 15px', borderRadius: '5px', fontWeight: 'bold' },
  link: { cursor: 'pointer', fontSize: '14px' },
  toggle: { fontSize: '12px', color: '#888', marginTop: '10px', cursor: 'pointer' }
};

export default App;