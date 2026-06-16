import { auth } from "@/lib/auth";

export const proxy = auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  // Protect /api/v1 routes
  if (pathname.startsWith("/api/v1") && !isLoggedIn) {
    return new Response(
      JSON.stringify({ error: "Unauthorized. Please authenticate." }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});

export default proxy;

export const config = {
  matcher: ["/api/v1/:path*"],
};
