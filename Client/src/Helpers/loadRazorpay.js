const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

let pending;

/** Loads the Razorpay checkout only when it is needed. Resolves to false if it cannot be loaded. */
export function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve(true);

    pending ??= new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = CHECKOUT_SCRIPT;
        script.onload = () => resolve(true);
        script.onerror = () => {
            script.remove();
            pending = undefined; // allow another attempt
            resolve(false);
        };
        document.body.appendChild(script);
    });

    return pending;
}
