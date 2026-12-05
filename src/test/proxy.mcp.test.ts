import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/service/AuthService", () => ({
  authService: { validateAccessToken: vi.fn(), refresh: vi.fn(), clearAuthCookies: vi.fn() },
}));

import { proxy } from "@/proxy";

// No staff cookie on any of these requests.
const send = (path: string) => proxy(new NextRequest(`http://localhost${path}`, { method: "POST" }));

describe("proxy and platform authentication", () => {
  it.each(["login", "verify-email", "resend-verification", "refresh", "logout"])(
    "forwards POST /api/platform/auth/%s without a staff session",
    async (operation) => {
      const response = await proxy(new NextRequest(`http://localhost/api/platform/auth/${operation}`, {
        method: "POST",
        headers: { "x-user-id": "forged", "x-user-role": "OWNER", "x-business-id": "forged" },
      }));

      expect(response.headers.get("x-middleware-next")).toBe("1");
      expect(response.headers.get("x-middleware-request-x-user-id")).toBeNull();
      expect(response.headers.get("x-middleware-request-x-user-role")).toBeNull();
      expect(response.headers.get("x-middleware-request-x-business-id")).toBeNull();
    },
  );

  it.each([
    ["GET", "/api/platform/auth/login"],
    ["POST", "/api/platform/auth/login/extra"],
    ["POST", "/api/platform/businesses"],
  ])("keeps %s %s outside the handoff", async (method, path) => {
    const response = await proxy(new NextRequest(`http://localhost${path}`, { method }));

    expect(response.status).toBe(401);
    expect(response.headers.get("x-middleware-next")).toBeNull();
  });
});

describe("proxy and the MCP endpoint", () => {
  it("lets /api/mcp through without a staff cookie (the route checks its own token)", async () => {
    const response = await send("/api/mcp");

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it.each(["/api/mcp-tokens", "/api/mcp-tokens/22222222-2222-4222-8222-222222222222/revoke"])(
    "still requires the staff cookie on %s",
    async (path) => {
      const response = await send(path);

      expect(response.status).toBe(401);
    },
  );

  it("never forwards identity headers a caller sends to /api/mcp", async () => {
    const response = await proxy(new NextRequest("http://localhost/api/mcp", {
      method: "POST",
      headers: { "x-business-id": "someone-else", "x-user-role": "OWNER" },
    }));

    expect(response.headers.get("x-middleware-request-x-business-id")).toBeNull();
    expect(response.headers.get("x-middleware-request-x-user-role")).toBeNull();
  });

  it.each(["/api/mcp/" + "a".repeat(64), "/api/oauth/register", "/api/oauth/token"])(
    "lets %s through without a staff cookie",
    async (path) => {
      const response = await send(path);

      expect(response.headers.get("x-middleware-next")).toBe("1");
    },
  );

  it("still requires the owner's cookie for the Allow button (/api/oauth/authorize)", async () => {
    expect((await send("/api/oauth/authorize")).status).toBe(401);
  });

  it("sends a signed-out owner from the assistant sign-in screen to /login and back, request intact", async () => {
    const response = await proxy(new NextRequest("http://localhost/oauth/authorize?client_id=abc&state=x%20y"));

    expect(response.status).toBe(307);
    const login = new URL(response.headers.get("location")!);
    expect(login.pathname).toBe("/login");
    expect(login.searchParams.get("reason")).toBe("unauthorized");
    expect(login.searchParams.get("next")).toBe("/oauth/authorize?client_id=abc&state=x%20y");
  });

  it("adds no next to other screens' sign-in redirect", async () => {
    const response = await proxy(new NextRequest("http://localhost/dashboard/menu"));

    expect(new URL(response.headers.get("location")!).searchParams.has("next")).toBe(false);
  });
});
