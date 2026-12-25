import crypto from 'crypto';

import Payment from '../models/payment.model.js';
import User from '../models/usermodel.js';
import payments from '../services/payments.js';
import AppError from '../utils/error.util.js';
import { requireStrings } from '../utils/validate.js';

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

// A subscription in one of these states is over and must never become active again.
const ENDED_STATES = ['cancelled', 'completed', 'expired'];

const WEBHOOK_STATUS = {
    'subscription.activated': 'active',
    'subscription.charged': 'active',
    'subscription.resumed': 'active',
    'subscription.halted': 'halted',
    'subscription.paused': 'paused',
    'subscription.cancelled': 'cancelled',
    'subscription.completed': 'completed',
};

const sign = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');

function signaturesMatch(expected, received) {
    const a = Buffer.from(expected);
    const b = Buffer.from(String(received ?? ''));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function findSubscriber(id) {
    const user = await User.findById(id);
    if (user.role === 'ADMIN') {
        throw new AppError('Admin accounts do not need a subscription', 400);
    }
    return user;
}

/**
 * @GET_RAZORPAY_ID
 * Returns the Razorpay API key for the client-side.
 */
export const getRazorpayApiKey = async (_req, res) => {
    if (!process.env.RAZORPAY_KEY_ID) {
        throw new AppError('Payments are not configured on this server', 503);
    }
    res.status(200).json({
        success: true,
        message: 'Razorpay API key',
        key: process.env.RAZORPAY_KEY_ID,
    });
};

/**
 * @ACTIVATE_SUBSCRIPTION
 * Handles the subscription process for the user by creating a new Razorpay subscription.
 */
export const buySubscription = async (req, res) => {
    const user = await findSubscriber(req.user.id);

    if (user.subscription?.status === 'active') {
        throw new AppError('You already have an active subscription', 409);
    }

    // Reuse a subscription that was created but not yet paid.
    if (!(user.subscription?.id && user.subscription.status === 'created')) {
        const subscription = await payments.run((razorpay) =>
            razorpay.subscriptions.create({
                plan_id: process.env.RAZORPAY_PLAN_ID,
                customer_notify: 1,
                total_count: 12,
            })
        );
        user.subscription = { id: subscription.id, status: subscription.status };
        await user.save();
    }

    res.status(200).json({
        success: true,
        message: 'Subscription ready for payment',
        subscription_id: user.subscription.id,
    });
};

/**
 * @VERIFY_SUBSCRIPTION
 * Verifies the payment for the subscription by validating the Razorpay payment signature.
 */
export const verifySubscription = async (req, res) => {
    const { razorpay_payment_id, razorpay_signature, razorpay_subscription_id } = requireStrings(
        req.body,
        ['razorpay_payment_id', 'razorpay_signature', 'razorpay_subscription_id']
    );

    const secret = process.env.RAZORPAY_SECRET;
    if (!secret) {
        throw new AppError('Payments are not configured on this server', 503);
    }

    const user = await findSubscriber(req.user.id);
    const subscriptionId = user.subscription?.id;

    if (
        !subscriptionId ||
        subscriptionId !== razorpay_subscription_id ||
        !signaturesMatch(sign(secret, `${razorpay_payment_id}|${subscriptionId}`), razorpay_signature)
    ) {
        throw new AppError('Payment not verified, please try again', 400);
    }

    // A signature stays valid forever. Without this check, replaying it after
    // cancelling would reactivate the subscription for free.
    if (await Payment.exists({ razorpay_payment_id })) {
        if (user.subscription.status !== 'active') {
            throw new AppError('This payment has already been used', 409);
        }
    } else {
        user.subscription.status = 'active';
        await user.save();
        await Payment.updateOne(
            { razorpay_payment_id },
            { $setOnInsert: { razorpay_signature, razorpay_subscription_id } },
            { upsert: true }
        );
    }

    res.status(200).json({
        success: true,
        message: 'Payment verified successfully',
    });
};

/**
 * @CANCEL_SUBSCRIPTION
 * Cancels the user's subscription with Razorpay and marks it as cancelled.
 */
export const cancelSubscription = async (req, res) => {
    const user = await findSubscriber(req.user.id);

    if (!user.subscription?.id || user.subscription.status !== 'active') {
        throw new AppError('You do not have an active subscription', 400);
    }

    await payments.run((razorpay) => razorpay.subscriptions.cancel(user.subscription.id));
    user.subscription.status = 'cancelled';
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Unsubscribed successfully',
    });
};

/**
 * @RAZORPAY_WEBHOOK
 * Keeps subscription states in step with Razorpay (renewals, failed charges, cancellations).
 * The request body is the raw Buffer, because the signature is computed over the exact bytes.
 */
export const razorpayWebhook = async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
        throw new AppError('Webhook is not configured', 503);
    }
    if (
        !Buffer.isBuffer(req.body) ||
        !signaturesMatch(sign(secret, req.body), req.get('x-razorpay-signature'))
    ) {
        throw new AppError('Invalid webhook signature', 400);
    }

    const { event, payload } = JSON.parse(req.body.toString('utf8'));
    const subscriptionId = payload?.subscription?.entity?.id;
    const status = WEBHOOK_STATUS[event];

    if (status && subscriptionId) {
        // Events may arrive out of order, so ended subscriptions are left alone.
        await User.updateOne(
            { 'subscription.id': subscriptionId, 'subscription.status': { $nin: ENDED_STATES } },
            { 'subscription.status': status }
        );
    }

    res.status(200).json({ success: true });
};

async function getPlanAmount() {
    try {
        const plan = await payments.run((razorpay) => razorpay.plans.fetch(process.env.RAZORPAY_PLAN_ID));
        return plan.item.amount / 100; // paise to rupees
    } catch {
        return null;
    }
}

/**
 * @ALL_PAYMENTS
 * Fetches and returns the payment records for all subscriptions, with monthly payment statistics.
 */
export const allPayments = async (req, res) => {
    const count = Math.min(Math.max(Number.parseInt(req.query.count, 10) || 10, 1), 100);
    const skip = Math.max(Number.parseInt(req.query.skip, 10) || 0, 0);

    const subscriptions = await payments.run((razorpay) => razorpay.subscriptions.all({ count, skip }));

    // Subscriptions that were opened at checkout but never paid are not sales.
    const paid = subscriptions.items.filter((item) => item.paid_count > 0 && item.start_at);

    const finalMonths = Object.fromEntries(MONTHS.map((month) => [month, 0]));
    for (const item of paid) {
        // start_at is unix time in seconds
        finalMonths[MONTHS[new Date(item.start_at * 1000).getMonth()]] += 1;
    }

    const planAmount = await getPlanAmount();
    const billedCycles = paid.reduce((total, item) => total + item.paid_count, 0);

    res.status(200).json({
        success: true,
        message: 'All payments',
        allPayments: subscriptions,
        finalMonths,
        monthlySalesRecord: Object.values(finalMonths),
        paidSubscriptions: paid.length,
        totalRevenue: planAmount === null ? null : billedCycles * planAmount,
    });
};
