"use client";

import { useRouter } from "next/navigation";
import { IoSearch } from "react-icons/io5";

const SearchBar = () => {
  const router = useRouter();

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;

    if (name) {
      router.push(`/list?name=${encodeURIComponent(name)}`);
    }
  };

  return (
    <form
      className="flex items-center border border-gray-300 rounded-sm overflow-hidden bg-white"
      onSubmit={handleSearch}
    >
      <input
        type="text"
        name="name"
        placeholder="Từ khóa cần tìm"
        aria-label="Tìm kiếm sản phẩm"
        className="flex-1 px-4 py-2.5 text-sm outline-none text-gray-700 placeholder:text-gray-400"
      />
      <button
        type="submit"
        aria-label="Tìm kiếm"
        className="px-4 py-2.5 text-gray-500 hover:text-primary transition-colors border-l border-gray-200"
      >
        <IoSearch className="text-lg" />
      </button>
    </form>
  );
};

export default SearchBar;
