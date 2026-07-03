"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { IoAddOutline, IoFlashOutline } from "react-icons/io5";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import FlashSaleDrawerForm from "@/components/admin/FlashSaleDrawerForm";
import {
  deleteFlashSaleAction,
  listFlashSalesAction,
} from "@/app/admin/flash-sales/actions";
import {
  FLASH_SALE_STATUS_LABEL,
  computeStatus,
  formatDateVN,
  formatDiscount,
} from "@/lib/flashSale";
import type {
  CategoryOption,
  FlashSale,
  FlashSaleStatus,
  ProductOption,
} from "@/app/admin/types";

const STATUS_STYLE: Record<FlashSaleStatus, string> = {
  UPCOMING: "bg-amber-100 text-amber-700",
  ONGOING: "bg-primary/10 text-primary",
  EXPIRED: "bg-stone-100 text-gray-500",
};

const StatusBadge = ({ status }: { status: FlashSaleStatus }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[status]}`}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
    {FLASH_SALE_STATUS_LABEL[status]}
  </span>
);

const FlashSalesClient = ({
  initialCampaigns,
  categories,
  products,
}: {
  initialCampaigns: FlashSale[];
  categories: CategoryOption[];
  products: ProductOption[];
}) => {
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<FlashSale | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  // Compute status against the client clock after mount to avoid SSR/CSR
  // hydration mismatches at a campaign's exact start/end moment.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const scopeLabel = useMemo(() => {
    const catCount = categories.length;
    return (c: FlashSale) =>
      c.scope === "PRODUCT"
        ? `Sản phẩm (${c.targetIds.length})`
        : `Danh mục (${c.targetIds.length}/${catCount})`;
  }, [categories.length]);

  const refresh = () =>
    startTransition(async () => {
      const res = await listFlashSalesAction();
      if (res.success) setCampaigns(res.data);
      else toast({ type: "error", message: res.error });
    });

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };
  const openEdit = (c: FlashSale) => {
    setEditing(c);
    setDrawerOpen(true);
  };

  const doDelete = async (id: string) => {
    const res = await deleteFlashSaleAction(id);
    setConfirmId(null);
    if (res.success) {
      toast({ type: "success", message: "Đã xoá campaign" });
      setCampaigns((list) => list.filter((c) => c.id !== id));
    } else {
      toast({ type: "error", message: res.error });
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-serif text-2xl text-gray-900">
            <IoFlashOutline className="text-accent-gold" />
            Khuyến mãi
          </h1>
          <p className="text-sm text-gray-500">
            {campaigns.length} campaign · giá sale tự áp dụng theo thời gian
          </p>
        </div>
        <Button onClick={openCreate}>
          <IoAddOutline /> Tạo campaign
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tên</th>
                <th className="px-4 py-3 font-medium">Phạm vi</th>
                <th className="px-4 py-3 font-medium">Giảm</th>
                <th className="px-4 py-3 font-medium">Bắt đầu</th>
                <th className="px-4 py-3 font-medium">Kết thúc</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {campaigns.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-400">
                    Chưa có campaign nào
                  </td>
                </tr>
              )}
              {campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-stone-50/60">
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {c.name}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{scopeLabel(c)}</td>
                  <td className="px-4 py-3 font-medium text-primary">
                    {formatDiscount(c.discountType, c.discountValue)}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {formatDateVN(c.startDate)}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {formatDateVN(c.endDate)}
                  </td>
                  <td className="px-4 py-3">
                    {now ? (
                      <StatusBadge
                        status={computeStatus(c.startDate, c.endDate, now)}
                      />
                    ) : (
                      <span className="text-xs text-gray-300">…</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {confirmId === c.id ? (
                        <>
                          <button
                            onClick={() => doDelete(c.id)}
                            className="rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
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
                            onClick={() => openEdit(c)}
                            className="rounded px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => setConfirmId(c.id)}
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
      </div>

      <FlashSaleDrawerForm
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        categories={categories}
        products={products}
        campaign={editing}
        onSaved={refresh}
      />
    </div>
  );
};

export default FlashSalesClient;
