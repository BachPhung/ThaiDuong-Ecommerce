"use client";

import { MouseEvent, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { IoAddOutline, IoLayersOutline, IoSearchOutline } from "react-icons/io5";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { Checkbox, Input, Select } from "@/components/ui/Field";
import Price from "@/components/ui/Price";
import { useToast } from "@/components/ui/Toast";
import ProductDrawerForm from "@/components/admin/ProductDrawerForm";
import BulkAddGrid from "@/components/admin/BulkAddGrid";
import BulkEditDrawer from "@/components/admin/BulkEditDrawer";
import SelectionBar from "@/components/admin/SelectionBar";
import TablePager from "@/components/admin/TablePager";
import {
  bulkDeleteProductsAction,
  deleteProductAction,
  listProductsAction,
} from "@/app/admin/actions";
import type { AdminProduct, CategoryOption } from "@/app/admin/types";

const PAGE_SIZE = 50;

const ProductsClient = ({
  initialProducts,
  categories,
}: {
  initialProducts: AdminProduct[];
  categories: CategoryOption[];
}) => {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  // Shift-click anchor tracked by product id so a changed search filter
  // can't silently move the anchor onto a different row.
  const lastToggledIdRef = useRef<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  const categoryName = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name]));
    return (id: string) => map.get(id) ?? id;
  }, [categories]);

  const productName = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p.name]));
    return (id: string) => map.get(id) ?? id;
  }, [products]);

  const refresh = () =>
    startTransition(async () => {
      const res = await listProductsAction();
      if (res.success) {
        setProducts(res.data);
        setSelected(
          (prev) =>
            new Set(
              Array.from(prev).filter((id) =>
                res.data.some((p) => p.id === id)
              )
            )
        );
      }
    });

  // Category dropdown: only categories that actually have products, with counts.
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products)
      for (const id of p.categoryIds)
        counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
  }, [products]);

  const categoryOptions = useMemo(
    () =>
      categories
        .filter((c) => (categoryCounts.get(c.id) ?? 0) > 0)
        .sort((a, b) => a.name.localeCompare(b.name, "vi")),
    [categories, categoryCounts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (!categoryFilter || p.categoryIds.includes(categoryFilter))
    );
  }, [products, search, categoryFilter]);

  // Pagination is derived; `safePage` clamps a stale page (after a delete,
  // refresh, or narrowing filter) so the table never renders a blank page.
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  // Changing a filter jumps back to the first page of the new result set.
  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };
  const changeCategory = (value: string) => {
    setCategoryFilter(value);
    setPage(1);
  };
  const goToPage = (next: number) => {
    setPage(next);
    tableRef.current?.scrollIntoView({ block: "start" });
  };

  const selectedInFiltered = filtered.filter((p) => selected.has(p.id)).length;
  const allFilteredSelected =
    filtered.length > 0 && selectedInFiltered === filtered.length;
  const outsideFilterCount = selected.size - selectedInFiltered;
  const anyOverlayOpen =
    drawerOpen || bulkOpen || bulkEditOpen || bulkConfirmOpen;

  // Esc clears the selection when no drawer/dialog is open.
  useEffect(() => {
    if (selected.size === 0 || anyOverlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(new Set());
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected.size, anyOverlayOpen]);

  const setIdsSelected = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });

  const onRowCheckboxClick = (e: MouseEvent<HTMLInputElement>, index: number) => {
    const id = filtered[index].id;
    const on = !selected.has(id);
    const anchorIndex = lastToggledIdRef.current
      ? filtered.findIndex((p) => p.id === lastToggledIdRef.current)
      : -1;
    if (e.shiftKey && anchorIndex !== -1) {
      const [from, to] =
        anchorIndex < index ? [anchorIndex, index] : [index, anchorIndex];
      setIdsSelected(
        filtered.slice(from, to + 1).map((p) => p.id),
        on
      );
    } else {
      setIdsSelected([id], on);
    }
    lastToggledIdRef.current = id;
  };

  const toggleAllFiltered = () => {
    setIdsSelected(
      filtered.map((p) => p.id),
      !allFilteredSelected
    );
    lastToggledIdRef.current = null;
  };

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };
  const openEdit = (p: AdminProduct) => {
    setEditing(p);
    setDrawerOpen(true);
  };

  const doDelete = async (id: string) => {
    const res = await deleteProductAction(id);
    setConfirmId(null);
    if (res.success) {
      toast({ type: "success", message: "Đã xoá sản phẩm" });
      setProducts((p) => p.filter((x) => x.id !== id));
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } else {
      toast({ type: "error", message: res.error });
    }
  };

  const doBulkDelete = async () => {
    const ids = Array.from(selected);
    setBulkDeleting(true);
    const res = await bulkDeleteProductsAction(ids);
    setBulkDeleting(false);
    setBulkConfirmOpen(false);

    if (!res.success) {
      toast({ type: "error", message: res.error });
      return;
    }
    const { total, succeeded, failures } = res.data;
    const failedIds = new Set(failures.map((f) => f.id));
    setProducts((prev) =>
      prev.filter((p) => !selected.has(p.id) || failedIds.has(p.id))
    );
    setSelected(failedIds);
    toast(
      failures.length === 0
        ? { type: "success", message: `Đã xoá ${total} sản phẩm` }
        : {
            type: "error",
            message: `Đã xoá ${succeeded}/${total} sản phẩm — mục lỗi vẫn được chọn`,
          }
    );
  };

  return (
    <div className={`mx-auto max-w-6xl ${selected.size > 0 ? "pb-24" : ""}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-gray-900">Sản phẩm</h1>
          <p className="text-sm text-gray-500">{products.length} sản phẩm</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <IoSearchOutline className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Tìm theo tên…"
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Lọc theo danh mục"
            value={categoryFilter}
            onChange={(e) => changeCategory(e.target.value)}
            className="w-auto min-w-[11rem]"
          >
            <option value="">Tất cả danh mục ({products.length})</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({categoryCounts.get(c.id)})
              </option>
            ))}
          </Select>
          <Button variant="secondary" onClick={() => setBulkOpen(true)}>
            <IoLayersOutline /> Thêm nhiều
          </Button>
          <Button onClick={openCreate}>
            <IoAddOutline /> Thêm sản phẩm
          </Button>
        </div>
      </div>

      <div
        ref={tableRef}
        className="scroll-mt-4 overflow-hidden rounded-xl border border-stone-200 bg-white"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <Checkbox
                    aria-label="Chọn tất cả sản phẩm trong kết quả lọc"
                    checked={allFilteredSelected}
                    indeterminate={selectedInFiltered > 0 && !allFilteredSelected}
                    disabled={filtered.length === 0}
                    onChange={toggleAllFiltered}
                  />
                </th>
                <th className="px-4 py-3 font-medium">Ảnh</th>
                <th className="px-4 py-3 font-medium">Tên</th>
                <th className="px-4 py-3 font-medium">Giá</th>
                <th className="px-4 py-3 font-medium">Danh mục</th>
                <th className="px-4 py-3 font-medium">Hiện</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-400">
                    Không có sản phẩm
                  </td>
                </tr>
              )}
              {pageItems.map((p, localIndex) => (
                <tr
                  key={p.id}
                  className={
                    selected.has(p.id)
                      ? "bg-primary/5 hover:bg-primary/10"
                      : "hover:bg-stone-50/60"
                  }
                >
                  <td className="px-4 py-3">
                    <Checkbox
                      aria-label={`Chọn ${p.name}`}
                      checked={selected.has(p.id)}
                      onClick={(e) => onRowCheckboxClick(e, pageStart + localIndex)}
                      readOnly
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-12 w-12 overflow-hidden rounded-md border border-stone-200 bg-stone-50">
                      {p.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.imageUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {p.name}
                      {!p.inStock && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
                          Hết hàng
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Price price={p.price} discountedPrice={p.discountedPrice} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {p.categoryIds.map((id) => (
                        <span
                          key={id}
                          className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-gray-600"
                        >
                          {categoryName(id)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-full ${
                        p.visible ? "bg-primary" : "bg-gray-300"
                      }`}
                      title={p.visible ? "Đang hiển thị" : "Đang ẩn"}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {confirmId === p.id ? (
                        <>
                          <button
                            onClick={() => doDelete(p.id)}
                            className="rounded px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700"
                          >
                            Xoá
                          </button>
                          <button
                            onClick={() => setConfirmId(null)}
                            className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100"
                          >
                            Huỷ
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => openEdit(p)}
                            className="rounded px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => setConfirmId(p.id)}
                            className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Xoá
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {isPending && (
          <div className="flex items-center justify-center gap-2 border-t border-stone-100 py-2 text-xs text-gray-400">
            <Spinner /> Đang tải lại…
          </div>
        )}
        <TablePager
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={goToPage}
        />
      </div>

      <SelectionBar
        count={selected.size}
        outsideFilterCount={outsideFilterCount}
        disabled={isPending || bulkDeleting}
        onClear={() => setSelected(new Set())}
        onEdit={() => setBulkEditOpen(true)}
        onDelete={() => setBulkConfirmOpen(true)}
      />

      <ConfirmDialog
        open={bulkConfirmOpen}
        title={`Xoá ${selected.size} sản phẩm?`}
        description={
          <>
            <p>
              Hành động này không thể hoàn tác. {selected.size} sản phẩm sẽ bị
              xoá vĩnh viễn khỏi website.
            </p>
            {selected.size > 100 && (
              <p className="mt-2">
                Trên 100 sản phẩm — hệ thống sẽ xử lý thành nhiều đợt, vui lòng
                đợi lâu hơn một chút.
              </p>
            )}
          </>
        }
        confirmLabel={`Xoá ${selected.size} sản phẩm`}
        busyLabel="Đang xoá…"
        busy={bulkDeleting}
        onConfirm={doBulkDelete}
        onClose={() => setBulkConfirmOpen(false)}
      />

      <BulkEditDrawer
        open={bulkEditOpen}
        onClose={() => setBulkEditOpen(false)}
        ids={Array.from(selected)}
        categories={categories}
        nameOf={productName}
        onApplied={(summary) => {
          setSelected(new Set(summary.failures.map((f) => f.id)));
          refresh();
        }}
      />

      <ProductDrawerForm
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        categories={categories}
        product={editing}
        onSaved={refresh}
      />
      <BulkAddGrid
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        categories={categories}
        onSaved={refresh}
      />
    </div>
  );
};

export default ProductsClient;
