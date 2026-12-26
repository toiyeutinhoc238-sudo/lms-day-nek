const FIVE_MINUTES = 5 * 60_000;

/**
 * Render stops a free web service after 15 minutes without incoming requests, and whoever comes
 * next waits for it to start again, or gets an error page. A request to the service's public
 * address arrives from outside like any other, so sending one regularly keeps it awake.
 * It cannot wake a service that has already stopped, or prevent Render from restarting one.
 *
 * Returns a function that stops the requests.
 */
export default function keepAlive(url, { intervalMs = FIVE_MINUTES } = {}) {
    const timer = setInterval(async () => {
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
            await response.arrayBuffer(); // read to the end so that the connection is freed
            if (!response.ok) console.warn(`Keep-alive: ${url} answered ${response.status}`);
        } catch (error) {
            console.warn(`Keep-alive: ${url} did not answer (${error.message})`);
        }
    }, intervalMs);
    timer.unref(); // never the reason for the process to stay up
    return () => clearInterval(timer);
}
