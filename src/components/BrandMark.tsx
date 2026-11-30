export function BrandMark({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const nameSize =
    size === "lg" ? "text-4xl sm:text-5xl" : size === "sm" ? "text-lg" : "text-xl";
  const tagSize = size === "lg" ? "text-[0.7rem] tracking-[0.32em]" : "text-[0.58rem]";

  return (
    <span className={`brand-mark ${className}`}>
      <span className={`brand-name ${nameSize}`}>
        <span className="accent">SOW</span> Central
      </span>
      <span className="brand-rule animate-rule-grow" />
      <span className={`brand-tag ${tagSize}`}>Document Hub</span>
    </span>
  );
}
