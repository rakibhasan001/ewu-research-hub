export default function SectionHeading({
  description,
  eyebrow,
  id,
  title,
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#315b8e]">
        {eyebrow}
      </p>
      <h2
        className="text-3xl font-semibold tracking-[-0.035em] text-[#171717] sm:text-4xl"
        id={id}
      >
        {title}
      </h2>
      <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#687383] sm:text-base sm:leading-7">
        {description}
      </p>
    </div>
  );
}
