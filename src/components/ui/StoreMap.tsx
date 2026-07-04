"use client";

import { useState } from "react";
import { IoLocationSharp } from "react-icons/io5";

/**
 * Embedded Google Map for the store location. Uses the keyless Maps embed
 * (no API key required); pass a human-readable address as `query`.
 *
 * The Google embed itself takes ~1-2s to render, so a lightweight placeholder
 * is shown until the iframe's load event fires — avoiding a blank box that then
 * "pops" the map in. The iframe stays `loading="lazy"` so it only fetches once
 * scrolled near the footer.
 */
const StoreMap = ({
  query,
  className = "",
}: {
  query: string;
  className?: string;
}) => {
  const [loaded, setLoaded] = useState(false);
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(
    query
  )}&z=15&output=embed`;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/15 ${className}`}
    >
      {!loaded && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-stone-200 text-gray-500"
          aria-hidden
        >
          <IoLocationSharp className="animate-pulse text-2xl text-primary" />
          <span className="text-xs">Đang tải bản đồ…</span>
        </div>
      )}
      <iframe
        title={`Bản đồ cửa hàng: ${query}`}
        src={src}
        className="h-full w-full"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
};

export default StoreMap;
