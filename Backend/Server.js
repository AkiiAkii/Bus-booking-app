const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Project Data
let users = [{ email: "user@test.com", password: "123" }];
let bookings = []; 

// Auto-cleanup for the 4-minute seat expiry
const cleanBookings = () => {
    const now = Date.now();
    bookings = bookings.filter(b => b.status === 'Paid' || b.expiry > now);
};

// --- ROUTES ---
app.get('/', (req, res) => res.send("SERVER IS ACTIVE ON 8080"));

// Enhanced Signup with Duplicate Check
app.post('/api/signup', (req, res) => {
    const { email } = req.body;
    const userExists = users.find(u => u.email === email);
    if (userExists) {
        return res.status(400).json({ message: "An account with this email already exists." });
    }
    users.push(req.body);
    res.json({ success: true });
});

// Enhanced Login with explicit error messages
app.post('/api/login', (req, res) => {
    const user = users.find(u => u.email === req.body.email);
    if (!user) {
        return res.status(401).json({ message: "No account found with this email." });
    }
    if (user.password !== req.body.password) {
        return res.status(401).json({ message: "Incorrect password. Please try again." });
    }
    res.json({ success: true, email: user.email });
});

app.get('/api/routes', (req, res) => {
    cleanBookings();
    
    // Static routes with added departure times for frontend synchronization
    const defaultRoutes = [
        { id: "B1", type: "Volvo 9600 AC", price: 1200, from: "Hamirpur", to: "Chandigarh", time: "06:00 AM" },
        { id: "B2", type: "Scania Multi-Axle", price: 1100, from: "Hamirpur", to: "Chandigarh", time: "11:30 AM" },
        { id: "B3", type: "Ordinary Express", price: 650, from: "Hamirpur", to: "Chandigarh", time: "03:15 PM" }
    ];

    // Filter by query parameters if they are provided
    const { from, to } = req.query;
    let filteredRoutes = defaultRoutes;
    if (from && to) {
        filteredRoutes = defaultRoutes.filter(r => 
            r.from.toLowerCase().includes(from.toLowerCase()) && 
            r.to.toLowerCase().includes(to.toLowerCase())
        );
    }

    res.json(filteredRoutes.map(b => ({
        ...b, 
        bookedSeats: bookings.filter(book => book.routeId === b.id).flatMap(book => book.seats)
    })));
});

// Full-featured Booking creation
app.post('/api/book', (req, res) => {
    const { route, routeId, seats, userEmail, total, time, passengerDetails, boardingPoint, droppingPoint, status } = req.body;
    
    const newBooking = {
        id: Math.random().toString(36).substr(2, 9).toUpperCase(),
        userEmail, 
        route, 
        routeId, 
        seats, 
        total,
        time,
        passengerDetails,
        boardingPoint,
        droppingPoint,
        status: status || 'Pending',
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        expiry: Date.now() + (4 * 60 * 1000) // 4 Minute Expiry
    };
    
    bookings.push(newBooking);
    res.json({ success: true, booking: newBooking });
});

// Update booking status after successful payment
app.post('/api/book/confirm', (req, res) => {
    const { bookingId } = req.body;
    const booking = bookings.find(b => b.id === bookingId);
    if (booking) {
        booking.status = 'Paid';
        res.json({ success: true });
    } else {
        res.status(404).json({ message: "Booking session expired or not found." });
    }
});

app.get('/api/user/bookings', (req, res) => {
    cleanBookings();
    res.json(bookings.filter(b => b.userEmail === req.query.email));
});

app.listen(8080, () => console.log(">>> SERVER RUNNING ON PORT 8080 <<<"));