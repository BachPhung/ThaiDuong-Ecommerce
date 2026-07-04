/**
 * Instant skeleton shown while the product detail page fetches data. Mirrors
 * the real layout (image left, info right) so navigation feels immediate and
 * there is no layout shift when the content arrives.
 */
export default function Loading() {
  return (
    <div className="min-h-screen bg-stone-100">
      <div className="px-4 md:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 lg:py-12">
        <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8 animate-pulse">
          {/* IMAGE */}
          <div className="w-full lg:w-[60%] xl:w-[65%] bg-white rounded-2xl border border-stone-200 shadow-sm p-4 md:p-6">
            <div className="h-[400px] md:h-[500px] lg:h-[600px] xl:h-[700px] rounded-md bg-stone-200" />
            <div className="mt-6 flex flex-wrap justify-center gap-4 md:gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 w-24 rounded-md bg-stone-200 md:h-28 md:w-28 lg:h-32 lg:w-32"
                />
              ))}
            </div>
          </div>

          {/* INFO */}
          <div className="w-full lg:w-[40%] xl:w-[35%] flex flex-col gap-6 bg-white rounded-2xl border border-stone-200 shadow-sm p-6 md:p-8">
            <div className="h-9 w-3/4 rounded bg-stone-200" />
            <div className="space-y-2">
              <div className="h-4 w-full rounded bg-stone-200" />
              <div className="h-4 w-5/6 rounded bg-stone-200" />
              <div className="h-4 w-2/3 rounded bg-stone-200" />
            </div>
            <div className="h-px bg-stone-100" />
            <div className="rounded-xl border border-stone-100 bg-stone-50 p-5">
              <div className="h-8 w-40 rounded bg-stone-200" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
