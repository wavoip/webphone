import { act, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CallConnectionAlert } from "@/components/CallConnectionAlert";
import { Middleware } from "@/middleware/Middleware";
import { MiddlewareProvider } from "@/middleware/react/hooks";
import { FakeCallActive, FakeWavoip } from "@/middleware/testing/FakeWavoip";
import { DebugProvider } from "@/providers/DebugProvider";

describe("CallConnectionAlert", () => {
  let middleware: Middleware;
  let call: FakeCallActive;

  beforeEach(() => {
    middleware = new Middleware({ wavoip: new FakeWavoip(["tok-1"]).asWavoip() }).init();
    render(
      <MiddlewareProvider middleware={middleware}>
        <DebugProvider>
          <CallConnectionAlert />
        </DebugProvider>
      </MiddlewareProvider>,
    );
    call = new FakeCallActive("call-1", "tok-1");
    act(() => middleware.store.getState().setActive(call));
  });

  it("warns when the ICE connection of the active call fails", () => {
    act(() => call.emitEvent("connectivityIssue", "ICE_CONNECTION_FAILED"));
    expect(screen.getByRole("alert").textContent).toMatch(/Conexão de mídia falhou/i);
  });

  it("stays silent for issues that also happen on working calls", () => {
    act(() => {
      call.emitEvent("connectivityIssue", "STUN_UNREACHABLE");
      call.emitEvent("connectivityIssue", "SYMMETRIC_NAT_SUSPECTED");
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("opens the diagnostics of the failed call", () => {
    act(() => call.emitEvent("connectivityIssue", "ICE_CONNECTION_FAILED"));
    act(() =>
      within(screen.getByRole("alert"))
        .getByRole("button", { name: /diagnóstico/i })
        .click(),
    );
    expect(middleware.store.getState().diagnosticsCallId).toBe("call-1");
  });

  it("stays dismissed for that call and warns again on the next one", () => {
    act(() => call.emitEvent("connectivityIssue", "ICE_CONNECTION_FAILED"));
    act(() =>
      within(screen.getByRole("alert"))
        .getByRole("button", { name: /fechar/i })
        .click(),
    );
    expect(screen.queryByRole("alert")).toBeNull();

    const next = new FakeCallActive("call-2", "tok-1");
    act(() => middleware.store.getState().setActive(next));
    expect(screen.queryByRole("alert")).toBeNull();
    act(() => next.emitEvent("connectivityIssue", "ICE_CONNECTION_FAILED"));
    expect(screen.getByRole("alert")).toBeDefined();
  });
});
