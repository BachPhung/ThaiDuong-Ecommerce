import { ReactNode } from "react";

/**
 * Shared page container: one max width + one horizontal padding scale so
 * content edges line up across pages, navbar and footer.
 */
const Container = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={`mx-auto w-full max-w-[1400px] px-4 md:px-8 lg:px-16 ${className}`}
  >
    {children}
  </div>
);

export default Container;
