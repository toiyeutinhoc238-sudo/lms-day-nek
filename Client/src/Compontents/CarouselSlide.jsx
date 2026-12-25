// Scrolls the carousel itself; anchor links would also add entries to the browser history.
const goTo = (slideNumber) => {
    document
        .getElementById(`slide${slideNumber}`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
};

function CarouselSlide({ image, title, description, slideNumber, totalSlides }) {
    const previous = slideNumber === 1 ? totalSlides : slideNumber - 1;
    const next = (slideNumber % totalSlides) + 1;

    return (
        <div id={`slide${slideNumber}`} className="carousel-item relative w-full">
            <div className="w-full flex flex-col items-center justify-center gap-4 px-[15%]">
                <img
                    src={image}
                    alt={title}
                    loading="lazy"
                    className="w-40 h-40 object-cover rounded-full border-2 border-gray-400"
                />
                <p className="text-xl text-gray-200">{description}</p>
                <h3 className="text-2xl font-semibold">{title}</h3>
                <div className="absolute flex justify-between transform -translate-y-1/2 sm:left-5 sm:right-5 right-0 left-0 top-1/2">
                    <button type="button" aria-label="Previous quote" onClick={() => goTo(previous)} className="btn btn-circle">
                        ❮
                    </button>
                    <button type="button" aria-label="Next quote" onClick={() => goTo(next)} className="btn btn-circle">
                        ❯
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CarouselSlide;
