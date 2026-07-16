"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  IoAddOutline,
  IoClose,
  IoReorderTwoOutline,
  IoSearchOutline,
} from "react-icons/io5";
import { useToast } from "@/components/ui/Toast";
import { saveHomepageConfigAction } from "@/app/admin/homepage-actions";
import { MAX_VISIBLE_RAILS, type RailConfig } from "@/lib/homepageRails";
import type { HomepageConfig } from "@/lib/homepageRails";
import type { SearchSuggestion } from "@/lib/searchText";

type Collection = { slug: string; name: string };

const SIDEBAR = [
  { label: "Tổng quan", href: "#" },
  { label: "Sản phẩm", href: "/admin/products" },
  { label: "Danh mục", href: "#" },
  { label: "Trang chủ", href: "/admin", active: true },
  { label: "Đơn hàng", href: "#" },
];

const HomepageRailsAdmin = ({
  initialConfig,
  collections,
}: {
  initialConfig: HomepageConfig;
  collections: Collection[];
}) => {
  const toast = useToast();
  const [rails, setRails] = useState<RailConfig[]>(() =>
    [...initialConfig.rails].sort((a, b) => a.order - b.order)
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productById, setProductById] = useState<Map<string, SearchSuggestion>>(
    new Map()
  );
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [pickerRailId, setPickerRailId] = useState<string | null>(null);

  // Load the product index once (reused by the picker + chip resolution).
  useEffect(() => {
    let active = true;
    fetch("/api/search-index")
      .then((r) => r.json())
      .then((d) => {
        if (!active || !Array.isArray(d?.data)) return;
        const list = d.data as SearchSuggestion[];
        setSuggestions(list);
        setProductById(new Map(list.map((s) => [s.id, s])));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Once products are known, silently drop pinned ids that no longer exist.
  useEffect(() => {
    if (productById.size === 0) return;
    setRails((rs) =>
      rs.map((r) => {
        const kept = r.pinnedProductIds.filter((id) => productById.has(id));
        return kept.length === r.pinnedProductIds.length
          ? r
          : { ...r, pinnedProductIds: kept };
      })
    );
  }, [productById]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const visibleCount = rails.filter((r) => r.visible).length;

  const patchRail = (id: string, patch: Partial<RailConfig>) => {
    setRails((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setDirty(true);
  };

  // --- rail drag-reorder ---
  const railDrag = useRef<number | null>(null);
  const moveRail = (from: number | null, to: number) => {
    if (from == null || from === to) return;
    setRails((rs) => {
      const next = [...rs];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDirty(true);
  };

  // --- pinned chip drag-reorder (within a rail) ---
  const chipDrag = useRef<{ railId: string; index: number } | null>(null);
  const moveChip = (railId: string, to: number) => {
    const d = chipDrag.current;
    if (!d || d.railId !== railId || d.index === to) return;
    setRails((rs) =>
      rs.map((r) => {
        if (r.id !== railId) return r;
        const next = [...r.pinnedProductIds];
        const [moved] = next.splice(d.index, 1);
        next.splice(to, 0, moved);
        return { ...r, pinnedProductIds: next };
      })
    );
    setDirty(true);
  };

  const addPinned = (railId: string, productId: string) => {
    setRails((rs) =>
      rs.map((r) =>
        r.id === railId && !r.pinnedProductIds.includes(productId)
          ? { ...r, pinnedProductIds: [...r.pinnedProductIds, productId] }
          : r
      )
    );
    setDirty(true);
  };

  const removePinned = (railId: string, productId: string) =>
    patchRail(railId, {
      pinnedProductIds:
        rails
          .find((r) => r.id === railId)
          ?.pinnedProductIds.filter((id) => id !== productId) ?? [],
    });

  const save = async () => {
    setSaving(true);
    const config: HomepageConfig = {
      rails: rails.map((r, i) => ({ ...r, order: i })),
    };
    const res = await saveHomepageConfigAction(config);
    setSaving(false);
    if (res.success) {
      setDirty(false);
      toast({ type: "success", message: "Đã lưu cấu hình trang chủ" });
    } else {
      toast({ type: "error", message: res.error });
    }
  };

  const pickerRail = rails.find((r) => r.id === pickerRailId) ?? null;

  return (
    <div className="min-h-screen bg-stone-100">
      {/* Topbar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-green px-4 py-3 text-white md:px-6">
        <div className="flex items-center gap-2 font-serif text-lg tracking-wide">
          <span className="grid h-8 w-8 place-items-center rounded bg-accent-gold text-primary-dark font-bold">
            TD
          </span>
          THÁI DƯƠNG · ADMIN
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="min-h-[40px] rounded bg-accent-gold px-5 font-bold text-primary-dark transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Đang lưu…" : "Lưu thay đổi"}
        </button>
      </header>

      <div className="mx-auto flex max-w-[1200px] gap-6 px-4 py-6 md:px-6">
        {/* Sidebar */}
        <aside className="hidden w-48 shrink-0 md:block">
          <nav className="flex flex-col gap-1">
            {SIDEBAR.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded px-3 py-2 text-sm font-medium ${
                  item.active
                    ? "bg-primary/10 text-primary"
                    : "text-stone-600 hover:bg-stone-200/60"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-stone-800">
            Khối &quot;Sản phẩm theo nhóm&quot;
          </h1>
          <p className="mb-5 text-sm text-stone-500">
            Kéo để sắp xếp · tối đa {MAX_VISIBLE_RAILS} nhóm hiển thị trên trang
            chủ
          </p>

          <div className="flex flex-col gap-4">
            {rails.map((rail, index) => {
              const pinned = rail.pinnedProductIds
                .map((id) => productById.get(id))
                .filter((p): p is SearchSuggestion => Boolean(p));
              const toggleDisabled = !rail.visible && visibleCount >= MAX_VISIBLE_RAILS;
              const options = collections.some((c) => c.slug === rail.collectionSlug)
                ? collections
                : [{ slug: rail.collectionSlug, name: rail.collectionSlug }, ...collections];

              return (
                <section
                  key={rail.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => moveRail(railDrag.current, index)}
                  className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <span
                      draggable
                      onDragStart={() => (railDrag.current = index)}
                      onDragEnd={() => (railDrag.current = null)}
                      className="cursor-grab text-stone-400 active:cursor-grabbing"
                      aria-label="Kéo để sắp xếp"
                      title="Kéo để sắp xếp"
                    >
                      <IoReorderTwoOutline className="text-xl" />
                    </span>
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-500">
                      NHÓM {index + 1}
                    </span>
                    <input
                      value={rail.title}
                      onChange={(e) => patchRail(rail.id, { title: e.target.value })}
                      placeholder="Tiêu đề khối"
                      className="min-w-0 flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    />
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-600">
                      <input
                        type="checkbox"
                        checked={rail.visible}
                        disabled={toggleDisabled}
                        onChange={(e) => patchRail(rail.id, { visible: e.target.checked })}
                        className="h-4 w-4 accent-primary disabled:opacity-40"
                      />
                      Hiện
                    </label>
                  </div>

                  <div className="mt-3">
                    <select
                      value={rail.collectionSlug}
                      onChange={(e) =>
                        patchRail(rail.id, { collectionSlug: e.target.value })
                      }
                      className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    >
                      {options.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {toggleDisabled && (
                    <p className="mt-2 text-xs text-amber-600">
                      Đã đạt tối đa {MAX_VISIBLE_RAILS} nhóm hiển thị — ẩn bớt một
                      nhóm khác để hiện nhóm này.
                    </p>
                  )}

                  {/* Pinned products */}
                  <p className="mb-2 mt-4 text-xs text-stone-500">
                    Sản phẩm hiển thị ({pinned.length}/{rail.maxItems}) — chọn từ
                    danh mục hoặc ghim thủ công
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {pinned.map((p, i) => (
                      <span
                        key={p.id}
                        draggable
                        onDragStart={() =>
                          (chipDrag.current = { railId: rail.id, index: i })
                        }
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => moveChip(rail.id, i)}
                        className="flex max-w-[240px] items-center gap-2 rounded-md border border-stone-200 bg-stone-50 py-1 pl-1 pr-2 text-sm"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.imageUrl || "/product.png"}
                          alt=""
                          className="h-7 w-7 shrink-0 rounded object-cover"
                        />
                        <span className="truncate text-stone-700">{p.name}</span>
                        <button
                          type="button"
                          aria-label={`Bỏ ${p.name}`}
                          onClick={() => removePinned(rail.id, p.id)}
                          className="shrink-0 text-stone-400 hover:text-red-600"
                        >
                          <IoClose />
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPickerRailId(rail.id)}
                      className="flex items-center gap-1 rounded-md border border-dashed border-stone-300 px-3 py-1.5 text-sm text-primary hover:border-primary hover:bg-primary/5"
                    >
                      <IoAddOutline /> Thêm sản phẩm
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        </main>
      </div>

      {/* Product picker modal */}
      {pickerRail && (
        <ProductPicker
          rail={pickerRail}
          suggestions={suggestions}
          onAdd={(id) => addPinned(pickerRail.id, id)}
          onClose={() => setPickerRailId(null)}
        />
      )}
    </div>
  );
};

const ProductPicker = ({
  rail,
  suggestions,
  onAdd,
  onClose,
}: {
  rail: RailConfig;
  suggestions: SearchSuggestion[];
  onAdd: (id: string) => void;
  onClose: () => void;
}) => {
  const [q, setQ] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pinned = new Set(rail.pinnedProductIds);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return suggestions
      .filter((s) => !pinned.has(s.id))
      .filter((s) => (term ? s.name.toLowerCase().includes(term) : true))
      .slice(0, 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, suggestions, rail.pinnedProductIds]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[10vh]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[70vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 p-4">
          <h2 className="font-semibold text-stone-800">Thêm sản phẩm — {rail.title}</h2>
          <button type="button" aria-label="Đóng" onClick={onClose}>
            <IoClose className="text-xl text-stone-400 hover:text-stone-700" />
          </button>
        </div>
        <div className="relative border-b border-stone-100 p-3">
          <IoSearchOutline className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm sản phẩm…"
            className="w-full rounded-md border border-stone-300 py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-stone-400">
              Không tìm thấy sản phẩm
            </p>
          )}
          {filtered.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onAdd(s.id)}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-[#f7f5f0]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.imageUrl || "/product.png"}
                alt=""
                className="h-9 w-9 shrink-0 rounded object-cover"
              />
              <span className="truncate text-sm text-stone-700">{s.name}</span>
              <IoAddOutline className="ml-auto shrink-0 text-primary" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HomepageRailsAdmin;
