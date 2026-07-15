"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  IoCheckmark,
  IoChevronDown,
  IoClose,
  IoFilter,
  IoSearch,
} from "react-icons/io5";
import { matchesSearch } from "@/lib/searchText";

type FilterOption = {
  value: string;
  label: string;
  originalValue?: string;
};

type FilterConfig = {
  key: string;
  label: string;
  options: FilterOption[];
};

type SortOption = {
  value: string;
  label: string;
};

const sortOptions: SortOption[] = [
  { value: "", label: "Sắp xếp theo" },
  { value: "desc lastUpdated", label: "Mới -> Cũ" },
  { value: "asc lastUpdated", label: "Cũ -> Mới" },
  { value: "asc name", label: "Tên sản phẩm A-Z" },
  { value: "desc name", label: "Tên sản phẩm Z-A" },
];

type FilterPanelProps = {
  filters: FilterConfig[];
  selectedByKey: Record<string, string[]>;
  onToggle: (filterKey: string, value: string) => void;
  isPending?: boolean;
};

/**
 * Single "Bộ lọc" entry point holding every filter group (brand, price,
 * product options). A search box at the top narrows the options
 * (diacritic-insensitive, same matcher as the site search) so long lists —
 * e.g. many brands — stay pickable.
 */
function FilterPanel({
  filters,
  selectedByKey,
  onToggle,
  isPending,
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const totalSelected = filters.reduce(
    (sum, filter) => sum + (selectedByKey[filter.key]?.length || 0),
    0
  );

  // A group stays whole when its own label matches; otherwise only the
  // options matching the query remain. Empty groups disappear.
  const trimmedQuery = query.trim();
  const visibleGroups = filters
    .map((filter) => ({
      filter,
      options:
        trimmedQuery && !matchesSearch(filter.label, trimmedQuery)
          ? filter.options.filter((option) =>
              matchesSearch(option.label, trimmedQuery)
            )
          : filter.options,
    }))
    .filter((group) => group.options.length > 0);

  const toggleOpen = () => {
    setIsOpen(!isOpen);
    setQuery("");
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={toggleOpen}
        className={`
          flex min-h-[44px] items-center gap-2 px-4 py-2.5 rounded border transition-all
          ${
            totalSelected > 0
              ? "bg-primary text-white border-primary"
              : "bg-white text-gray-700 border-gray-300 hover:border-gray-400"
          }
          ${isPending ? "opacity-70" : ""}
        `}
      >
        <IoFilter aria-hidden />
        <span className="text-sm font-medium">
          Bộ lọc
          {totalSelected > 0 && ` (${totalSelected})`}
        </span>
        <IoChevronDown
          aria-hidden
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <>
          {/* Backdrop for the mobile bottom sheet */}
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setIsOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-xl bg-white shadow-lg md:absolute md:inset-x-auto md:bottom-auto md:left-0 md:top-full md:mt-2 md:min-w-[280px] md:max-w-[calc(100vw-2rem)] md:rounded-xl md:border md:border-gray-200">
            <div className="flex items-center justify-between border-b border-gray-100 py-1 pl-4 pr-1">
              <span className="text-sm font-semibold text-gray-800">
                Bộ lọc
              </span>
              <button
                type="button"
                aria-label="Đóng bộ lọc"
                onClick={() => setIsOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded text-gray-500 transition-colors hover:text-gray-700"
              >
                <IoClose className="text-xl" />
              </button>
            </div>

            <div className="border-b border-gray-100 p-3">
              <div className="flex items-center gap-2 rounded border border-gray-300 px-3 focus-within:border-primary">
                <IoSearch aria-hidden className="shrink-0 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm nhanh trong bộ lọc…"
                  aria-label="Tìm nhanh trong bộ lọc"
                  className="min-h-[42px] w-full text-sm text-gray-700 outline-none placeholder:text-gray-400"
                />
              </div>
            </div>

            <div className="max-h-[50vh] overflow-y-auto py-2 md:max-h-[60vh]">
              {visibleGroups.length === 0 && (
                <p className="px-4 py-3 text-sm text-gray-500">
                  Không tìm thấy bộ lọc phù hợp cho “{trimmedQuery}”
                </p>
              )}
              {visibleGroups.map(({ filter, options }) => (
                <div key={filter.key} className="py-1">
                  <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {filter.label}
                  </p>
                  {options.map((option) => (
                    <label
                      key={option.value}
                      className="flex min-h-[44px] items-center gap-3 px-4 py-2 hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={(selectedByKey[filter.key] || []).includes(
                          option.value
                        )}
                        onChange={() => onToggle(filter.key, option.value)}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <span className="text-sm text-gray-700">
                        {option.label}
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

type SortDropdownProps = {
  value: string;
  onChange: (value: string) => void;
};

function SortDropdown({ value, onChange }: SortDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedLabel =
    sortOptions.find((opt) => opt.value === value)?.label || "Sắp xếp theo";

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-[44px] items-center gap-2 px-4 py-2.5 rounded bg-primary text-white transition-colors hover:bg-primary-light"
      >
        <span className="text-sm font-medium">{selectedLabel}</span>
        <IoChevronDown
          aria-hidden
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 bg-primary rounded-xl shadow-lg z-50 min-w-[200px] max-w-[calc(100vw-2rem)] overflow-hidden">
          {sortOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`
                flex w-full min-h-[44px] items-center gap-2 text-left px-4 py-2.5 text-sm transition-colors
                ${
                  value === option.value
                    ? "text-white bg-primary-dark"
                    : "text-white/80 hover:text-white hover:bg-primary-light"
                }
              `}
            >
              {value === option.value && (
                <IoCheckmark aria-hidden className="shrink-0" />
              )}
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type FilterProps = {
  filters?: FilterConfig[];
};

type FilterState = Record<string, string[]>;

const getInitialFilterState = (
  filters: FilterConfig[],
  searchParams: URLSearchParams
): FilterState => {
  const state: FilterState = {};
  for (const filter of filters) {
    const value = searchParams.get(filter.key);
    state[filter.key] = value ? value.split(",") : [];
  }
  return state;
};

const Filter = ({ filters = [] }: FilterProps) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { replace } = useRouter();
  const [isPending, startTransition] = useTransition();

  const initialState = useMemo(
    () => getInitialFilterState(filters, searchParams),
    [filters, searchParams]
  );

  const [localFilterState, setLocalFilterState] =
    useState<FilterState>(initialState);
  const [localSort, setLocalSort] = useState(searchParams.get("sort") || "");

  useEffect(() => {
    setLocalFilterState(getInitialFilterState(filters, searchParams));
    setLocalSort(searchParams.get("sort") || "");
  }, [searchParams, filters]);

  const handleToggleFilter = useCallback(
    (filterKey: string, value: string) => {
      const currentValues = localFilterState[filterKey] || [];

      let newValues: string[];
      if (currentValues.includes(value)) {
        newValues = currentValues.filter((v) => v !== value);
      } else {
        newValues = [...currentValues, value];
      }

      setLocalFilterState((prev) => ({
        ...prev,
        [filterKey]: newValues,
      }));

      startTransition(() => {
        const params = new URLSearchParams(searchParams);
        if (newValues.length > 0) {
          params.set(filterKey, newValues.join(","));
        } else {
          params.delete(filterKey);
        }
        params.delete("page");
        replace(`${pathname}?${params.toString()}`);
      });
    },
    [localFilterState, searchParams, pathname, replace]
  );

  const handleClearAllFilters = useCallback(() => {
    setLocalFilterState(
      Object.fromEntries(filters.map((filter) => [filter.key, []]))
    );

    startTransition(() => {
      const params = new URLSearchParams(searchParams);
      filters.forEach((filter) => params.delete(filter.key));
      params.delete("page");
      replace(`${pathname}?${params.toString()}`);
    });
  }, [filters, searchParams, pathname, replace]);

  const handleSortChange = useCallback(
    (value: string) => {
      setLocalSort(value);

      startTransition(() => {
        const params = new URLSearchParams(searchParams);
        if (value) {
          params.set("sort", value);
        } else {
          params.delete("sort");
        }
        params.delete("page");
        replace(`${pathname}?${params.toString()}`);
      });
    },
    [searchParams, pathname, replace]
  );

  const selectedChips = useMemo(
    () =>
      filters.flatMap((filter) =>
        (localFilterState[filter.key] || []).map((value) => ({
          filterKey: filter.key,
          value,
          label:
            filter.options.find((option) => option.value === value)?.label ??
            value,
        }))
      ),
    [filters, localFilterState]
  );

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {filters.length > 0 ? (
          <FilterPanel
            filters={filters}
            selectedByKey={localFilterState}
            onToggle={handleToggleFilter}
            isPending={isPending}
          />
        ) : (
          <div />
        )}
        <SortDropdown value={localSort} onChange={handleSortChange} />
      </div>

      {selectedChips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {selectedChips.map((chip) => (
            <button
              key={`${chip.filterKey}-${chip.value}`}
              type="button"
              onClick={() => handleToggleFilter(chip.filterKey, chip.value)}
              aria-label={`Bỏ lọc ${chip.label}`}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary/10 px-3.5 text-sm font-medium text-primary transition-colors hover:bg-primary/20 md:min-h-[36px]"
            >
              {chip.label}
              <IoClose aria-hidden />
            </button>
          ))}
          <button
            type="button"
            onClick={handleClearAllFilters}
            className="min-h-[44px] px-2 text-sm font-medium text-gray-500 underline-offset-2 transition-colors hover:text-primary hover:underline md:min-h-[36px]"
          >
            Xóa lọc
          </button>
        </div>
      )}
    </div>
  );
};

export default Filter;

export type { FilterConfig, FilterOption };
