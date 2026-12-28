import Anthropic from "@anthropic-ai/sdk";
import type { AiProvider, StreamOptions } from "./provider.js";

export const anthropicProvider: AiProvider = {
  id: "anthropic",
  label: "Anthropic Claude",
  get model() {
    return process.env.LIFEFLOW_MODEL || "claude-sonnet-5-5";
  },
  isConfigured() {
    return Boolean(process.env.ANTHROPIC_API_KEY);
  },
  async stream({ system, messages, signal, onText, tools, onToolUse }: StreamOptions) {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const stream = client.messages.stream({ model: this.model, max_tokens: 4096, system, messages, ...(tools?.length ? { tools } : {}) });
    const abort = () => stream.controller.abort();
    signal.addEventListener("abort", abort);
    stream.on("text", onText);
    try {
      const final = await stream.finalMessage();
      for (const block of final.content) if (block.type === "tool_use") onToolUse?.(block.name, block.input);
    } finally {
      signal.removeEventListener("abort", abort);
    }
  },
  async readImage({ data, mediaType, instruction, signal }) {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const res = await client.messages.create(
      { model: this.model, max_tokens: 2048, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: mediaType, data } }, { type: "text", text: instruction }] }] },
      { signal },
    );
    return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
  },
};
