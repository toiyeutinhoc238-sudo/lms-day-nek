const HOSTS = new Set([
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtube-nocookie.com',
    'www.youtube-nocookie.com',
]);
const ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id in a YouTube address (watch, youtu.be, shorts, live or embed), or null. Same rules as the client's. */
export function youTubeId(address) {
    let url;
    try {
        const text = address.trim();
        url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
        return null;
    }
    const [first, second] = url.pathname.split('/').filter(Boolean);
    let id = null;
    if (url.hostname === 'youtu.be') id = first;
    else if (HOSTS.has(url.hostname)) {
        if (first === 'watch') id = url.searchParams.get('v');
        else if (['embed', 'shorts', 'live', 'v'].includes(first)) id = second;
    }
    return ID.test(id ?? '') ? id : null;
}

/** How a lecture that stays on YouTube is stored: `yt:` marks that there is no file of ours behind it. */
export const youTubeLecture = (id) => ({ public_id: `yt:${id}`, secure_url: `https://www.youtube.com/watch?v=${id}` });
