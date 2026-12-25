import Razorpay from 'razorpay';

import AppError from '../utils/error.util.js';

let razorpay;

/**
 * @payments - Access to the Razorpay API.
 */
const payments = {
    client() {
        if (!razorpay) {
            const { RAZORPAY_KEY_ID, RAZORPAY_SECRET } = process.env;
            if (!RAZORPAY_KEY_ID || !RAZORPAY_SECRET) {
                throw new AppError('Payments are not configured on this server', 503);
            }
            razorpay = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_SECRET });
        }
        return razorpay;
    },
    // Razorpay rejects with plain objects carrying their own status codes (401 for bad keys, for example).
    // They are translated so that a provider problem is never mistaken for an expired user session.
    async run(operation) {
        const client = this.client();
        try {
            return await operation(client);
        } catch (error) {
            console.error('Razorpay request failed:', error?.error?.description ?? error?.message ?? error);
            throw new AppError('Payment provider request failed, please try again', 502);
        }
    },
};

export default payments;
