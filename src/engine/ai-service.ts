import type { Product, AIMessage } from '../data/types';

export interface AIProvider {
  id: string;
  name: string;
  sendMessage(messages: AIMessage[], context?: AIContext): Promise<AIResponse>;
  isAvailable(): boolean;
}

export interface AIContext {
  products?: Product[];
  category?: string;
  userPriorities?: string[];
  comparisonMode?: boolean;
}

export interface AIResponse {
  content: string;
  products?: Product[];
  sources?: AISource[];
  confidence?: 'high' | 'medium' | 'low';
  tokensUsed?: number;
}

export interface AISource {
  name: string;
  url?: string;
  type: 'specification' | 'review' | 'community' | 'analysis';
}

export interface AIServiceConfig {
  provider?: AIProvider;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
}

const FINDA_SYSTEM_PROMPT = `You are FINDA AI, a discovery and comparison assistant. You help users:
- Find products matching their needs and budget
- Compare options with detailed quality breakdowns
- Understand tradeoffs between choices
- Get personalized recommendations based on priorities

Rules:
- Never fabricate specifications, prices, or reviews
- Always indicate the confidence level of your recommendations
- Distinguish between verified facts and estimated analysis
- When information is unavailable, say so clearly
- Provide conditional recommendations ("If you prioritize X, then...")
- Reference sources when available`;

class AIService {
  private config: AIServiceConfig = {};
  private requestCount = 0;
  private lastRequestTime = 0;

  configure(config: AIServiceConfig) {
    this.config = { ...this.config, ...config };
  }

  isAvailable(): boolean {
    return !!this.config.provider && this.config.provider.isAvailable();
  }

  getProviderName(): string {
    return this.config.provider?.name || 'No provider configured';
  }

  getStatus(): { available: boolean; provider: string; requestCount: number } {
    return {
      available: this.isAvailable(),
      provider: this.getProviderName(),
      requestCount: this.requestCount,
    };
  }

  async sendMessage(messages: AIMessage[], context?: AIContext): Promise<AIResponse> {
    if (!this.config.provider || !this.config.provider.isAvailable()) {
      return {
        content: this.getDemoResponse(messages[messages.length - 1]?.content || '', context),
        confidence: 'low',
        sources: [{ name: 'Demo mode', type: 'analysis' }],
      };
    }

    const now = Date.now();
    if (now - this.lastRequestTime < 1000) {
      await new Promise(resolve => setTimeout(resolve, 1000 - (now - this.lastRequestTime)));
    }

    try {
      this.requestCount++;
      this.lastRequestTime = Date.now();
      const response = await this.config.provider.sendMessage(messages, context);
      return this.validateResponse(response);
    } catch (error) {
      return {
        content: 'I encountered an error processing your request. Please try again.',
        confidence: 'low',
      };
    }
  }

  private validateResponse(response: AIResponse): AIResponse {
    if (!response.content || response.content.trim().length === 0) {
      return { ...response, content: 'No response generated. Please try a different question.' };
    }
    return response;
  }

  private getDemoResponse(userMessage: string, context?: AIContext): string {
    const lower = userMessage.toLowerCase();

    if (context?.comparisonMode && context.products && context.products.length >= 2) {
      return this.getDemoComparisonResponse(context.products, context.userPriorities);
    }

    if (lower.includes('compare') || lower.includes('vs') || lower.includes('versus')) {
      return `**Comparison Analysis** *(Demo Mode)*

I'd analyze both options across the criteria that matter most to you. Here's what a real comparison would include:

- **Side-by-side specifications** — factual differences in key areas
- **Quality assessment** — scores based on verified data and community feedback
- **Value analysis** — price-to-performance ratio for each option
- **Who should choose what** — conditional recommendations based on priorities

*This is a demo response. Connect an AI provider for real-time, personalized comparisons based on current product data.*`;
    }

    if (lower.includes('best') || lower.includes('recommend') || lower.includes('suggest')) {
      return `**Recommendation** *(Demo Mode)*

To give you the best recommendation, I'd consider:

1. **Your specific use case** — what you'll primarily use it for
2. **Budget range** — finding the best value at your price point
3. **Priority criteria** — which features matter most to you
4. **Available alternatives** — options you might not have considered

I'd then rank options based on verified quality scores, community ratings, and how well each matches your priorities.

*This is a demo response. Connect an AI provider for personalized recommendations.*`;
    }

    return `**FINDA AI** *(Demo Mode)*

I can help you with:
- **Finding products** that match your specific needs
- **Comparing options** with detailed quality breakdowns
- **Understanding tradeoffs** between different choices
- **Personalized recommendations** based on your priorities

Try asking me something specific, like "Compare two gaming laptops" or "Best headphones for commuting."

*Demo mode — no live AI provider is connected. Responses are placeholder demonstrations.*`;
  }

  private getDemoComparisonResponse(products: Product[], priorities?: string[]): string {
    const names = products.map(p => p.name).join(' vs ');
    const priorityText = priorities?.length
      ? `Based on your priorities (${priorities.join(', ')}), here's what stands out:`
      : 'Here are the key differences:';

    let response = `**${names}** *(Demo Analysis)*\n\n${priorityText}\n\n`;

    for (const product of products) {
      response += `**${product.name}** (${product.brand})\n`;
      if (product.strengths.length > 0) {
        response += `Strengths: ${product.strengths.slice(0, 3).join(', ')}\n`;
      }
      if (product.weaknesses.length > 0) {
        response += `Weaknesses: ${product.weaknesses.slice(0, 2).join(', ')}\n`;
      }
      response += '\n';
    }

    response += `*This is a demo analysis based on available product data. Connect an AI provider for deeper, real-time analysis.*`;
    return response;
  }
}

export const aiService = new AIService();
