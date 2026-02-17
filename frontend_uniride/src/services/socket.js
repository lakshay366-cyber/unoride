export const Socket = {
    emit: (event, data) => {
        // Local Dispatch
        window.dispatchEvent(new CustomEvent(event, { detail: data }));
        // Cross-Tab Dispatch
        localStorage.setItem('socket_event', JSON.stringify({ event, data, timestamp: Date.now() }));
    },
    
    on: (event, callback) => {
        window.addEventListener(event, (e) => callback(e.detail));
    }
};

// Listen for storage changes (other tabs)
window.addEventListener('storage', (e) => {
    if (e.key === 'socket_event') {
        const { event, data } = JSON.parse(e.newValue);
        window.dispatchEvent(new CustomEvent(event, { detail: data }));
    }
});