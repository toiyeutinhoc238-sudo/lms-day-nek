import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BiRupee } from "react-icons/bi";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import { loadRazorpay } from "../../Helpers/loadRazorpay";
import HomeLayout from "../../Layouts/HomeLayout";
import { getRazorPayId, purchaseCourseBundle, verifyUserPayment } from "../../Redux/Slices/RazorpaySlice.js";

function Checkout() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { key: razorpayKey, subscription_id } = useSelector((state) => state.razorpay);
    const { role, data } = useSelector((state) => state.auth);
    const [preparing, setPreparing] = useState(false);

    const alreadyHasAccess = role === "ADMIN" || data?.subscription?.status === "active";

    const prepare = useCallback(async () => {
        setPreparing(true);
        loadRazorpay(); // warm up, so the payment window opens without delay
        await Promise.all([dispatch(getRazorPayId()), dispatch(purchaseCourseBundle())]);
        setPreparing(false);
    }, [dispatch]);

    useEffect(() => {
        if (!alreadyHasAccess) prepare();
    }, [alreadyHasAccess, prepare]);

    async function handleSubscription(event) {
        event.preventDefault();

        if (!razorpayKey || !subscription_id) {
            prepare(); // the earlier attempt failed; its error message has been shown
            return;
        }
        if (!(await loadRazorpay())) {
            toast.error("Could not load the payment window, please check your connection");
            return;
        }

        const paymentObject = new window.Razorpay({
            key: razorpayKey,
            subscription_id,
            name: "Coursify Pvt. Ltd.",
            description: "Subscription",
            theme: { color: "#F37258" },
            handler: async (response) => {
                const result = await dispatch(verifyUserPayment(response));
                navigate(result?.payload?.success ? "/checkout/success" : "/checkout/fail");
            },
        });
        paymentObject.open();
    }

    if (alreadyHasAccess) {
        return (
            <HomeLayout>
                <div className="min-h-[90vh] flex flex-col items-center justify-center gap-4 text-white px-4 text-center">
                    <h1 className="text-2xl font-semibold">You already have access to every course.</h1>
                    <Link to="/courses" className="btn btn-primary">
                        Browse courses
                    </Link>
                </div>
            </HomeLayout>
        );
    }

    return (
        <HomeLayout>
            <form onSubmit={handleSubscription} className="min-h-[90vh] flex items-center justify-center text-white">
                <div className="w-80 h-[26rem] flex flex-col justify-center shadow-[0_0_10px_black] rounded-lg relative">
                    <h1 className="bg-yellow-500 absolute top-0 w-full text-center py-4 text-2xl font-bold rounded-tl-lg rounded-tr-lg">
                        Subscription Bundle
                    </h1>
                    <div className="px-4 space-y-5 text-center">
                        <p className="text-[17px]">
                            This purchase will allow you to access all available course of our platform for
                            <span className="text-yellow-500 font-bold">
                                <br />1 Year duration
                            </span>{" "}
                            All the existing and new launched courses will be also available
                        </p>

                        <p className="flex items-center justify-center gap-1 text-2xl font-bold text-yellow-500">
                            <BiRupee />
                            <span>499</span> only
                        </p>
                        <div className="text-gray-200">
                            <p>100% refund on cancellation</p>
                            <p>* Terms and conditions applied *</p>
                        </div>
                        <button
                            type="submit"
                            disabled={preparing}
                            className="bg-yellow-500 hover:bg-yellow-600 transition-all ease-in-out duration-300 absolute bottom-0 w-full left-0 text-xl font-bold rounded-bl-lg rounded-br-lg py-2 disabled:opacity-60 disabled:cursor-wait"
                        >
                            {preparing ? "Preparing..." : "Buy now"}
                        </button>
                    </div>
                </div>
            </form>
        </HomeLayout>
    );
}

export default Checkout;
