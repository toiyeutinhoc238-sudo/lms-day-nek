import { BsMortarboardFill, BsPlayFill } from "react-icons/bs";

const ROWS = ["w-3/4", "w-2/3", "w-1/2"];

/** A drawing of a video lesson. Decoration only: it holds no text and no figures. */
function HeroArt() {
    return (
        <div aria-hidden="true" className="relative mx-auto hidden w-full max-w-md lg:block">
            <div className="absolute -inset-8 rounded-full bg-linear-to-tr from-primary/30 via-secondary/20 to-accent/20 blur-3xl" />

            <div className="surface animate-float relative p-3">
                <div className="flex gap-1.5 px-1 pb-3">
                    <span className="size-2.5 rounded-full bg-error/70" />
                    <span className="size-2.5 rounded-full bg-warning/70" />
                    <span className="size-2.5 rounded-full bg-success/70" />
                </div>
                <div className="grid aspect-video place-items-center rounded-field bg-linear-to-br from-primary to-secondary">
                    <span className="grid size-16 place-items-center rounded-full bg-white/95 text-3xl text-indigo-600 shadow-xl">
                        <BsPlayFill className="translate-x-0.5" />
                    </span>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-base-300">
                    <div className="h-full w-2/5 rounded-full bg-primary" />
                </div>
                <div className="mt-4 space-y-3 px-1 pb-2">
                    {ROWS.map((width, index) => (
                        <div key={width} className="flex items-center gap-3">
                            <span className={`size-7 rounded-full ${index === 0 ? "bg-primary/40" : "bg-base-300"}`} />
                            <span className={`h-2.5 rounded-full bg-base-300 ${width}`} />
                        </div>
                    ))}
                </div>
            </div>

            <div className="surface animate-float absolute -bottom-7 -left-10 flex items-center gap-3 px-4 py-3 [animation-delay:-3.5s]">
                <span className="grid size-10 place-items-center rounded-full bg-accent/20 text-lg text-accent">
                    <BsMortarboardFill />
                </span>
                <span className="space-y-2">
                    <span className="block h-2 w-24 rounded-full bg-base-content/25" />
                    <span className="block h-2 w-16 rounded-full bg-base-content/15" />
                </span>
            </div>
        </div>
    );
}

export default HeroArt;
