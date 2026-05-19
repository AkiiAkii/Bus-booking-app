import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Aligning API requests to point to the backend port 8080
const API_BASE = 'http://localhost:8080/api';

function App() {
  const [view, setView] = useState('login'); 
  const [isRegistering, setIsRegistering] = useState(false);
  const [user, setUser] = useState(null); 
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [routes, setRoutes] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [myTrips, setMyTrips] = useState([]);

  // --- NEW STATES FOR PREMIUM FEATURES ---
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [checkoutStep, setCheckoutStep] = useState(''); // 'passenger', 'payment', 'success'
  const [passengerName, setPassengerName] = useState('');
  const [passengerAge, setPassengerAge] = useState('');
  const [passengerGender, setPassengerGender] = useState('Male');
  const [boardingPoint, setBoardingPoint] = useState('Hamirpur Bus Stand');
  const [droppingPoint, setDroppingPoint] = useState('Chandigarh ISBT Sec 43');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [timeLeft, setTimeLeft] = useState(240); // 4 minutes in seconds
  const [activeTicket, setActiveTicket] = useState(null);
  const [currentBookingId, setCurrentBookingId] = useState(null);

  // Countdown timer effect for active seat reservations
  useEffect(() => {
    if (!selectedBus || !checkoutStep) return;
    if (timeLeft <= 0) {
      alert("Booking session expired! The seat has been released.");
      resetCheckout();
      return;
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, selectedBus, checkoutStep]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const resetCheckout = () => {
    setSelectedBus(null);
    setSelectedSeat(null);
    setCheckoutStep('');
    setPassengerName('');
    setPassengerAge('');
    setTimeLeft(240);
    setCurrentBookingId(null);
  };

  const handleAuth = async () => {
    const email = document.getElementById('authEmail').value;
    const pass = document.getElementById('authPass').value;
    if (!email || !pass) {
      alert("Please fill in all layout credentials.");
      return;
    }
    const endpoint = isRegistering ? '/signup' : '/login';
    try {
      const res = await axios.post(`${API_BASE}${endpoint}`, { email, password: pass });
      if (isRegistering) { 
        alert("Account Created Successfully! Please login now."); 
        setIsRegistering(false); 
      } else { 
        setUser({ email: res.data.email }); 
        setView('search'); 
      }
    } catch (err) { 
      alert(err.response?.data?.message || "Authentication failed. Check your connection."); 
    }
  };

  const searchBuses = async () => {
    const res = await axios.get(`${API_BASE}/routes?from=${from}&to=${to}`);
    setRoutes(res.data);
  };

  // Step 1: Initialize pending booking context when seat is selected
  const initiateBookingFlow = (seatNum) => {
    setSelectedSeat(seatNum);
    setTimeLeft(240); // Reset 4-minute ticker
    setCheckoutStep('passenger');
  };

  // Step 2: Save passenger details and move to simulated payment
  const handlePassengerSubmit = async (e) => {
    e.preventDefault();
    if (!passengerName || !passengerAge) {
      alert("Please enter valid passenger specifications.");
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/book`, {
        userEmail: user.email,
        route: `${selectedBus.from} to ${selectedBus.to}`,
        routeId: selectedBus.id,
        time: selectedBus.time,
        seats: [selectedSeat],
        total: selectedBus.price,
        boardingPoint,
        droppingPoint,
        passengerDetails: { name: passengerName, age: passengerAge, gender: passengerGender },
        status: 'Pending'
      });

      if (res.data.success) {
        setCurrentBookingId(res.data.booking.id);
        setCheckoutStep('payment');
      }
    } catch (err) {
      alert("Error building your reservation profile.");
    }
  };

  // Step 3: Simulate live banking delays before shifting state to Paid
  const handlePaymentSubmit = async () => {
    setIsProcessingPayment(true);
    setTimeout(async () => {
      try {
        await axios.post(`${API_BASE}/book/confirm`, { bookingId: currentBookingId });
        setIsProcessingPayment(false);
        setCheckoutStep('success');
        searchBuses();
      } catch (err) {
        setIsProcessingPayment(false);
        alert("Payment confirmation encountered an error.");
      }
    }, 2000);
  };

  const fetchMyTrips = async () => {
    try {
      const res = await axios.get(`${API_BASE}/user/bookings?email=${user.email}`);
      setMyTrips(res.data || []);
      setView('trips');
    } catch (e) { 
      console.error("Could not fetch trips"); 
    }
  };

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", minHeight: '100vh', color: '#fff' }}>
      
      {/* SECURITY CONTROLLER: IF NOT LOGGED IN, FORCE LOGIN VIEW */}
      {view === 'login' || !user ? (
        <div style={authPageStyle}>
          <div style={authGlass}>
            <h1 style={{color:'#fff', margin: 0}}>TRAVEL<span style={{color:'#ffcc00'}}>HUB</span></h1>
            <p style={{color:'#ccc', fontSize:'12px', marginBottom:'20px'}}>Your Premium Bus Partner</p>
            <input id="authEmail" style={authInput} placeholder="Email Address" type="email" />
            <input type="password" id="authPass" style={authInput} placeholder="Password" />
            <button onClick={handleAuth} style={primaryBtn}>{isRegistering ? 'REGISTER NEW ACCOUNT' : 'LOGIN SECURELY'}</button>
            <p style={toggleBtn} onClick={() => setIsRegistering(!isRegistering)}>
              {isRegistering ? 'Already have an account? Login' : 'New user? Create account'}
            </p>
          </div>
        </div>
      ) : (
        <div style={mainPageWrapper}>
          <nav style={navbarStyle}>
            <div style={{fontWeight: '900', color: '#ffcc00', fontSize:'22px'}}>TRAVELHUB</div>
            <div style={{display: 'flex', gap: '25px', alignItems: 'center'}}>
              <span style={navLink} onClick={() => setView('search')}>EXPLORE</span>
              <span style={navLink} onClick={fetchMyTrips}>MY TRIPS</span>
              <button onClick={() => { setView('login'); setUser(null); }} style={logoutBtn}>LOGOUT</button>
            </div>
          </nav>

          {/* EXPLORE / SEARCH PANEL */}
          {view === 'search' ? (
            <div style={contentPadding}>
              <header style={heroSection}>
                <h1 style={{fontSize: '48px', textShadow:'2px 2px 10px rgba(0,0,0,0.5)', margin: '0 0 10px 0'}}>Where to next?</h1>
                <p style={{color: '#ddd', marginBottom: '20px'}}>Safe and reliable departures across Himachal Pradesh</p>
                <div style={searchBar}>
                  <input placeholder="From City (e.g. Hamirpur)" onChange={e => setFrom(e.target.value)} style={sInput} />
                  <input placeholder="To City (e.g. Chandigarh)" onChange={e => setTo(e.target.value)} style={sInput} />
                  <button onClick={searchBuses} style={searchBtn}>SEARCH</button>
                </div>
              </header>

              <div style={grid}>
                {routes.length > 0 ? routes.map(bus => (
                  <div key={bus.id} style={busCard}>
                    <div style={typeBadge}>{bus.type}</div>
                    <h2 style={{margin:'10px 0', color: '#333'}}> 🕒 {bus.time}</h2>
                    <p style={{color:'#666', fontWeight: '500'}}>{bus.from} ➔ {bus.to}</p>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:'15px'}}>
                        <span style={{fontSize:'20px', fontWeight:'bold', color: '#000'}}>₹{bus.price}</span>
                        <button onClick={() => setSelectedBus(bus)} style={selectBtn}>Book Now</button>
                    </div>
                  </div>
                )) : (
                  <p style={{gridColumn: '1/-1', textAlign: 'center', color: '#aaa', marginTop: '20px'}}>
                    Search departures to view real-time route availability.
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* COMPREHENSIVE DASHBOARD: MY TRIPS */
            <div style={contentPadding}>
              <h2 style={{color:'#fff', borderBottom:'2px solid #ffcc00', display:'inline-block', paddingBottom: '5px'}}>My Bookings</h2>
              <div style={grid}>
                {myTrips.length > 0 ? myTrips.map((t, idx) => (
                  <div key={idx} style={tripCard}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                      <h3 style={{color: '#ffcc00', margin:0}}>{t.route}</h3>
                      <span style={{
                        fontSize: '11px', padding: '3px 8px', borderRadius: '4px', fontWeight: 'bold',
                        background: t.status === 'Paid' ? '#2e7d32' : '#c62828'
                      }}>{t.status}</span>
                    </div>
                    <p style={{margin: '10px 0 5px 0'}}>Departure: <b>{t.time}</b></p>
                    <p style={{margin: '0 0 10px 0', fontSize: '13px', color: '#ccc'}}>Passenger: {t.passengerDetails?.name || 'Primary Account'}</p>
                    
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:'15px'}}>
                      <span style={{background:'#ffcc00', color:'#000', padding:'4px 10px', borderRadius:'5px', fontWeight:'bold', fontSize: '13px'}}>
                          Seat: {t.seats?.join(', ') || t.seatNumber}
                      </span>
                      {t.status === 'Paid' && (
                        <button onClick={() => setActiveTicket(t)} style={ticketActionBtn}>View Ticket</button>
                      )}
                    </div>
                  </div>
                )) : <p style={{color:'#ccc'}}>No current active bookings match your history logs.</p>}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CORE WRAPPER: SEAT SELECTION & NEW STEPPED CHECKOUT MODALS */}
      {selectedBus && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            
            {/* STEP 0: SHOW SEAT MAP */}
            {!checkoutStep && (
              <>
                <h3 style={{color: '#000', margin: '0 0 5px 0'}}>Choose your seat</h3>
                <p style={{color: '#666', fontSize: '12px', margin: '0 0 15px 0'}}>{selectedBus.type} • ₹{selectedBus.price}</p>
                
                <div style={seatGrid}>
                  {[...Array(24)].map((_, i) => {
                    const sNum = i + 1;
                    const isTaken = selectedBus.bookedSeats.includes(sNum);
                    return (
                      <div key={i} onClick={() => !isTaken && initiateBookingFlow(sNum)}
                        style={{ ...seatBox, background: isTaken ? '#e53935' : '#f5f5f5', color: isTaken ? '#fff' : '#000', cursor: isTaken ? 'not-allowed' : 'pointer' }}>
                        {sNum}
                      </div>
                    );
                  })}
                </div>
                <button onClick={() => setSelectedBus(null)} style={closeBtn}>Cancel</button>
              </>
            )}

            {/* HIGH-END FEATURE: PASSPORT / PERSONAL COMPONENT INPUT FORM */}
            {checkoutStep === 'passenger' && (
              <form onSubmit={handlePassengerSubmit}>
                <div style={timerBadge}>⏳ Session Expires In: {formatTimer(timeLeft)}</div>
                <h3 style={{color: '#000', margin: '10px 0 15px 0'}}>Passenger Particulars</h3>
                
                <label style={inputLabelStyle}>Passenger Full Name</label>
                <input required style={formInputStyle} value={passengerName} onChange={e => setPassengerName(e.target.value)} placeholder="Enter full name" />
                
                <div style={{display: 'flex', gap: '10px'}}>
                  <div style={{flex: 1}}>
                    <label style={inputLabelStyle}>Age</label>
                    <input type="number" required style={formInputStyle} value={passengerAge} onChange={e => setPassengerAge(e.target.value)} placeholder="Age" min="1" max="120" />
                  </div>
                  <div style={{flex: 1}}>
                    <label style={inputLabelStyle}>Gender</label>
                    <select style={formInputStyle} value={passengerGender} onChange={e => setPassengerGender(e.target.value)}>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>

                <label style={inputLabelStyle}>Boarding Point</label>
                <select style={formInputStyle} value={boardingPoint} onChange={e => setBoardingPoint(e.target.value)}>
                  <option>Hamirpur Bus Stand</option>
                  <option>Dadhol Junction</option>
                  <option>Ghumarwin Bus Stand</option>
                </select>

                <label style={inputLabelStyle}>Dropping Point</label>
                <select style={formInputStyle} value={droppingPoint} onChange={e => setDroppingPoint(e.target.value)}>
                  <option>Chandigarh ISBT Sec 43</option>
                  <option>Mohali Phase 8 Terminal</option>
                </select>

                <div style={{display: 'flex', gap: '10px', marginTop: '20px'}}>
                  <button type="button" onClick={resetCheckout} style={closeBtn}>Abort</button>
                  <button type="submit" style={{...primaryBtn, flex: 1, padding: '0'}}>Continue to Pay</button>
                </div>
              </form>
            )}

            {/* HIGH-END FEATURE: BANKING SIMULATOR CHECKOUT */}
            {checkoutStep === 'payment' && (
              <div style={{textAlign: 'center', color: '#000'}}>
                <div style={timerBadge}>⏳ Reserve Window: {formatTimer(timeLeft)}</div>
                <h3 style={{margin: '15px 0 5px 0'}}>Payment Gateway</h3>
                <p style={{color: '#666', fontSize: '13px'}}>Secure transactional environment for TravelHub systems.</p>
                
                <div style={receiptBoxStyle}>
                  <div style={receiptRow}><span>Fare (Seat {selectedSeat}):</span><span>₹{selectedBus.price}</span></div>
                  <div style={receiptRow}><span>Platform Fee:</span><span>₹0.00</span></div>
                  <hr style={{border: 'none', borderTop: '1px dashed #ccc', margin: '10px 0'}} />
                  <div style={{...receiptRow, fontWeight: 'bold'}}><span>Total Payable:</span><span>₹{selectedBus.price}</span></div>
                </div>

                {isProcessingPayment ? (
                  <div style={{padding: '20px 0'}}>
                    <div style={spinnerStyle}></div>
                    <p style={{color: '#666', fontSize: '13px', margin: '10px 0 0 0'}}>Processing transaction with bank servers...</p>
                  </div>
                ) : (
                  <>
                    <button onClick={handlePaymentSubmit} style={{...primaryBtn, margin: '15px 0 10px 0'}}>SIMULATE INSTANT UPI PAYMENT</button>
                    <button onClick={resetCheckout} style={closeBtn}>Cancel Transaction</button>
                  </>
                )}
              </div>
            )}

            {/* STEP 3: SUCCESS FEEDBACK BANNER */}
            {checkoutStep === 'success' && (
              <div style={{textAlign: 'center', color: '#000', padding: '10px 0'}}>
                <div style={{fontSize: '50px', color: '#4caf50'}}>🎉</div>
                <h3>Booking Confirmed!</h3>
                <p style={{color: '#555', fontSize: '13px', lineHeight: '1.5'}}>
                  Your seat assignment has been successfully processed. The ticket parameters can be managed at the <b>My Trips</b> menu.
                </p>
                <button onClick={() => { resetCheckout(); fetchMyTrips(); }} style={{...primaryBtn, marginTop: '15px'}}>Go to My Trips</button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* PREMIUM FEATURE VIEW: CUSTOM RENDERING PRINTABLE BOARDING PASS BOARD WITH GENERATED BARCODE/QR */}
      {activeTicket && (
        <div style={modalOverlay}>
          <div style={{...modalContent, width: '420px', background: '#fff', border: '2px solid #000', padding: '0', overflow: 'hidden'}}>
            
            {/* Ticket Header Banner */}
            <div style={{background: '#000', color: '#ffcc00', padding: '20px', textAlign: 'center'}}>
              <h2 style={{margin: 0, fontSize: '24px', letterSpacing: '1px'}}>BOARDING PASS</h2>
              <span style={{fontSize: '11px', color: '#aaa'}}>TRAVELHUB DIGITALLY VERIFIED SYSTEMS</span>
            </div>

            {/* Ticket Internal Metadata */}
            <div style={{padding: '25px', color: '#333'}}>
              <div style={{display:'flex', justifyContent:'space-between', marginBottom: '15px'}}>
                <div>
                  <span style={ticketMetaLabel}>PASSENGER</span>
                  <div style={ticketMetaVal}>{activeTicket.passengerDetails?.name || 'Verified User'}</div>
                </div>
                <div style={{textAlign: 'right'}}>
                  <span style={ticketMetaLabel}>SEAT NO</span>
                  <div style={{...ticketMetaVal, color: '#e65100', fontWeight: '900'}}>{activeTicket.seats?.join(', ') || activeTicket.seatNumber}</div>
                </div>
              </div>

              <div style={{marginBottom: '15px'}}>
                <span style={ticketMetaLabel}>ROUTE DIRECTION</span>
                <div style={{fontSize: '16px', fontWeight: 'bold', color: '#111'}}>{activeTicket.route}</div>
              </div>

              <div style={{display:'flex', justifyContent:'space-between', marginBottom: '20px', background: '#f9f9f9', padding: '10px', borderRadius: '8px'}}>
                <div>
                  <span style={ticketMetaLabel}>BOARDING FROM</span>
                  <div style={{fontSize: '12px', fontWeight: '600'}}>{activeTicket.boardingPoint || 'Main Bus Stand'}</div>
                  <div style={{fontSize: '12px', color: '#ff9800', fontWeight: 'bold'}}>{activeTicket.time}</div>
                </div>
                <div style={{textAlign: 'right'}}>
                  <span style={ticketMetaLabel}>DROPPING AT</span>
                  <div style={{fontSize: '12px', fontWeight: '600'}}>{activeTicket.droppingPoint || 'Destination Terminal'}</div>
                  <div style={{fontSize: '11px', color: '#777'}}>As Scheduled</div>
                </div>
              </div>

              <div style={{display:'flex', justifyContent:'space-between', alignItems: 'center', borderTop: '2px dashed #ddd', paddingTop: '20px'}}>
                <div>
                  <span style={ticketMetaLabel}>BOOKING ID</span>
                  <div style={{fontFamily: 'monospace', fontSize: '14px', fontWeight: 'bold'}}>{activeTicket.id}</div>
                  <span style={ticketMetaLabel}>STATUS: <b style={{color: '#2e7d32'}}>PAID</b></span>
                </div>
                {/* Dynamically loads a public qr provider using the unique booking hash */}
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=TRAVELHUB-${activeTicket.id}`} 
                  alt="QR Verification Asset" 
                  style={{width: '85px', height: '85px', border: '1px solid #ddd', padding: '3px'}} 
                />
              </div>

            </div>

            <button onClick={() => setActiveTicket(null)} style={closeTicketBtnStyle}>Close Pass Panel</button>
          </div>
        </div>
      )}

    </div>
  );
}

