import { OAuthStrategy, RefreshToken, TokenRole, createClient } from "@wix/sdk";
import { products } from "@wix/stores";
import { categories } from "@wix/categories";
import { cookies } from "next/headers";

export const wixClientServer = async () => {
  let refreshToken: RefreshToken = {
    role: TokenRole.VISITOR,
    value: "",
  };

  try {
    const cookieStore = cookies();
    const refreshTokenCookie = cookieStore.get("refreshToken");
    if (refreshTokenCookie?.value) {
      try {
        refreshToken = JSON.parse(refreshTokenCookie.value);
      } catch (parseError) {
        console.log(parseError);
      }
    }
  } catch (e) {
    // Edge Runtime compatible error handling
    console.log(e);
  }

  const wixClient = createClient({
    modules: {
      products,
      categories,
    },
    auth: OAuthStrategy({
      clientId: process.env.NEXT_PUBLIC_WIX_CLIENT_ID!,
      tokens: {
        refreshToken,
        accessToken: { value: "", expiresAt: 0 },
      },
    }),
  });

  return wixClient;
};
