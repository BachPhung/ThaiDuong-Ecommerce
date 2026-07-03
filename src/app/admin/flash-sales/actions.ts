"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/adminAuth";
import {
  createCampaign,
  listCampaigns,
  removeCampaign,
  updateCampaign,
} from "@/lib/flashSaleRepo";
import type { ActionResult, FlashSale } from "../types";

async function requireAdmin(): Promise<void> {
  const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
  if (!(await verifySessionToken(token))) {
    throw new Error("Phiên đăng nhập admin không hợp lệ");
  }
}

function errMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

// No revalidatePath needed: the storefront renders dynamically (wixClientServer
// reads cookies()) and recomputes the flash-sale overlay on every request, so
// campaign changes take effect immediately without cache invalidation.

const formSchema = z
  .object({
    name: z.string().trim().min(1, "Tên campaign bắt buộc").max(100),
    scope: z.enum(["PRODUCT", "CATEGORY"]),
    targetIds: z
      .array(z.string().min(1))
      .min(1, "Chọn ít nhất một sản phẩm hoặc danh mục"),
    discountType: z.enum(["PERCENT", "AMOUNT"]),
    discountValue: z.number().positive("Giá trị giảm phải lớn hơn 0"),
    startDate: z.string().min(1, "Thiếu ngày bắt đầu"),
    endDate: z.string().min(1, "Thiếu ngày kết thúc"),
  })
  .refine(
    (d) => new Date(d.endDate).getTime() > new Date(d.startDate).getTime(),
    { message: "Ngày kết thúc phải sau ngày bắt đầu", path: ["endDate"] }
  )
  .refine((d) => d.discountType !== "PERCENT" || d.discountValue <= 100, {
    message: "Phần trăm giảm tối đa là 100%",
    path: ["discountValue"],
  });

export async function listFlashSalesAction(): Promise<
  ActionResult<FlashSale[]>
> {
  try {
    await requireAdmin();
    const data = await listCampaigns();
    return { success: true, data };
  } catch (e) {
    return { success: false, error: errMessage(e) };
  }
}

export async function createFlashSaleAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    const parsed = formSchema.parse(input);
    const id = await createCampaign(parsed);
    return { success: true, data: { id } };
  } catch (e) {
    return { success: false, error: errMessage(e) };
  }
}

export async function updateFlashSaleAction(
  id: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    if (!id) throw new Error("Thiếu id campaign");
    const parsed = formSchema.parse(input);
    await updateCampaign(id, parsed);
    return { success: true, data: { id } };
  } catch (e) {
    return { success: false, error: errMessage(e) };
  }
}

export async function deleteFlashSaleAction(
  id: string
): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!id) throw new Error("Thiếu id campaign");
    await removeCampaign(id);
    return { success: true, data: undefined };
  } catch (e) {
    return { success: false, error: errMessage(e) };
  }
}
