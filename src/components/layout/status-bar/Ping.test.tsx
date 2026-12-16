import { act, render, screen, waitFor } from "@testing-library/react";
import type { CallStats } from "@wavoip/wavoip-api";
import { describe, expect, it } from "vitest";
import { Ping } from "@/components/layout/status-bar/Ping";
import { Middleware } from "@/middleware/Middleware";
import { MiddlewareProvider } from "@/middleware/react/hooks";
import { FakeCallActive, FakeWavoip } from "@/middleware/testing/FakeWavoip";
import { DebugProvider } from "@/providers/DebugProvider";
import { ShadowProvider } from "@/providers/ShadowRootProvider";

async function renderPing(transportKind: "webrtc" | "ws", change: (stats: CallStats) => void = () => {}) {
  const middleware = new Middleware({ wavoip: new FakeWavoip(["tok-1"]).asWavoip() }).init();
  const call = new FakeCallActive("call-1", "tok-1");
  call.type = "UNOFFICIAL";
  call.transportKind = transportKind;
  const stats = await call.getStats();
  change(stats);
  call.getStats = async () => stats;

  const root = document.body.appendChild(document.createElement("div"));
  const shadowRoot = document.createElement("div").attachShadow({ mode: "open" });
  render(
    <ShadowProvider root={root} shadowRoot={shadowRoot}>
      <MiddlewareProvider middleware={middleware}>
        <DebugProvider>
          <Ping call={call} />
        </DebugProvider>
      </MiddlewareProvider>
    </ShadowProvider>,
  );
  const trigger = screen.getByRole("button", { name: /Diagnóstico da chamada/i });
  return { call, trigger };
}

describe("Ping", () => {
  it.each([
    ["webrtc", "WebRTC"],
    ["ws", "WSS"],
  ] as const)("shows the %s transport next to the RTT", async (kind, label) => {
    const { trigger } = await renderPing(kind, (s) => {
      s.rtt.avg = 42;
    });
    await waitFor(() => expect(trigger.textContent).toBe(`42 ms${label}`));
  });

  it("does not show an unmeasured RTT as 0 ms", async () => {
    const { trigger } = await renderPing("webrtc");
    await act(async () => {});
    expect(trigger.textContent).toBe("—WebRTC");
  });

  it("shows the loss as a percentage of the packets of each direction", async () => {
    const { trigger } = await renderPing("webrtc", (s) => {
      s.tx.total = 200;
      s.tx.loss = 3;
      s.rx.total = 95;
      s.rx.loss = 5;
    });
    act(() => trigger.click());
    expect(await screen.findByText("3 (1.5%)")).toBeDefined();
    expect(screen.getByText("5 (5.0%)")).toBeDefined();
  });

  it("shows a negative loss, reported for duplicates, as no loss", async () => {
    const { trigger } = await renderPing("webrtc", (s) => {
      s.tx.total = 200;
      s.tx.loss = -2;
      s.rx.total = 95;
      s.rx.loss = 5;
    });
    act(() => trigger.click());
    expect(await screen.findByText("0 (0.0%)")).toBeDefined();
  });

  it("explains that there is no ICE on a WSS call", async () => {
    const { trigger } = await renderPing("ws");
    act(() => trigger.click());
    expect(await screen.findByText(/não usa ICE/i)).toBeDefined();
  });

  it("keeps the diagnostics open when the transport drops", async () => {
    const { call, trigger } = await renderPing("webrtc");
    act(() => trigger.click());
    await screen.findByRole("dialog");
    act(() => call.emitEvent("connectionStatus", "disconnected"));
    expect(screen.getByRole("dialog")).toBeDefined();
  });
});
