import aboutMainImage from "../Assets/Images/aboutMainImage.webp";
import CarouselSlide from "../Compontents/CarouselSlide";
import { celebrities } from "../Constants/CelebrityData";
import HomeLayout from "../Layouts/HomeLayout";

function AboutUs() {
    return (
        <HomeLayout>
            <div className="lg:pl-20 pt-20 flex flex-col text-white min-h-[90vh]">
                <div className="flex flex-col lg:flex-row items-center gap-5 mx-10">
                    <section className="lg:w-1/2 space-y-10">
                        <h1 className="text-5xl text-yellow-500 font-semibold">Affordable and quality education</h1>
                        <p className="text-xl text-gray-200">
                            Our goal is to provide affordable quality education to the world. We are providing the
                            platform for aspiring teachers and students to share their skills, creativity and knowledge
                            with each other, to empower and contribute to the growth and wellness of mankind.
                        </p>
                    </section>
                    <div className="lg:w-1/2 flex justify-center">
                        <img
                            alt="Tree of learning with school supplies on its branches"
                            width="500"
                            height="500"
                            className="drop-shadow-2xl"
                            src={aboutMainImage}
                        />
                    </div>
                </div>

                <div className="w-[80vw] carousel lg:w-1/2 m-auto my-16">
                    {celebrities.map((celebrity) => (
                        <CarouselSlide {...celebrity} key={celebrity.slideNumber} totalSlides={celebrities.length} />
                    ))}
                </div>
            </div>
        </HomeLayout>
    );
}

export default AboutUs;
