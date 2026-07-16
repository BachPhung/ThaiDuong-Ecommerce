"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IoChevronDown } from "react-icons/io5";
import { useCategories } from "@/hooks/useCategories";
import { resolveCategoryGroups } from "@/lib/categoryGroups";

const LABEL = "DANH MỤC SẢN PHẨM";

/**
 * "DANH MỤC SẢN PHẨM" nav item that opens a full-width department panel.
 * Opens on hover, click and keyboard focus; closes on outside click, Escape and
 * mouse-leave. The trigger is a real <button aria-haspopup>; the panel links are
 * real <a>.
 */
const MegaMenu = ({
  itemClass,
  activeClass,
  inactiveClass,
}: {
  itemClass: string;
  activeClass: string;
  inactiveClass: string;
}) => {
  const { categories } = useCategories();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLLIElement>(null);

  // Flatten the category tree (roots + subs) so group defs can match by name.
  const groups = useMemo(() => {
    const flat = categories.flatMap((c) => [
      { name: c.name, slug: c.slug },
      ...c.subcategories.map((s) => ({ name: s.name, slug: s.slug })),
    ]);
    return resolveCategoryGroups(flat).filter((g) => g.categories.length > 0);
  }, [categories]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <li
      ref={wrapperRef}
      className="static md:relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        className={`${itemClass} ${open ? activeClass : inactiveClass}`}
      >
        {LABEL}
        <IoChevronDown
          className={`text-xs transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && groups.length > 0 && (
        <div className="absolute left-1/2 top-full z-50 w-screen -translate-x-1/2 px-4 md:px-8">
          <div className="mx-auto max-w-[1400px] rounded-b-xl border-t-2 border-accent-gold bg-white shadow-2xl">
            <div className="grid grid-cols-2 gap-x-8 gap-y-6 p-6 md:grid-cols-4 md:p-8">
              {groups.map((group) => (
                <div key={group.group}>
                  <p className="mb-2 border-b border-stone-100 pb-2 text-xs font-bold uppercase tracking-wide text-primary">
                    {group.group}
                  </p>
                  <ul className="flex flex-col">
                    {group.categories.map((cat) => (
                      <li key={cat.slug}>
                        <a
                          href={cat.href}
                          className="block py-1.5 text-sm text-stone-700 transition-colors hover:text-primary"
                        >
                          {cat.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </li>
  );
};

export default MegaMenu;
