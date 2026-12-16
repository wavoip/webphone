---
description: Telas de diagnóstico para investigar problemas de chamada e gerar relatórios para o suporte.
icon: stethoscope
---

# Diagnóstico de chamada

O Webphone expõe duas superfícies de diagnóstico complementares:

1. **Diagnóstico geral** — aba **Diagnóstico** dentro de **Configurações**. Reúne informações do ambiente, o transporte das últimas chamadas e o histórico de eventos `iceDiagnostics` e `connectivityIssue` emitidos pelo `@wavoip/wavoip-api` ao longo da sessão.
2. **Diagnóstico por chamada** — diálogo aberto clicando no indicador de ping (canto inferior esquerdo) durante uma chamada ativa. Mostra o transporte, estatísticas em tempo real, ICE e problemas filtrados pelo `id` da chamada atual.

## Diagnóstico geral

### Como abrir

1. Clique no ícone de engrenagem para abrir **Configurações**.
2. Selecione a aba **Diagnóstico**.

### Cabeçalho

O topo da tela fica fixo durante a rolagem e mostra:

* Um *pill* com a versão atual do webphone (`v X.Y.Z`).
* O botão **Copiar relatório**, que envia para a área de transferência um JSON com todas as seções já carregadas.

### Seções

| Seção                          | Conteúdo                                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Navegador**                  | `User-Agent` completo. Útil para identificar versão de Chromium/Firefox/Safari.                                                                   |
| **Rede**                       | Estado online (com indicador colorido), tipo de conexão (`4g`, `wifi`...), downlink estimado e RTT (quando o navegador expõe).                    |
| **Áudio**                      | Permissão atual do microfone, contagem de entradas/saídas.                                                                                        |
| **Reachability STUN**          | Botão para testar os STUNs padrão em paralelo via `runStunProbe`. Após executar, exibe **Testado em** seguido do timestamp formatado e o resultado por servidor (reachable/latência). |
| **Chamadas recentes**          | Lista as últimas chamadas atendidas (até 20) com timestamp, `id`, tipo (`OFFICIAL`/`UNOFFICIAL`) e o transporte que levou o áudio (`WebRTC` ou `WSS`). |
| **Diagnósticos ICE recentes**  | Lista os últimos eventos `iceDiagnostics` (até 20) com timestamp formatado e o `id` da chamada que os emitiu.                                     |
| **Problemas recentes**         | Lista as últimas ocorrências de `connectivityIssue` (até 20), com timestamp, `id` da chamada e o código do problema.                              |

### Banner em chamada

Quando a conexão de mídia de uma chamada ativa falha (`ICE_CONNECTION_FAILED`), o Webphone exibe um banner traduzido (pt-BR / en / es) com a opção **Abrir diagnóstico**, que abre o [diagnóstico daquela chamada](#diagnostico-por-chamada). Os outros `connectivityIssue` podem ocorrer em chamadas que funcionam, então aparecem só em **Problemas recentes**.

### Schema do relatório

O botão **Copiar relatório** copia um JSON com a forma:

```json
{
  "generatedAt": "2026-05-29T13:00:00.000Z",
  "versions": { "webphone": "1.4.4" },
  "system": {
    "userAgent": "...",
    "online": true,
    "network": { "effectiveType": "4g", "downlinkMbps": 10, "rttMs": 50 },
    "audioInputs": [],
    "audioOutputs": [],
    "microphonePermission": "granted"
  },
  "stunResults": {
    "at": 1717012345678,
    "results": [
      { "server": "stun:stun.l.google.com:19302", "reachable": true, "latencyMs": 42 }
    ]
  },
  "recentCalls": [
    { "at": 1717012345678, "callId": "abc-123", "type": "UNOFFICIAL", "transportKind": "webrtc" }
  ],
  "recentIceDiagnostics": [
    {
      "at": 1717012345678,
      "callId": "abc-123",
      "diag": {
        "gatheringDurationMs": 240,
        "gatheringTimedOut": false,
        "candidatesByType": { "host": 2, "srflx": 1, "prflx": 0, "relay": 0 },
        "stunReached": true,
        "turnReached": false
      }
    }
  ],
  "recentIssues": [
    { "at": 1717012345678, "callId": "abc-123", "issue": "STUN_UNREACHABLE" }
  ]
}
```

## Diagnóstico por chamada

Quando há uma chamada ativa, o canto inferior esquerdo exibe um botão **Ping** com o RTT estimado, a força do sinal e o transporte da chamada (`WebRTC` ou `WSS`). Enquanto o RTT não foi medido, aparece `—`. Clicar nele abre o diálogo **Diagnóstico da chamada** com cinco seções, todas filtradas pelo `id` da chamada atual:

| Seção                       | Conteúdo                                                                                                                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Transporte**              | Tipo da chamada e o transporte que leva o áudio (`call.transportKind`): `WebRTC` ou `WSS`. Uma chamada não oficial usa WebRTC quando o dispositivo suporta; o WSS é o relay, depreciado. |
| **Estatísticas em tempo real** | Pull a cada 200 ms via `call.getStats()` (a partir do `@wavoip/wavoip-api` 2.6 — os eventos `stats` / `serverStats` foram depreciados). RTT mín/méd/máx (ms); TX/RX com pacotes, kB, pacotes perdidos e o percentual, bitrate (kbps); jitter de RX (ms); e latência de saída do `audio_context` (ms). Para chamadas `UNOFFICIAL`, pacotes, kB e perda vêm do servidor e são da perna do WhatsApp; o RTT é o da perna do cliente, medido pelo navegador no WebRTC e pelo servidor no WSS. |
| **Níveis de áudio**         | Barras TX (microfone) e RX (alto-falante) animadas via `requestAnimationFrame` lendo `call.audioAnalyserOut` e `call.audioAnalyserIn` diretamente — sem custo de `getStats()`. RMS do `getFloatTimeDomainData` mapeado a 0–100%. |
| **ICE**                     | Último payload `iceDiagnostics` recebido para a chamada. Graças ao replay-on-subscribe do `@wavoip/wavoip-api`, o estado completo aparece mesmo abrindo o diálogo após a chamada já ter conectado. Uma chamada por WSS não usa ICE, e a seção diz isso.                |
| **Problemas recentes**      | Lista de `connectivityIssue` da chamada atual, com timestamp formatado.                                                                                                                                          |

## Indicador de reconexão

Durante uma chamada ativa, se a perna de mídia do WhatsApp cair temporariamente, o `@wavoip/wavoip-api` emite o evento `status` com o valor `"DISCONNECTED"`. Nesse momento a tela de chamada:

* substitui o cronômetro pelo texto **Reconectando** (traduzido em pt-BR / en / es); e
* toca um som de reconexão em loop (com 3 s de intervalo entre repetições).

Quando a mídia se restabelece (`status === "ACTIVE"`), o texto volta a exibir a duração e o som para. A chamada **não** é encerrada durante a queda — é uma condição transitória de transporte, distinta do indicador de **Ping** (que reflete o transporte local do próprio cliente).

## Catálogo de problemas

Para a descrição detalhada de cada `connectivityIssue` (`STUN_UNREACHABLE`, `ICE_GATHERING_TIMEOUT`, `ICE_CONNECTION_FAILED`, `NO_HOST_CANDIDATES`, `SYMMETRIC_NAT_SUSPECTED`), consulte a página [Solução de Problemas](https://wavoip.github.io/wavoip-api/troubleshooting) do `@wavoip/wavoip-api`.
