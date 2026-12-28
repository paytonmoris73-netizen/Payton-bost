import { anthropicProvider } from "./anthropic.js";
import type { AiProvider } from "./provider.js";

const providers: Record<string, AiProvider> = {
  [anthropicProvider.id]: anthropicProvider,
};

export function getProvider(): AiProvider {
  return providers[process.env.LIFEFLOW_AI_PROVIDER || "anthropic"] ?? anthropicProvider;
}
