import { afterEach, describe, expect, it, vi } from "vitest";

import { createAfricasTalkingProvider } from "@/features/notifications/provider";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("createAfricasTalkingProvider", () => {
  it("sends an SMS with apiKey header and form body", async () => {
    vi.stubEnv("AFRICASTALKING_USERNAME", "sandbox");
    vi.stubEnv("AFRICASTALKING_API_KEY", "test-key");
    vi.stubEnv("AFRICASTALKING_SENDER_ID", "RENTLEDGER");
    vi.stubEnv("AFRICASTALKING_ENV", "sandbox");

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        SMSMessageData: {
          Message: "Sent",
          Recipients: [{ status: "Success", messageId: "msg-1" }],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = createAfricasTalkingProvider();
    const result = await provider.send({ to: "+254712345678", message: "Hello" });

    expect(result.ok).toBe(true);
    expect(result.providerId).toBe("msg-1");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("sandbox.africastalking.com");
    expect(init.headers.apiKey).toBe("test-key");
    expect(init.body).toContain("username=sandbox");
    expect(init.body).toContain("to=%2B254712345678");
  });

  it("fails cleanly when the API rejects the request", async () => {
    vi.stubEnv("AFRICASTALKING_USERNAME", "sandbox");
    vi.stubEnv("AFRICASTALKING_API_KEY", "test-key");
    vi.stubEnv("AFRICASTALKING_ENV", "sandbox");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));

    const result = await createAfricasTalkingProvider().send({
      to: "+254712345678",
      message: "Hello",
    });
    expect(result.ok).toBe(false);
    expect(result.error).toBeDefined();
  });
});
