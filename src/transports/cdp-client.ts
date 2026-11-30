export interface CdpSocketLike {
  readyState?: number;
  send(data: string): void;
  close(): void;
  addEventListener?: (type: string, listener: (event: unknown) => void) => void;
  onopen?: ((event: unknown) => void) | null;
  onmessage?: ((event: unknown) => void) | null;
  onerror?: ((event: unknown) => void) | null;
  onclose?: ((event: unknown) => void) | null;
}

interface PendingRpc {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const SLEEP = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const KEY_CODES: Record<"Enter" | "Escape", number> = {
  Enter: 13,
  Escape: 27,
};

function attachListener(
  socket: CdpSocketLike,
  type: "open" | "message" | "error" | "close",
  handler: (event: unknown) => void,
): void {
  if (typeof socket.addEventListener === "function") {
    socket.addEventListener(type, handler);
    return;
  }
  const prop = `on${type}` as "onopen" | "onmessage" | "onerror" | "onclose";
  const prev = socket[prop];
  socket[prop] = prev
    ? (event: unknown) => {
        prev(event);
        handler(event);
      }
    : handler;
}

function extractMessageData(event: unknown): string {
  if (typeof event === "string") {
    return event;
  }
  if (event && typeof event === "object" && "data" in event) {
    const raw = (event as { data: unknown }).data;
    if (typeof raw === "string") {
      return raw;
    }
    if (raw instanceof ArrayBuffer) {
      return Buffer.from(raw).toString("utf8");
    }
    if (ArrayBuffer.isView(raw)) {
      return Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength).toString("utf8");
    }
    return String(raw ?? "");
  }
  return "";
}

/**
 * Lightweight zero-dependency Chrome DevTools Protocol WebSocket RPC client
 * built for Node >= 22's native `WebSocket` and unit-testable via `CdpSocketLike`.
 */
export class CdpClient {
  private readonly socket: CdpSocketLike;
  private readonly pending = new Map<number, PendingRpc>();
  private nextId = 0;
  private closed = false;

  constructor(socket: CdpSocketLike) {
    this.socket = socket;

    attachListener(socket, "message", (event) => {
      let msg: { id?: number; result?: unknown; error?: { message?: string; code?: number } };
      try {
        msg = JSON.parse(extractMessageData(event)) as typeof msg;
      } catch {
        return;
      }
      if (typeof msg.id !== "number") {
        return;
      }
      const entry = this.pending.get(msg.id);
      if (!entry) {
        return;
      }
      this.pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.error) {
        entry.reject(new Error(msg.error.message || `CDP error (${msg.error.code ?? "unknown"})`));
      } else {
        entry.resolve(msg.result ?? {});
      }
    });

    attachListener(socket, "close", () => {
      this.closed = true;
      this.rejectAll(new Error("CDP WebSocket closed."));
    });

