export default function StatCard({ caption, icon: Icon, label, value }) {
  return (
    <article className="card border border-[#e5eaf0] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="card-body gap-3 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3fb] text-[#173b70]">
            <Icon aria-hidden="true" size={19} />
          </span>
          <span className="text-2xl font-semibold tracking-tight text-[#173b70] sm:text-3xl">
            {value}
          </span>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#242d39]">{label}</h3>
          <p className="mt-1 text-xs leading-5 text-[#7a8491]">{caption}</p>
        </div>
      </div>
    </article>
  );
}
