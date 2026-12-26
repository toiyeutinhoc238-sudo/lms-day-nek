import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { BsArrowCounterclockwise, BsCheckCircleFill, BsQuestionCircle, BsSend } from "react-icons/bs";
import { Link } from "react-router";

import { errorMessage } from "../Helpers/apiRequest";
import axiosInstance from "../Helpers/axiosinstance";
import { formatTime } from "../Helpers/time";
import { youTubeId, youTubeProblem } from "../Helpers/youtube";
import { TextAreaField } from "./FormFields";
import StopChat from "./StopChat";
import YouTubePlayer from "./YouTubePlayer";

const MAX_ANSWER_LENGTH = 2000;

/**
 * A lecture video that pauses at each stop point and asks its question.
 * Students cannot play or seek past a question they have not answered.
 * Teachers preview the same pauses, seek freely, and nothing they do is saved.
 */
function InteractiveVideo({ src, title, courseId, lectureId, isAdmin }) {
    const url = `/course/${courseId}/lectures/${lectureId}/stops`;
    // A <video>, or a YouTubePlayer that behaves like one.
    const videoRef = useRef(null);
    const youtube = youTubeId(src);
    const [load, setLoad] = useState({ status: "loading", stops: [] });
    const [attempt, setAttempt] = useState(0);
    const [active, setActive] = useState(null);
    const [answered, setAnswered] = useState(() => new Set());
    const [drafts, setDrafts] = useState({});
    const [sending, setSending] = useState(false);
    const [videoFailed, setVideoFailed] = useState(false);
    // Media events can arrive before React has re-rendered, so the handlers read these.
    const activeRef = useRef(null);
    const answeredRef = useRef(new Set());
    const lastTimeRef = useRef(-1);

    useEffect(() => {
        let cancelled = false;
        axiosInstance
            .get(url)
            .then(({ data }) => {
                if (cancelled) return;
                const done = new Set(data.stops.filter((stop) => stop.answered).map((stop) => stop._id));
                answeredRef.current = done;
                setAnswered(done);
                setLoad({ status: "ready", stops: data.stops });
            })
            .catch((failure) => {
                if (cancelled) return;
                setLoad({ status: "failed", stops: [], error: errorMessage(failure, "Không tải được câu hỏi của video") });
            });
        return () => {
            cancelled = true;
        };
    }, [url, attempt]);

    const pendingStop = () =>
        isAdmin ? undefined : load.stops.find((stop) => !answeredRef.current.has(stop._id));

    function show(stop) {
        activeRef.current = stop;
        setActive(stop);
    }

    function openStop(stop) {
        const video = videoRef.current;
        show(stop);
        video.pause();
        if (!isAdmin) {
            // A stop placed after the end of the video is asked when it ends.
            video.currentTime = Math.min(stop.timeSec, video.duration || stop.timeSec);
            // Only the time of opening is at stake; answering still works if this fails.
            // The chatbot reports it itself, to get the conversation back.
            if (!stop.chat) axiosInstance.post(`${url}/${stop._id}/open`).catch(() => {});
        }
        // The question is below the video, out of sight in full screen.
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen();
    }

    function checkTime() {
        const video = videoRef.current;
        if (video.seeking) return;
        const now = video.currentTime;
        const before = lastTimeRef.current;
        lastTimeRef.current = now;
        if (activeRef.current) return;

        const stop = isAdmin
            ? load.stops.find((item) => before < item.timeSec && now >= item.timeSec && now - before < 2)
            : pendingStop();
        if (stop && now >= stop.timeSec) openStop(stop);
    }

    function handlePlay() {
        const current = activeRef.current;
        if (!current) checkTime();
        // A finished conversation may stay open to be read; pressing play closes it.
        else if (answeredRef.current.has(current._id)) show(null);
        else videoRef.current.pause();
    }

    function handleSeeking() {
        const video = videoRef.current;
        const current = activeRef.current;
        // Going back to watch again closes the question; it returns when the video gets there.
        if (current && video.currentTime < Math.min(current.timeSec, video.duration) - 1) show(null);

        const stop = pendingStop();
        if (stop && video.currentTime > stop.timeSec + 0.25) video.currentTime = stop.timeSec;
    }

    function handleSeeked() {
        lastTimeRef.current = videoRef.current.currentTime;
        const stop = pendingStop();
        if (!activeRef.current && stop && videoRef.current.currentTime >= stop.timeSec) openStop(stop);
    }

    function handleEnded() {
        const stop = pendingStop();
        if (stop && !activeRef.current) openStop(stop);
    }

    function resume() {
        show(null);
        // The browser may refuse to start playback; the play button still works.
        videoRef.current.play().catch(() => {});
    }

    function markAnswered(stopId) {
        answeredRef.current = new Set(answeredRef.current).add(stopId);
        setAnswered(answeredRef.current);
    }

    const setDraft = (stopId, text) => setDrafts((current) => ({ ...current, [stopId]: text }));

    function watchAgain() {
        const from = active.reviewFromSec ?? 0;
        show(null);
        videoRef.current.currentTime = from;
        videoRef.current.play().catch(() => {});
    }

    async function onSubmit(event) {
        event.preventDefault();
        const stop = active;
        const answer = (drafts[stop._id] ?? "").trim();
        if (!answer) {
            toast.error("Em hãy nhập câu trả lời");
            return;
        }

        setSending(true);
        try {
            await axiosInstance.put(`${url}/${stop._id}/answer`, { answer });
            markAnswered(stop._id);
            resume();
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa gửi được câu trả lời, hãy thử lại"));
        } finally {
            setSending(false);
        }
    }

    function retry() {
        setLoad({ status: "loading", stops: [] });
        setAttempt((value) => value + 1);
    }

    // Without the stop points a student would watch straight past the questions, so wait for them.
    if (load.status !== "ready") {
        return (
            <div className="grid aspect-video w-full place-items-center bg-black p-6 text-center text-white">
                {load.status === "loading" ? (
                    <span className="loading loading-spinner loading-lg" aria-label="Đang tải video" />
                ) : (
                    <div className="space-y-3">
                        <p>{load.error}</p>
                        <button type="button" className="btn btn-primary" onClick={retry}>
                            Thử lại
                        </button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div>
            {youtube ? (
                <YouTubePlayer
                    ref={videoRef}
                    videoId={youtube}
                    title={title}
                    onPlay={handlePlay}
                    onTimeUpdate={checkTime}
                    onSeeking={handleSeeking}
                    onSeeked={handleSeeked}
                    onEnded={handleEnded}
                    onError={setVideoFailed}
                />
            ) : (
                <video
                    ref={videoRef}
                    src={src}
                    className="aspect-video w-full bg-black"
                    preload="metadata"
                    controls
                    playsInline
                    disablePictureInPicture
                    controlsList="nodownload"
                    onPlay={handlePlay}
                    onTimeUpdate={checkTime}
                    onSeeking={handleSeeking}
                    onSeeked={handleSeeked}
                    onEnded={handleEnded}
                    onError={() => setVideoFailed(true)}
                />
            )}

            {videoFailed && (
                <p role="alert" className="notice m-5 [--notice-colour:var(--color-error)]">
                    <span>
                        {youtube
                            ? `${youTubeProblem(videoFailed)} ${isAdmin ? "Hãy kiểm tra chế độ hiển thị và quyền nhúng của video trên YouTube." : "Hãy báo thầy cô."}`
                            : isAdmin
                              ? "Không phát được video. Có thể đã hết lưu lượng video tháng này (xem trang Quản trị), hoặc trình duyệt không hỗ trợ định dạng của video."
                              : "Không phát được video. Hãy tải lại trang; nếu vẫn không được, báo thầy cô."}
                    </span>
                </p>
            )}

            {active?.chat && (
                <StopChat
                    key={active._id}
                    url={url}
                    stop={active}
                    isAdmin={isAdmin}
                    draft={drafts[active._id] ?? ""}
                    onDraft={(text) => setDraft(active._id, text)}
                    onAnswered={() => markAnswered(active._id)}
                    onContinue={resume}
                    onWatchAgain={watchAgain}
                />
            )}

            {active && !active.chat && (
                <form
                    noValidate
                    onSubmit={onSubmit}
                    aria-label="Câu hỏi trong video"
                    className="animate-fade-up space-y-3 border-b border-base-300 bg-primary/8 p-5"
                >
                    <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                        <BsQuestionCircle aria-hidden="true" />
                        {active.title} · {formatTime(active.timeSec)}
                    </p>
                    <p className="whitespace-pre-line break-words text-lg font-medium">{active.question}</p>

                    {isAdmin ? (
                        <p className="text-sm text-base-content/70">
                            Bạn đang xem với quyền giáo viên: không cần trả lời và không lưu gì.
                        </p>
                    ) : (
                        <TextAreaField
                            key={active._id}
                            label="Câu trả lời của em (giáo viên sẽ đọc được)"
                            placeholder="Viết cả cách em suy nghĩ, không chỉ đáp số"
                            value={drafts[active._id] ?? ""}
                            maxLength={MAX_ANSWER_LENGTH}
                            onChange={(event) => setDraft(active._id, event.target.value)}
                            className="h-28"
                            autoFocus
                        />
                    )}
                    {!isAdmin && (
                        <p className="text-xs text-base-content/70">
                            <Link to="/privacy" target="_blank" className="link">
                                Quyền riêng tư
                            </Link>
                        </p>
                    )}

                    <div className="flex flex-wrap justify-between gap-2">
                        <button type="button" className="btn btn-sm border-base-300 bg-base-100" onClick={watchAgain}>
                            <BsArrowCounterclockwise aria-hidden="true" /> Xem lại đoạn này
                        </button>
                        {isAdmin ? (
                            <button type="button" className="btn btn-primary btn-sm" onClick={resume}>
                                Tiếp tục xem
                            </button>
                        ) : (
                            <button type="submit" className="btn btn-primary btn-sm" disabled={sending}>
                                {sending ? (
                                    <span className="loading loading-spinner loading-xs" />
                                ) : (
                                    <BsSend aria-hidden="true" />
                                )}
                                Gửi và xem tiếp
                            </button>
                        )}
                    </div>
                </form>
            )}

            {load.stops.length > 0 && (
                <p className="flex items-center gap-2 px-5 pt-4 text-sm text-base-content/70">
                    {isAdmin ? (
                        <>Điểm dừng: {load.stops.map((stop) => formatTime(stop.timeSec)).join(", ")}</>
                    ) : (
                        <>
                            <BsCheckCircleFill className="text-success" aria-hidden="true" />
                            Đã trả lời {load.stops.filter((stop) => answered.has(stop._id)).length}/{load.stops.length} câu
                            hỏi trong video
                        </>
                    )}
                </p>
            )}
        </div>
    );
}

export default InteractiveVideo;
