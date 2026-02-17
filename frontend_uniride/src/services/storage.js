export const Store = {
    getUsers: () => JSON.parse(localStorage.getItem('cm_users') || '{}'),
    
    saveUser: (user) => {
        const users = Store.getUsers();
        users[user.mobile] = user;
        localStorage.setItem('cm_users', JSON.stringify(users));
        localStorage.setItem('cm_current_user', JSON.stringify(user));
    },
    
    getCurrentUser: () => JSON.parse(localStorage.getItem('cm_current_user')),
    
    clearCurrentUser: () => localStorage.removeItem('cm_current_user'),
    
    // Queue Management
    getQueue: () => JSON.parse(localStorage.getItem('cm_rider_queue') || '[]'),
    setQueue: (queue) => localStorage.setItem('cm_rider_queue', JSON.stringify(queue)),
    
    // Active Bookings
    getBookings: () => JSON.parse(localStorage.getItem('cm_bookings') || '{}'),
    
    saveBooking: (booking) => {
        const bookings = Store.getBookings();
        bookings[booking.id] = booking;
        localStorage.setItem('cm_bookings', JSON.stringify(bookings));
    },
    
    updateBooking: (id, updates) => {
        const bookings = Store.getBookings();
        if(bookings[id]) {
            bookings[id] = { ...bookings[id], ...updates };
            localStorage.setItem('cm_bookings', JSON.stringify(bookings));
        }
    }
};