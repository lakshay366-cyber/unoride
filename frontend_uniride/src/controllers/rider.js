import { Store } from '../services/storage.js';
import { Socket } from '../services/socket.js';
import { Utils } from '../utils/helpers.js';

export const Rider = {
    currentUser: null,
    currentBooking: null,

    init: (user) => {
        Rider.currentUser = user;
        // Import UI dynamically to avoid circular dependency
        import('../ui.js').then(({ UI }) => UI.showView('view-rider'));
        Rider.renderStatus();

        // Event Listeners
        Utils.getEl('rider-toggle-btn').onclick = Rider.toggleStatus;
        Utils.getEl('btn-rider-skip').onclick = Rider.skipRide;
        Utils.getEl('btn-rider-accept').onclick = Rider.acceptRide;
        Utils.getEl('btn-rider-complete-ride').onclick = Rider.completeRide;

        Socket.on('ride_requested', (data) => Rider.handleIncomingRequest(data));
        
        Socket.on('ride_accepted', (data) => {
             if (data.riderId === Rider.currentUser.id) {
                 Rider.startRide(data);
             } else {
                 if(!Rider.currentBooking) {
                     Utils.toast('Ride taken by another rider', 'info');
                     Utils.getEl('modal-incoming-ride').classList.add('hidden');
                 }
             }
        });

        Socket.on('ride_completed', (data) => {
            if (data.riderId === Rider.currentUser.id) {
                Rider.endRide();
            }
        });
    },

    toggleStatus: () => {
        const user = Store.getCurrentUser();
        user.isOnline = !user.isOnline;
        Store.saveUser(user);
        
        const queue = Store.getQueue();
        if (user.isOnline) {
            if (!queue.includes(user.id)) {
                queue.push(user.id);
                Store.setQueue(queue);
            }
        } else {
            const newQueue = queue.filter(id => id !== user.id);
            Store.setQueue(newQueue);
        }
        Rider.currentUser = user;
        Rider.renderStatus();
    },

    renderStatus: () => {
        const user = Rider.currentUser;
        const badge = Utils.getEl('rider-status-badge');
        const btn = Utils.getEl('rider-toggle-btn');
        const offlineMsg = Utils.getEl('rider-offline-msg');
        const idleMsg = Utils.getEl('rider-idle-msg');
        const activeDiv = Utils.getEl('rider-active-ride');

        const queue = Store.getQueue();
        const myIndex = queue.indexOf(user.id);
        const posText = myIndex >= 0 ? `Queue Position: ${myIndex + 1}` : 'Offline';
        Utils.getEl('rider-queue-position').innerText = posText;

        if (Rider.currentBooking) {
            badge.className = 'badge badge-active';
            badge.innerText = 'On Ride';
            offlineMsg.classList.add('hidden');
            idleMsg.classList.add('hidden');
            activeDiv.classList.remove('hidden');
            btn.classList.add('hidden');
            return;
        }

        if (user.isOnline) {
            badge.className = 'badge badge-active';
            badge.innerText = 'Online';
            btn.innerText = 'Go Offline';
            btn.className = 'btn btn-secondary btn-sm';
            offlineMsg.classList.add('hidden');
            idleMsg.classList.remove('hidden');
            activeDiv.classList.add('hidden');
        } else {
            badge.className = 'badge badge-pending';
            badge.innerText = 'Offline';
            btn.innerText = 'Go Online';
            btn.className = 'btn btn-primary btn-sm';
            offlineMsg.classList.remove('hidden');
            idleMsg.classList.add('hidden');
            activeDiv.classList.add('hidden');
        }
    },

    handleIncomingRequest: (booking) => {
        if (!Rider.currentUser.isOnline || Rider.currentBooking) return;

        const queue = Store.getQueue();
        const myIndex = queue.indexOf(Rider.currentUser.id);
        
        if (myIndex === 0) {
            Utils.getEl('modal-pickup').innerText = booking.pickup;
            Utils.getEl('modal-drop').innerText = booking.drop;
            Utils.getEl('modal-incoming-ride').classList.remove('hidden');
            
            Rider.timer = setTimeout(() => {
                Rider.skipRide();
            }, 15000);
        }
    },

    skipRide: () => {
        clearTimeout(Rider.timer);
        Utils.getEl('modal-incoming-ride').classList.add('hidden');
        
        const queue = Store.getQueue();
        const myIndex = queue.indexOf(Rider.currentUser.id);
        if (myIndex > -1) {
            queue.splice(myIndex, 1);
            queue.push(Rider.currentUser.id);
            Store.setQueue(queue);
            Rider.renderStatus();
        }
    },

    acceptRide: () => {
        clearTimeout(Rider.timer);
        Utils.getEl('modal-incoming-ride').classList.add('hidden');

        const bookings = Store.getBookings();
        const booking = Object.values(bookings).find(b => b.status === 'pending');
        
        if (booking) {
            const updatedBooking = {
                ...booking,
                status: 'accepted',
                riderId: Rider.currentUser.id,
                riderName: Rider.currentUser.name,
                riderPhone: Rider.currentUser.mobile,
                riderVehicle: Rider.currentUser.vehicle
            };
            
            Store.updateBooking(booking.id, updatedBooking);
            
            let queue = Store.getQueue();
            queue = queue.filter(id => id !== Rider.currentUser.id);
            Store.setQueue(queue);

            Socket.emit('ride_accepted', updatedBooking);
            
            Rider.currentBooking = updatedBooking;
            Rider.renderStatus();
            Rider.startRide(updatedBooking);
        }
    },

    startRide: (booking) => {
        const detailsDiv = Utils.getEl('rider-ride-details');
        detailsDiv.innerHTML = `
            <p class="text-xs text-sub uppercase">Pickup</p>
            <p class="font-bold">${booking.pickup}</p>
            <p class="text-xs text-sub uppercase mt-2">Drop</p>
            <p class="font-bold">${booking.drop}</p>
            <div class="mt-4 pt-4 border-t border-green-200">
                <p class="text-xs text-sub uppercase">Student Contact</p>
                <p class="font-bold text-lg">${booking.studentName}</p>
                <a href="tel:${booking.studentPhone}" class="text-primary font-bold flex items-center gap-1 mt-1">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    Call Student
                </a>
            </div>
        `;
        
        Rider.renderStatus();
        Utils.toast('Ride Started! Pickup Student.', 'success');
    },

    completeRide: () => {
        if (!Rider.currentBooking) return;
        
        Store.updateBooking(Rider.currentBooking.id, { status: 'completed' });
        Socket.emit('ride_completed', { 
            bookingId: Rider.currentBooking.id, 
            riderId: Rider.currentUser.id, 
            studentId: Rider.currentBooking.studentId 
        });
        
        Rider.endRide();
    },

    endRide: () => {
        Rider.currentBooking = null;
        Rider.renderStatus();
        Utils.toast('Ride Completed. Earnings updated.', 'success');
    }
};