    attachListener(socket, "error", (err) => {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "CDP WebSocket error.";
      this.rejectAll(new Error(msg));
    });
  }

  private rejectAll(err: Error): void {
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  send<T = Record<string, unknown>>(
    method: string,
    params: Record<string, unknown> = {},
    timeoutMs = 15_000,
  ): Promise<T> {
    if (this.closed) {
      return Promise.reject(new Error(`Cannot send '${method}': CDP client is closed.`));
    }
    const id = ++this.nextId;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP request '${method}' timed out after ${timeoutMs}ms.`));
      }, timeoutMs);

      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timer,
      });

      try {
        this.socket.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  async evaluate<T = unknown>(
    expression: string,
    options: { awaitPromise?: boolean; userGesture?: boolean } = {},
  ): Promise<T> {
    const res = await this.send<{
      result?: { value?: T };
      exceptionDetails?: { text?: string; exception?: { description?: string } };
    }>("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: options.awaitPromise ?? true,
      userGesture: options.userGesture ?? true,
    });

    if (res.exceptionDetails) {
      const detail =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        "Unknown Runtime.evaluate error";
      throw new Error(detail);
    }

    return res.result?.value as T;
  }

  async waitFor(expression: string, timeoutMs = 15_000, intervalMs = 300): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        const value = await this.evaluate<unknown>(expression);
        if (Boolean(value)) {
          return true;
        }
      } catch {
        // Page may still be navigating or hydrating
      }
      await SLEEP(intervalMs);
    }
    return false;
  }

  async setFileInputFiles(selectorExpr: string, files: string[]): Promise<void> {
    const evaluated = await this.send<{
      result?: { objectId?: string };
      exceptionDetails?: { text?: string; exception?: { description?: string } };
    }>("Runtime.evaluate", {
      expression: selectorExpr,
      returnByValue: false,
      userGesture: true,
    });

    if (evaluated.exceptionDetails) {
      throw new Error(
        evaluated.exceptionDetails.exception?.description ||
          evaluated.exceptionDetails.text ||
          "Failed to evaluate file input expression.",
      );
    }

    const objectId = evaluated.result?.objectId;
    if (!objectId) {
      throw new Error(`File input element not found for expression: ${selectorExpr}`);
    }

    await this.send("DOM.setFileInputFiles", {
      objectId,
      files,
    });
  }

  async insertText(text: string): Promise<void> {
    await this.send("Input.insertText", { text });
  }

  async pressKey(key: "Enter" | "Escape" = "Enter"): Promise<void> {
    const keyCode = KEY_CODES[key];
    const extra = key === "Enter" ? { text: "\r" } : {};
    await this.send("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key,
      code: key,
      windowsVirtualKeyCode: keyCode,
      nativeVirtualKeyCode: keyCode,
      ...extra,
    });
    if (key === "Enter") {
      await this.send("Input.dispatchKeyEvent", {
        type: "char",
        key,
        code: key,
        windowsVirtualKeyCode: keyCode,
        nativeVirtualKeyCode: keyCode,
        text: "\r",
      });
    }
    await this.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key,
      code: key,
      windowsVirtualKeyCode: keyCode,
      nativeVirtualKeyCode: keyCode,
    });
  }

  async typeLines(text: string): Promise<void> {
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i] ?? "";
      if (line) {
        await this.insertText(line);
      }
      if (i < lines.length - 1) {
        await this.pressKey("Enter");
      }
    }
  }

  async readBackText(selectorExpr: string): Promise<string> {
    const result = await this.evaluate<string | null>(
      `(() => {
        const el = ${selectorExpr};
        if (!el) return "";
        if ("value" in el && typeof el.value === "string") return el.value;
        return (el.innerText || el.textContent || "").trim();
      })()`,
    );
    return typeof result === "string" ? result : "";
  }

  close(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.rejectAll(new Error("CDP client closed by caller."));
    try {
      this.socket.close();
    } catch {
      // Ignore socket teardown errors
    }
  }
}

/**
 * Connects to a Chrome DevTools Protocol page target `webSocketDebuggerUrl`
 * and resolves once the WebSocket handshake opens.
 */
export async function connectCdpTarget(
  wsUrl: string,
  options: { timeoutMs?: number; createSocket?: (url: string) => CdpSocketLike } = {},
): Promise<CdpClient> {
  const timeoutMs = options.timeoutMs ?? 8000;
  const createSocket =
    options.createSocket ??
    ((url: string) => {
      if (typeof globalThis.WebSocket !== "function") {
        throw new Error("Global WebSocket API is unavailable (requires Node.js >= 22).");
      }
      return new globalThis.WebSocket(url) as unknown as CdpSocketLike;
    });

  const socket = createSocket(wsUrl);

  // If mock socket is already OPEN (readyState === 1), wrap immediately
  if (socket.readyState === 1) {
    return new CdpClient(socket);
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const cleanupHandshake = () => {
      if (typeof socket.addEventListener !== "function") {
        socket.onopen = null;
        socket.onerror = null;
        socket.onclose = null;
      }
    };
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanupHandshake();
        try {
          socket.close();
        } catch {
          // Ignore close error on timeout
        }
        reject(new Error(`Timed out connecting to CDP target ${wsUrl}`));
      }
    }, timeoutMs);

    attachListener(socket, "open", () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanupHandshake();
        resolve();
      }
    });

    attachListener(socket, "error", () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanupHandshake();
        try {
          socket.close();
        } catch {
          // Ignore close error on failure
        }
        reject(new Error(`Failed to connect to CDP target ${wsUrl}`));
      }
    });

    attachListener(socket, "close", () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanupHandshake();
        reject(new Error(`CDP target ${wsUrl} closed before handshake completed.`));
      }
    });
  });

  return new CdpClient(socket);
}
