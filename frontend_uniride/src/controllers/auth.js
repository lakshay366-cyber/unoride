import { Store } from '../services/storage.js';
import { Socket } from '../services/socket.js';
import { Utils } from '../utils/helpers.js';
import { UI } from '../ui.js';
import { COLLEGES, METROS } from '../utils/constants.js';

export const Auth = {
    tempRole: 'student', 

    init: () => {
        const user = Store.getCurrentUser();
        if (user) {
            Auth.loadUser(user);
        } else {
            UI.showView('view-login');
        }

        // Event Listeners for Login UI
        Utils.getEl('btn-role-student').onclick = () => Auth.setRole('student');
        Utils.getEl('btn-role-rider').onclick = () => Auth.setRole('rider');
        Utils.getEl('logout-btn').onclick = Auth.logout;
        Utils.getEl('btn-send-otp').onclick = Auth.sendOtp;
        Utils.getEl('btn-verify-otp').onclick = Auth.verifyOtp;
        Utils.getEl('btn-change-number').onclick = Auth.resetLogin;
        Utils.getEl('btn-save-profile').onclick = Auth.saveProfile;
        Utils.getEl('setup-college').onchange = Auth.handleCollegeChange;
    },

    setRole: (role) => {
        Auth.tempRole = role;
        const btnS = Utils.getEl('btn-role-student');
        const btnR = Utils.getEl('btn-role-rider');
        if(role === 'student') {
            btnS.style.background = 'var(--primary)'; btnS.style.color = 'white';
            btnR.style.background = 'white'; btnR.style.color = 'var(--text-main)';
        } else {
            btnR.style.background = 'var(--primary)'; btnR.style.color = 'white';
            btnS.style.background = 'white'; btnS.style.color = 'var(--text-main)';
        }
    },

    sendOtp: () => {
        const mobile = Utils.getEl('login-mobile').value;
        if (mobile.length !== 10) return Utils.toast('Invalid Mobile Number', 'error');
        
        Utils.getEl('login-step-1').classList.add('hidden');
        Utils.getEl('login-step-2').classList.remove('hidden');
        Utils.toast('OTP Sent: 1234', 'success');
    },

    verifyOtp: () => {
        const otp = Utils.getEl('login-otp').value;
        const mobile = Utils.getEl('login-mobile').value;
        if (otp !== '1234') return Utils.toast('Invalid OTP', 'error');

        const users = Store.getUsers();
        if (users[mobile] && users[mobile].role === Auth.tempRole) {
            Auth.loadUser(users[mobile]);
        } else {
            Auth.setupUser(mobile);
        }
    },

    setupUser: (mobile) => {
        UI.showView('view-setup');
        const select = Utils.getEl('setup-college');
        select.innerHTML = '<option value="">-- Choose College --</option>';
        Object.keys(COLLEGES).forEach(key => {
            select.innerHTML += `<option value="${key}">${COLLEGES[key].name}</option>`;
        });

        if (Auth.tempRole === 'rider') {
            Utils.getEl('setup-student-fields').classList.add('hidden');
            Utils.getEl('setup-rider-fields').classList.remove('hidden');
        } else {
            Utils.getEl('setup-student-fields').classList.remove('hidden');
            Utils.getEl('setup-rider-fields').classList.add('hidden');
        }
    },

    handleCollegeChange: () => {
        const collegeId = Utils.getEl('setup-college').value;
        const metroSelect = Utils.getEl('setup-metro');
        metroSelect.innerHTML = '<option value="">-- Select Metro --</option>';
        
        if (collegeId && COLLEGES[collegeId]) {
            COLLEGES[collegeId].metros.forEach(mId => {
                metroSelect.innerHTML += `<option value="${mId}">${METROS[mId]}</option>`;
            });
        }
    },

    saveProfile: () => {
        const mobile = Utils.getEl('login-mobile').value;
        const name = Utils.getEl('setup-name').value || 'User';
        
        const user = {
            mobile, name, role: Auth.tempRole,
            id: Utils.generateId(), createdAt: Date.now()
        };

        if (Auth.tempRole === 'student') {
            const collegeId = Utils.getEl('setup-college').value;
            const metroId = Utils.getEl('setup-metro').value;
            if(!collegeId || !metroId) return Utils.toast('Please select college and metro', 'error');
            
            user.collegeId = collegeId;
            user.metroId = metroId;
            user.collegeName = COLLEGES[collegeId].name;
            user.metroName = METROS[metroId];
        } else {
            user.vehicle = Utils.getEl('setup-vehicle').value || 'N/A';
            user.license = Utils.getEl('setup-license').value || 'N/A';
            user.isOnline = false;
        }

        Store.saveUser(user);
        Auth.loadUser(user);
    },

    loadUser: (user) => {
        Utils.getEl('main-header').classList.remove('hidden');
        // Dynamic import to avoid circular dependency
        if (user.role === 'student') {
            import('./booking.js').then(({ Booking }) => Booking.initStudent(user));
        } else {
            import('./rider.js').then(({ Rider }) => Rider.init(user));
        }
    },

    logout: () => {
        Store.clearCurrentUser();
        location.reload();
    },
    
    resetLogin: () => {
        Utils.getEl('login-step-1').classList.remove('hidden');
        Utils.getEl('login-step-2').classList.add('hidden');
    }
};