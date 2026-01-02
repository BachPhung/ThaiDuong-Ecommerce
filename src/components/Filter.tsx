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

type FilterDropdownProps = {
  filter: FilterConfig;
  selectedValues: string[];
  onToggle: (filterKey: string, value: string) => void;
  isPending?: boolean;
};

function FilterDropdown({
  filter,
  selectedValues,
  onToggle,
  isPending,
}: FilterDropdownProps) {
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

  const hasSelection = selectedValues.length > 0;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-2 px-4 py-2.5 rounded-md border transition-all
          ${
            hasSelection
              ? "bg-gray-800 text-white border-gray-800"
              : "bg-white text-gray-700 border-gray-300 hover:border-gray-400"
          }
          ${isPending ? "opacity-70" : ""}
        `}
      >
        <span className="text-sm font-medium">
          {filter.label}
          {hasSelection && ` (${selectedValues.length})`}
        </span>
        <svg
          className={`w-4 h-4 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[180px]">
          <div className="py-2">
            {filter.options.map((option) => (
              <label
                key={option.value}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedValues.includes(option.value)}
                  onChange={() => onToggle(filter.key, option.value)}
                  className="w-4 h-4 rounded border-gray-300 text-gray-800 focus:ring-gray-500 cursor-pointer"
                />
                <span className="text-sm text-gray-700">{option.label}</span>
              </label>
            ))}
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="absolute -top-2 -right-2 w-6 h-6 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 transition-colors"
          >
            <svg
              className="w-3 h-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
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
        className="flex items-center gap-2 px-4 py-2.5 rounded-md bg-gray-800 text-white transition-all hover:bg-gray-700"
      >
        <span className="text-sm font-medium">{selectedLabel}</span>
        <svg
          className={`w-4 h-4 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 bg-gray-800 rounded-lg shadow-lg z-50 min-w-[180px] overflow-hidden">
          {sortOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`
                w-full text-left px-4 py-2.5 text-sm transition-colors
                ${
                  value === option.value
                    ? "text-white bg-gray-700"
                    : "text-gray-300 hover:text-white hover:bg-gray-700"
                }
              `}
            >
              {value === option.value && <span className="mr-2">✓</span>}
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

  const getSelectedValues = useCallback(
    (filterKey: string): string[] => {
      return localFilterState[filterKey] || [];
    },
    [localFilterState]
  );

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

  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap gap-3">
        {filters.map((filter) => (
          <FilterDropdown
            key={filter.key}
            filter={filter}
            selectedValues={getSelectedValues(filter.key)}
            onToggle={handleToggleFilter}
            isPending={isPending}
          />
        ))}
      </div>
      <SortDropdown value={localSort} onChange={handleSortChange} />
    </div>
  );
};

export default Filter;

export type { FilterConfig, FilterOption };
