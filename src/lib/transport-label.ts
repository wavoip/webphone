import type { TransportKind } from "@wavoip/wavoip-api";

export const TRANSPORT_LABEL: Record<TransportKind, string> = {
  webrtc: "WebRTC",
  ws: "WSS",
};
