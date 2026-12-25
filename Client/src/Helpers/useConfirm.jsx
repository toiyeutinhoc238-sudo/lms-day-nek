import { useState } from "react";

import ConfirmDialog from "../Compontents/ConfirmDialog";

/**
 * Asks the user before something that cannot be undone.
 * Render `dialog` somewhere on the page, then `if (await confirm({ ... }))`.
 */
export function useConfirm() {
    const [request, setRequest] = useState(null);

    const confirm = (options) => new Promise((resolve) => setRequest({ ...options, resolve }));

    function answer(value) {
        request.resolve(value);
        setRequest(null);
    }

    return [confirm, request && <ConfirmDialog {...request} onAnswer={answer} />];
}
