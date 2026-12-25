import toast from "react-hot-toast";

export const errorMessage = (error, fallback = "Something went wrong") =>
    error?.response?.data?.message || fallback;

/**
 * Runs an API call inside a thunk. Failures are rejected, so reducers never mistake them
 * for success, and the server's own message is what the user sees.
 * Pass `loading` to show progress and success toasts; leave it out for quiet reads.
 */
export async function apiRequest(call, { loading, success, error } = {}, thunkApi) {
    const request = call.then((response) => response.data);

    if (loading) {
        toast.promise(request, {
            loading,
            success: success ?? ((data) => data?.message),
            error: (failure) => errorMessage(failure, error),
        });
    }

    try {
        return await request;
    } catch (failure) {
        const message = errorMessage(failure, error);
        if (!loading) toast.error(message, { id: message });
        return thunkApi.rejectWithValue(message);
    }
}
