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
  async stream({ system, messages, signal, onText }: StreamOptions) {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const stream = client.messages.stream({ model: this.model, max_tokens: 2048, system, messages });
    const abort = () => stream.controller.abort();
    signal.addEventListener("abort", abort);
    stream.on("text", onText);
    try {
      await stream.finalMessage();
    } finally {
      signal.removeEventListener("abort", abort);
    }
  },
};
