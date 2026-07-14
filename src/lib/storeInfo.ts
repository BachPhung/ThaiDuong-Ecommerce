/** Single source for the store's public contact info (NAP). */
export const STORE = {
  displayName: "Thái Dương",
  legalName: "Công Ty TNHH Dịch Vụ Thương Mại Tổng Hợp Thái Dương",
  address:
    "Ki ốt số 10 Đường Hoàng Xá, Xã Quốc Oai, Thành phố Hà Nội, Việt Nam",
  // Points to the business's Google Maps listing (not just the geocoded street)
  mapQuery:
    "Công Ty TNHH Dịch Vụ Thương Mại Tổng Hợp Thái Dương, Quốc Oai, Hà Nội",
  email: "thaiduong.ltd.co@gmail.com",
  phones: [
    { tel: "+84964662298", display: "0964 66 22 98", contact: "Mr. Dương" },
    { tel: "+84974498568", display: "0974 498 568", contact: "Mrs. Xuyến" },
  ],
  openingHours: "7:00 – 17:00, tất cả các ngày trong tuần",
  facebook: "https://www.facebook.com/profile.php?id=61585626531815",
} as const;
