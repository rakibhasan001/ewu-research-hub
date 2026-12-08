import { ArrowUpRight } from "lucide-react";

export default function DomainCard({ description, icon: Icon, title }) {
  return (
    <article className="card group border border-[#e5eaf0] bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#cbd8e8] hover:shadow-lg hover:shadow-[#173b70]/[0.06]">
      <div className="card-body p-5 sm:p-6">
        <div className="flex items-start justify-between">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3fb] text-[#173b70] transition group-hover:bg-[#173b70] group-hover:text-white">
            <Icon aria-hidden="true" size={22} strokeWidth={1.8} />
          </span>
          <ArrowUpRight
            aria-hidden="true"
            className="text-[#9aa4b1] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#173b70]"
            size={18}
          />
        </div>
        <h3 className="mt-5 text-base font-semibold leading-6 text-[#202833]">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-[#687383]">{description}</p>
      </div>
    </article>
  );
}
