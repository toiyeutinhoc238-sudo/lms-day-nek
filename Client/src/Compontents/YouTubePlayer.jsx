import { useEffect, useImperativeHandle, useRef, useState } from "react";

import { loadYouTubeApi } from "../Helpers/youtube";

// The values of YT.PlayerState that matter here.
const ENDED = 0;
const PLAYING = 1;
const POLL_MS = 250;
const READY_TIMEOUT_MS = 20_000;

/**
 * A YouTube video that the lecture pages can treat like a <video> element: the ref has currentTime,
 * duration, seeking, play() and pause(), and the same events are reported. YouTube announces no
 * time or seek events, so the position is read several times a second.
 *
 * YouTube's terms forbid covering any part of its player, so nothing is drawn on top of it, it is
 * set in from rounded corners, and it is at least 200px high.
 */
function YouTubePlayer({ videoId, title, ref, onPlay, onTimeUpdate, onSeeking, onSeeked, onEnded, onError }) {
    const holder = useRef(null);
    const playerRef = useRef(null);
    // A seek this page asked for, until the player reports that it has arrived.
    const seekRef = useRef(null);
    const events = useRef({});
    const [phase, setPhase] = useState("loading"); // loading | shown | failed
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        events.current = { onPlay, onTimeUpdate, onSeeking, onSeeked, onEnded, onError };
    });

    useImperativeHandle(
        ref,
        () => ({
            get currentTime() {
                return seekRef.current?.to ?? playerRef.current?.getCurrentTime() ?? 0;
            },
            set currentTime(seconds) {
                const player = playerRef.current;
                // YouTube lands on the keyframe before the second asked for, so a tiny correction
                // would move further back instead.
                if (!player || Math.abs(this.currentTime - seconds) < 0.75) return;
                seekRef.current = { from: player.getCurrentTime(), to: seconds, at: Date.now() };
                player.seekTo(seconds, true);
            },
            get duration() {
                return playerRef.current?.getDuration() || NaN;
            },
            get seeking() {
                return seekRef.current !== null;
            },
            play() {
                // YouTube asks that a video started by the page is on screen.
                holder.current?.scrollIntoView({ block: "nearest" });
                playerRef.current?.playVideo();
                return Promise.resolve();
            },
            pause() {
                playerRef.current?.pauseVideo();
            },
        }),
        []
    );

    useEffect(() => {
        const box = holder.current;
        let player;
        let poll;
        let last = 0;
        let lastAt = 0;
        let closed = false;

        function close() {
            if (closed) return;
            closed = true;
            clearInterval(poll);
            clearTimeout(deadline);
            playerRef.current = null;
            seekRef.current = null;
            player?.destroy();
            box.replaceChildren();
        }

        // Without the player's API the stop points would not work, so the video is not shown at all.
        function fail() {
            close();
            setPhase("failed");
        }

        function readPosition() {
            const now = Date.now();
            const time = player.getCurrentTime() || 0;
            const expected = ((now - lastAt) / 1000) * (player.getPlaybackRate() || 1);
            lastAt = now;
            const seek = seekRef.current;
            if (seek) {
                // Still nearer to where it came from: not there yet.
                if (Math.abs(time - seek.to) >= Math.abs(time - seek.from) && now - seek.at < 3000) return;
                seekRef.current = null;
                last = time;
            } else if (time < last - 0.5 || time > last + expected + 1) {
                last = time;
                events.current.onSeeking?.();
                events.current.onSeeked?.();
            } else if (time !== last) {
                last = time;
                events.current.onTimeUpdate?.();
            }
        }

        const deadline = setTimeout(fail, READY_TIMEOUT_MS);
        loadYouTubeApi().then(
            (YT) => {
                if (closed) return;
                const frame = document.createElement("iframe");
                const query = new URLSearchParams({
                    enablejsapi: "1",
                    origin: window.location.origin,
                    playsinline: "1",
                    rel: "0",
                });
                frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?${query}`;
                frame.title = title;
                frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; web-share";
                frame.allowFullscreen = true;
                frame.referrerPolicy = "strict-origin-when-cross-origin";
                frame.className = "size-full";
                box.append(frame);
                setPhase("shown");
                player = new YT.Player(frame, {
                    events: {
                        onReady: () => {
                            if (closed) return;
                            clearTimeout(deadline);
                            playerRef.current = player;
                            lastAt = Date.now();
                            poll = setInterval(readPosition, POLL_MS);
                        },
                        onStateChange: ({ data }) => {
                            if (data === PLAYING) events.current.onPlay?.();
                            if (data === ENDED) events.current.onEnded?.();
                        },
                        onError: ({ data }) => {
                            // YouTube shows its own error screen; keep it.
                            clearTimeout(deadline);
                            events.current.onError?.(data);
                        },
                    },
                });
            },
            () => {
                if (!closed) fail();
            }
        );

        return close;
    }, [videoId, title, attempt]);

    function retry() {
        setPhase("loading");
        setAttempt((value) => value + 1);
    }

    return (
        <div className="p-2">
            <div className="relative aspect-video min-h-50 w-full bg-black">
                <div ref={holder} className="absolute inset-0" />
                {phase === "loading" && (
                    <div className="absolute inset-0 grid place-items-center text-white">
                        <span className="loading loading-spinner loading-lg" aria-label="Đang tải video" />
                    </div>
                )}
                {phase === "failed" && (
                    <div className="absolute inset-0 grid place-items-center p-4 text-center text-white">
                        <div className="space-y-3">
                            <p>Không kết nối được với YouTube. Hãy kiểm tra mạng, hoặc mạng này đang chặn YouTube.</p>
                            <button type="button" className="btn btn-primary btn-sm" onClick={retry}>
                                Thử lại
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default YouTubePlayer;
