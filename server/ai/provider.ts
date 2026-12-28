/**
 * Replaceable AI provider interface. LifeFlow screens never talk to a vendor SDK:
 * they call the server route, which uses whichever provider is registered here.
 * Add a provider by implementing AiProvider and registering it in ./index.ts.
 *
 * Future tool calling (create task, create event, ...) belongs on this interface as
 * proposed actions that the client must confirm before anything is changed.
 */
export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/** A tool the model may call. Tools only PROPOSE changes: the client shows a preview and the user must accept. */
export interface ToolDef {
  name: string;
  description: string;
  input_schema: { type: "object"; properties: Record<string, unknown>; required: string[] };
}

export interface StreamOptions {
  system: string;
  messages: ChatTurn[];
  signal: AbortSignal;
  onText: (delta: string) => void;
  tools?: ToolDef[];
  onToolUse?: (name: string, input: unknown) => void;
}

export interface AiProvider {
  readonly id: string;
  readonly label: string;
  readonly model: string;
  /** True when server-side credentials for this provider are present. Never exposes the key itself. */
  isConfigured(): boolean;
  stream(opts: StreamOptions): Promise<void>;
  /** Reads an image (e.g. a photo of homework) and returns the text/answer. Optional: providers without vision omit it. */
  readImage?(opts: { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif"; instruction: string; signal: AbortSignal }): Promise<string>;
}
