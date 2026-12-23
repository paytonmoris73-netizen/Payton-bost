import type { QualityScore, QualityCriterion, Product } from '../data/types';

export interface WeightedScore {
  criterion: string;
  score: number;
  maxScore: number;
  weight: number;
  weightedContribution: number;
  confidence: 'high' | 'medium' | 'low' | 'insufficient';
  source: QualityScore['source'];
  explanation?: string;
  evidenceCount?: number;
  lastEvaluated?: string;
}

export interface QualityAssessment {
  productId: string;
  scores: WeightedScore[];
  overallScore: number | null;
  methodology: string;
  confidence: 'high' | 'medium' | 'low' | 'insufficient';
  completeness: number;
  missingDimensions: string[];
  lastEvaluated: string;
}

export interface ScoreExplanation {
  criterion: string;
  whatIsEvaluated: string;
  howCalculated: string;
  evidenceUsed: string[];
  unavailableInfo: string[];
  confidenceLevel: string;
  isEstimate: boolean;
}

const DEFAULT_WEIGHTS: Record<string, Record<string, number>> = {
  tech: { performance: 0.20, build_quality: 0.15, battery: 0.15, display: 0.15, features: 0.15, value: 0.20 },
  gaming: { performance: 0.25, build_quality: 0.15, comfort: 0.15, features: 0.15, audio: 0.10, value: 0.20 },
  fashion: { materials: 0.20, comfort: 0.20, durability: 0.15, design: 0.20, sustainability: 0.10, value: 0.15 },
  home: { build_quality: 0.20, design: 0.15, functionality: 0.20, durability: 0.15, ease_of_use: 0.15, value: 0.15 },
  fitness: { performance: 0.20, comfort: 0.20, durability: 0.15, battery: 0.15, ecosystem: 0.10, value: 0.20 },
  entertainment: { performance: 0.20, build_quality: 0.15, battery: 0.15, display: 0.15, features: 0.15, value: 0.20 },
};

function getConfidence(score: QualityScore): WeightedScore['confidence'] {
  if (score.source === 'demo') return 'low';
  if (score.source === 'aggregated') return 'high';
  if (score.source === 'editorial') return 'medium';
  return 'medium';
}

export function calculateWeightedScore(
  scores: QualityScore[],
  criteria: QualityCriterion[],
  categoryId: string,
  customWeights?: Record<string, number>
): QualityAssessment {
  const weights = customWeights || DEFAULT_WEIGHTS[categoryId] || {};
  const criteriaKeys = criteria.map(c => c.key);

  const scoredDimensions: WeightedScore[] = [];
  const missingDimensions: string[] = [];

  let totalWeight = 0;
  let weightedSum = 0;
  let hasInsufficientData = false;

  for (const criterion of criteria) {
    const matchingScore = scores.find(s =>
      s.criterion.toLowerCase().replace(/\s+/g, '_') === criterion.key ||
      s.criterion.toLowerCase() === criterion.label.toLowerCase()
    );

    const weight = weights[criterion.key] ?? (1 / criteria.length);

    if (!matchingScore) {
      missingDimensions.push(criterion.label);
      hasInsufficientData = true;
      continue;
    }

    const normalizedScore = (matchingScore.score / matchingScore.maxScore) * 100;
    const contribution = normalizedScore * weight;
    const confidence = getConfidence(matchingScore);

    scoredDimensions.push({
      criterion: criterion.label,
      score: matchingScore.score,
      maxScore: matchingScore.maxScore,
      weight,
      weightedContribution: contribution,
      confidence,
      source: matchingScore.source,
      explanation: matchingScore.explanation,
      lastEvaluated: new Date().toISOString(),
    });

    totalWeight += weight;
    weightedSum += contribution;
  }

  const completeness = criteriaKeys.length > 0
    ? (scoredDimensions.length / criteriaKeys.length) * 100
    : 0;

  let overallScore: number | null = null;
  if (totalWeight > 0 && completeness >= 50) {
    overallScore = Math.round(weightedSum / totalWeight);
  }

  const overallConfidence: QualityAssessment['confidence'] =
    completeness < 50 ? 'insufficient' :
    scoredDimensions.every(s => s.source === 'demo') ? 'low' :
    scoredDimensions.some(s => s.confidence === 'high') ? 'medium' :
    'low';

  return {
    productId: '',
    scores: scoredDimensions,
    overallScore,
    methodology: 'Weighted average of category-specific quality dimensions',
    confidence: overallConfidence,
    completeness,
    missingDimensions,
    lastEvaluated: new Date().toISOString(),
  };
}

