/** The centred card of the sign-in, sign-up and password pages. */
function AuthCard({ title, subtitle, children, footer }) {
    return (
        <section className="mx-auto w-full max-w-md px-4 py-10 sm:py-14">
            <div className="surface animate-fade-up p-6 sm:p-8">
                <div className="mb-6 text-center">
                    <img src="/favicon.svg" alt="" width="48" height="48" className="mx-auto mb-3 size-12" />
                    <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                    {subtitle && <p className="mt-1.5 text-sm text-base-content/70">{subtitle}</p>}
                </div>
                {children}
            </div>
            {footer && <p className="mt-5 text-center text-sm text-base-content/75">{footer}</p>}
        </section>
    );
}

export default AuthCard;