// ALL STYLES MAINTAINED & EXTENDED FOR GRAPHICAL MODALS
const authPageStyle = { height: '100vh', backgroundImage: 'url("https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&q=80&w=2069")', backgroundSize: 'cover', display: 'flex', alignItems: 'center', justifyContent: 'center' };
const mainPageWrapper = { minHeight: '100vh', backgroundImage: 'linear-gradient(rgba(0,0,0,0.75), rgba(0,0,0,0.75)), url("https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&q=80&w=2071")', backgroundSize: 'cover', backgroundAttachment: 'fixed' };
const authGlass = { background: 'rgba(0,0,0,0.85)', padding: '40px', borderRadius: '24px', width: '350px', textAlign: 'center', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)' };
const authInput = { width: '100%', padding: '12px', background: '#222', border: '1px solid #444', color: '#fff', marginBottom: '15px', borderRadius: '10px', boxSizing: 'border-box' };
const primaryBtn = { width: '100%', padding: '12px', background: '#ffcc00', color: '#000', fontWeight: 'bold', border: 'none', borderRadius: '10px', cursor: 'pointer', transition: 'background 0.2s' };
const toggleBtn = { color: '#ffcc00', fontSize: '13px', cursor: 'pointer', marginTop: '15px' };
const navbarStyle = { display: 'flex', justifyContent: 'space-between', padding: '0 10%', height: '80px', alignItems: 'center', background: 'rgba(0,0,0,0.9)', borderBottom: '1px solid rgba(255,255,255,0.1)' };
const navLink = { cursor: 'pointer', fontWeight: '600', fontSize: '14px', letterSpacing: '0.5px' };
const logoutBtn = { background: '#ffcc00', color: '#000', border: 'none', padding: '6px 16px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' };
const contentPadding = { padding: '40px 10%' };
const heroSection = { textAlign: 'center', color: '#fff', padding: '40px 0' };
const searchBar = { display: 'flex', gap: '10px', background: '#fff', padding: '12px', borderRadius: '15px', maxWidth: '600px', margin: '20px auto', boxShadow: '0 8px 30px rgba(0,0,0,0.3)' };
const sInput = { border: 'none', padding: '10px', width: '40%', outline: 'none', color: '#333', fontSize: '15px' };
const searchBtn = { background: '#000', color: '#ffcc00', border: 'none', padding: '10px 25px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' };
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '25px', marginTop: '30px' };
const busCard = { background: '#fff', padding: '20px', borderRadius: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', border: '1px solid #eee' };
const tripCard = { background: 'rgba(255,255,255,0.08)', padding: '20px', borderRadius: '15px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)' };
const typeBadge = { fontSize: '10px', fontWeight: 'bold', background: '#f0f0f0', color: '#555', padding: '4px 10px', borderRadius: '5px', display: 'inline-block' };
const selectBtn = { background: '#000', color: '#ffcc00', border: 'none', padding: '9px 18px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' };
const modalOverlay = { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modalContent = { background: '#fff', padding: '30px', borderRadius: '20px', width: '360px', boxShadow: '0 15px 50px rgba(0,0,0,0.5)', boxSizing: 'border-box' };
const seatGrid = { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', margin: '20px 0' };
const seatBox = { padding: '12px 0', textAlign: 'center', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold', border: '1px solid #e0e0e0' };
const closeBtn = { width: '100%', background: '#eee', color: '#333', border: 'none', padding: '12px', borderRadius: '10px', cursor: 'pointer', fontWeight: '600' };

// DESIGN STYLES FOR PREMIUM INPUT PANELS
const timerBadge = { background: '#fff3e0', color: '#e65100', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', textAlign: 'center' };
const inputLabelStyle = { display: 'block', fontSize: '11px', color: '#666', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '5px', marginTop: '12px' };
const formInputStyle = { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '8px', boxSizing: 'border-box', outline: 'none', fontSize: '14px', background: '#fafafa', color: '#333' };
const receiptBoxStyle = { background: '#f5f5f5', borderRadius: '10px', padding: '15px', margin: '20px 0', textAlign: 'left' };
const receiptRow = { display: 'flex', justifyContent: 'space-between', fontSize: '14px', margin: '4px 0' };
const ticketActionBtn = { background: 'none', border: '1px solid #ffcc00', color: '#ffcc00', padding: '5px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' };
const closeTicketBtnStyle = { width: '100%', background: '#f5f5f5', color: '#666', border: 'none', borderTop: '1px solid #eee', padding: '15px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' };
const ticketMetaLabel = { display: 'block', fontSize: '10px', color: '#999', fontWeight: 'bold', letterSpacing: '0.5px' };
const ticketMetaVal = { fontSize: '15px', fontWeight: '700', color: '#222' };
const spinnerStyle = { width: '30px', height: '30px', border: '3px solid #f3f3f3', borderTop: '3px solid #000', borderRadius: '50%', margin: '0 auto', animation: 'spin 1s linear infinite' };

// Append spinner keyframes inline dynamically
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.innerHTML = `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`;
  document.head.appendChild(style);
}

export default App;