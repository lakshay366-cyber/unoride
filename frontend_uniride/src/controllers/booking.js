import { Store } from '../services/storage.js';
import { Socket } from '../services/socket.js';
import { Utils } from '../utils/helpers.js';
import { UI } from '../ui.js';

export const Booking = {
    currentUser: null,
    direction: 'college_to_metro',

    initStudent: (user) => {
        Booking.currentUser = user;
        Booking.direction = 'college_to_metro';
        Booking.updateInputs();
        UI.showView('view-student');
        
        // Event Listeners
        Utils.getEl('btn-swap-locations').onclick = Booking.swapLocations;
        Utils.getEl('btn-book-ride').onclick = Booking.bookRide;
        
        // Check active booking
        const bookings = Store.getBookings();
        const myRide = Object.values(bookings).find(b => b.studentId === user.id && b.status !== 'completed');
        if (myRide) {
            Booking.renderRideActive(myRide);
        } else {
            Booking.renderRideIdle();
        }

        Socket.on('ride_accepted', (data) => {
            if (data.bookingId) {
                const updatedBooking = Store.getBookings()[data.bookingId];
                if (updatedBooking.studentId === user.id) {
                    Booking.renderRideActive(updatedBooking);
                    Utils.toast('Rider Accepted! Call to confirm.', 'success');
                }
            }
        });

        Socket.on('ride_completed', (data) => {
            if (data.studentId === user.id) {
                Booking.renderRideIdle();
                Utils.toast('Ride Completed. Thank you!', 'success');
            }
        });
    },

    swapLocations: () => {
        Booking.direction = Booking.direction === 'college_to_metro' ? 'metro_to_college' : 'college_to_metro';
        Booking.updateInputs();
    },

    updateInputs: () => {
        const pickupInput = Utils.getEl('student-pickup');
        const dropInput = Utils.getEl('student-drop');
        
        if (Booking.direction === 'college_to_metro') {
            pickupInput.value = Booking.currentUser.collegeName + " (Gate)";
            dropInput.value = Booking.currentUser.metroName + " (Metro)";
        } else {
            pickupInput.value = Booking.currentUser.metroName + " (Metro)";
            dropInput.value = Booking.currentUser.collegeName + " (Gate)";
        }
    },

    bookRide: () => {
        const booking = {
            id: Utils.generateId(),
            studentId: Booking.currentUser.id,
            studentName: Booking.currentUser.name,
            studentPhone: Booking.currentUser.mobile,
            pickup: Utils.getEl('student-pickup').value,
            drop: Utils.getEl('student-drop').value,
            status: 'pending',
            timestamp: Date.now()
        };

        Store.saveBooking(booking);
        Socket.emit('ride_requested', booking);
        
        Utils.toast('Finding a rider...', 'info');
        Utils.getEl('student-action-area').classList.add('hidden');
        
        const statusDiv = Utils.getEl('student-ride-status');
        statusDiv.classList.remove('hidden');
        statusDiv.innerHTML = `
            <div class="text-center py-8">
                <div class="animate-spin inline-block w-8 h-8 border-4 border-current border-t-transparent rounded-full mb-4 text-primary"></div>
                <p class="font-bold">Request sent to rider queue...</p>
            </div>
        `;
    },

    renderRideActive: (ride) => {
        Utils.getEl('student-action-area').classList.add('hidden');
        const statusDiv = Utils.getEl('student-ride-status');
        statusDiv.classList.remove('hidden');
        
        if (ride.status === 'pending') {
            statusDiv.innerHTML = `
                 <div class="text-center py-8">
                    <div class="animate-spin inline-block w-8 h-8 border-4 border-current border-t-transparent rounded-full mb-4 text-primary"></div>
                    <p class="font-bold">Searching for riders...</p>
                </div>
            `;
        } else {
            statusDiv.innerHTML = `
                <div class="mb-4 inline-block p-4 rounded-full bg-green-50 text-green-600">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                </div>
                <h3 class="font-bold text-lg">Ride Confirmed!</h3>
                <p class="text-sub mb-4">Your rider is on the way.</p>
                
                <div class="card text-left border-l-4 border-green-500">
                    <p class="text-xs text-sub uppercase font-bold">Rider Details</p>
                    <p class="font-bold text-lg">${ride.riderName}</p>
                    <p class="text-xs text-sub">${ride.riderVehicle || 'Bike'}</p>
                    <div class="flex items-center gap-2 mt-2">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        <a href="tel:${ride.riderPhone}" class="text-primary font-bold">${ride.riderPhone}</a>
                    </div>
                </div>
                
                <button class="btn btn-secondary mt-4" onclick="window.Booking.completeRide('${ride.id}')">Finish Ride</button>
            `;
        }
    },

    renderRideIdle: () => {
        Utils.getEl('student-action-area').classList.remove('hidden');
        Utils.getEl('student-ride-status').classList.add('hidden');
    },

    completeRide: (id) => {
        const bookings = Store.getBookings();
        const myRide = Object.values(bookings).find(b => b.studentId === Booking.currentUser.id && b.status !== 'completed');
        if (myRide) {
            Store.updateBooking(myRide.id, { status: 'completed' });
            Socket.emit('ride_completed', { bookingId: myRide.id, riderId: myRide.riderId, studentId: myRide.studentId });
            Booking.renderRideIdle();
        }
    }
};

// Expose to window for onclick handler in HTML string
window.Booking = Booking;