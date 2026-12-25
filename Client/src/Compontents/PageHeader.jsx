function PageHeader({ title, subtitle, actions }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
                {subtitle && <p className="mt-2 text-base-content/70">{subtitle}</p>}
            </div>
            {actions}
        </div>
    );
}

export default PageHeader;
