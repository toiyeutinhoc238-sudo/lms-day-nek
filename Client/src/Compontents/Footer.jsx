import { BsFacebook, BsInstagram, BsLinkedin, BsTwitter } from "react-icons/bs";

const SOCIAL = [
    { label: "Facebook", Icon: BsFacebook },
    { label: "Instagram", Icon: BsInstagram },
    { label: "LinkedIn", Icon: BsLinkedin },
    { label: "Twitter", Icon: BsTwitter },
];

function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer className="relative left-0 bottom-0 sm:h-[10vh] h-[15vh] py-5 sm:px-20 sm:pb-2 flex flex-col sm:flex-row items-center justify-between text-white bg-gray-900">
            <section>Copyright {year} | All rights reserved</section>
            <section className="flex items-center justify-center gap-5 text-2xl text-white">
                {/* Add the real profile addresses as href when the accounts exist. */}
                {SOCIAL.map(({ label, Icon }) => (
                    <a key={label} aria-label={label} className="hover:text-yellow-500 transition-all ease-in-out duration-300">
                        <Icon />
                    </a>
                ))}
            </section>
        </footer>
    );
}

export default Footer;