export function getScoreExplanation(
  criterion: QualityCriterion,
  score: WeightedScore
): ScoreExplanation {
  const evidenceUsed: string[] = [];
  const unavailableInfo: string[] = [];

  if (score.source === 'demo') {
    evidenceUsed.push('Demonstration data for illustration purposes');
    unavailableInfo.push('Real benchmark results', 'Independent lab testing', 'Verified customer reviews');
  } else if (score.source === 'community') {
    evidenceUsed.push('Community ratings and reviews');
    unavailableInfo.push('Independent lab testing', 'Long-term reliability data');
  } else if (score.source === 'editorial') {
    evidenceUsed.push('Editorial review and analysis');
  } else if (score.source === 'aggregated') {
    evidenceUsed.push('Aggregated data from multiple sources');
  }

  return {
    criterion: criterion.label,
    whatIsEvaluated: criterion.description || `Assessment of ${criterion.label.toLowerCase()}`,
    howCalculated: score.source === 'demo'
      ? 'This score is a placeholder demonstration value and does not represent a real evaluation.'
      : `Score derived from ${score.source} data with ${(score.weight * 100).toFixed(0)}% weight in overall calculation.`,
    evidenceUsed,
    unavailableInfo,
    confidenceLevel: score.confidence === 'high' ? 'High — based on verified data from multiple sources'
      : score.confidence === 'medium' ? 'Medium — based on limited but credible sources'
      : score.confidence === 'low' ? 'Low — based on estimates or demonstration data'
      : 'Insufficient — not enough data for a reliable assessment',
    isEstimate: score.source === 'demo' || score.confidence === 'low',
  };
}

export function compareProducts(
  products: Product[],
  criteria: QualityCriterion[],
  categoryId: string,
  customWeights?: Record<string, number>
): { assessments: QualityAssessment[]; winner: string | null; analysis: ComparisonAnalysis } {
  const assessments = products.map(p => {
    const assessment = calculateWeightedScore(p.qualityScores, criteria, categoryId, customWeights);
    assessment.productId = p.id;
    return assessment;
  });

  let winner: string | null = null;
  const validAssessments = assessments.filter(a => a.overallScore !== null);
  if (validAssessments.length >= 2) {
    const sorted = [...validAssessments].sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0));
    const diff = (sorted[0].overallScore || 0) - (sorted[1].overallScore || 0);
    if (diff >= 3) {
      winner = sorted[0].productId;
    }
  }

  const analysis = generateComparisonAnalysis(products, assessments, criteria);

  return { assessments, winner, analysis };
}

export interface ComparisonAnalysis {
  biggestDifferences: { criterion: string; difference: number; advantageProduct: string }[];
  eachProductBestAt: Record<string, string[]>;
  eachProductWorstAt: Record<string, string[]>;
  whoShouldChooseWhat: Record<string, string>;
  missingInformation: string[];
  disclaimer: string;
}

function generateComparisonAnalysis(
  products: Product[],
  assessments: QualityAssessment[],
  criteria: QualityCriterion[]
): ComparisonAnalysis {
  const biggestDifferences: ComparisonAnalysis['biggestDifferences'] = [];
  const eachProductBestAt: Record<string, string[]> = {};
  const eachProductWorstAt: Record<string, string[]> = {};
  const whoShouldChooseWhat: Record<string, string> = {};
  const missingInformation: string[] = [];

  for (const p of products) {
    eachProductBestAt[p.id] = [];
    eachProductWorstAt[p.id] = [];
  }

  for (const criterion of criteria) {
    const scoresByProduct: { productId: string; score: number }[] = [];
    for (const assessment of assessments) {
      const s = assessment.scores.find(sc =>
        sc.criterion.toLowerCase().replace(/\s+/g, '_') === criterion.key ||
        sc.criterion.toLowerCase() === criterion.label.toLowerCase()
      );
      if (s) {
        scoresByProduct.push({ productId: assessment.productId, score: (s.score / s.maxScore) * 100 });
      }
    }

    if (scoresByProduct.length >= 2) {
      const sorted = [...scoresByProduct].sort((a, b) => b.score - a.score);
      const diff = sorted[0].score - sorted[sorted.length - 1].score;

      if (diff >= 5) {
        biggestDifferences.push({
          criterion: criterion.label,
          difference: Math.round(diff),
          advantageProduct: sorted[0].productId,
        });
      }

      eachProductBestAt[sorted[0].productId]?.push(criterion.label);
      eachProductWorstAt[sorted[sorted.length - 1].productId]?.push(criterion.label);
    }
  }

  biggestDifferences.sort((a, b) => b.difference - a.difference);

  for (const p of products) {
    const bestAt = eachProductBestAt[p.id] || [];
    if (bestAt.length > 0) {
      whoShouldChooseWhat[p.id] = `Best for users who prioritize ${bestAt.slice(0, 3).join(', ').toLowerCase()}`;
    } else {
      whoShouldChooseWhat[p.id] = 'A balanced option across evaluated criteria';
    }
  }

  for (const a of assessments) {
    if (a.missingDimensions.length > 0) {
      missingInformation.push(
        `${products.find(p => p.id === a.productId)?.name}: missing data for ${a.missingDimensions.join(', ')}`
      );
    }
  }

  const allDemo = assessments.every(a => a.scores.every(s => s.source === 'demo'));

  return {
    biggestDifferences,
    eachProductBestAt,
    eachProductWorstAt,
    whoShouldChooseWhat,
    missingInformation,
    disclaimer: allDemo
      ? 'All scores shown are demonstration data for illustration purposes. Connect real data sources for verified assessments.'
      : 'Scores are based on available data and may not reflect all aspects of product quality. Missing information is clearly indicated.',
  };
}

export function normalizeWeights(weights: Record<string, number>): Record<string, number> {
  const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
  if (total === 0) return weights;
  const normalized: Record<string, number> = {};
  for (const [key, value] of Object.entries(weights)) {
    normalized[key] = value / total;
  }
  return normalized;
}

export function getDefaultWeights(categoryId: string): Record<string, number> {
  return DEFAULT_WEIGHTS[categoryId] || {};
}
