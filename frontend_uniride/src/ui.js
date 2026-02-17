import { Utils } from './utils/helpers.js';

export const UI = {
    showView: (viewId) => {
        const views = ['view-login', 'view-setup', 'view-student', 'view-rider'];
        views.forEach(v => Utils.getEl(v).classList.add('hidden'));
        Utils.getEl(viewId).classList.remove('hidden');
    }
};