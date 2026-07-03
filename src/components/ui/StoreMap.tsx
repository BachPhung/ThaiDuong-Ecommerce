/**
 * Embedded Google Map for the store location. Uses the keyless Maps embed
 * (no API key required); pass a human-readable address as `query`.
 */
const StoreMap = ({
  query,
  className = "",
}: {
  query: string;
  className?: string;
}) => {
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(
    query
  )}&z=15&output=embed`;

  return (
    <div className={`overflow-hidden rounded-xl border border-white/15 ${className}`}>
      <iframe
        title={`Bản đồ cửa hàng: ${query}`}
        src={src}
        className="h-full w-full"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    </div>
  );
};

export default StoreMap;
