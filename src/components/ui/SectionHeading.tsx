import type { ReactNode } from "react";

/**
 * Centered decorative section title (dot + gradient rule on each side).
 * Single source of truth for section headings across the site so every
 * section shares the same rhythm and styling.
 */
const SectionHeading = ({
  children,
  uppercase = false,
}: {
  children: ReactNode;
  uppercase?: boolean;
}) => {
  return (
    <div className="flex items-center justify-center gap-4 mb-10 md:mb-14">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-primary" />
        <span className="w-24 md:w-40 h-px bg-gradient-to-r from-primary/60 to-stone-300" />
      </div>
      <h2
        className={`text-xl md:text-2xl lg:text-3xl font-serif font-medium text-primary tracking-widest whitespace-nowrap ${
          uppercase ? "uppercase" : ""
        }`}
      >
        {children}
      </h2>
      <div className="flex items-center gap-2">
        <span className="w-24 md:w-40 h-px bg-gradient-to-l from-primary/60 to-stone-300" />
        <span className="w-2 h-2 rounded-full bg-primary" />
      </div>
    </div>
  );
};

export default SectionHeading;
