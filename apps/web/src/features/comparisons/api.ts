import {
  ComparisonResultSchema,
  type ComparisonResult,
  type CreateComparisonInput,
} from '@queuescope/contracts';
import { getJson, postJson } from '../../http';

function parseComparison(value: unknown): ComparisonResult {
  const result = ComparisonResultSchema.safeParse(value);
  if (!result.success)
    throw new Error("La resposta de l'API no té el format esperat");
  return result.data;
}
export async function createComparison(
  input: CreateComparisonInput,
): Promise<ComparisonResult> {
  return parseComparison(await postJson('/comparisons', input));
}
export async function getComparison(id: string): Promise<ComparisonResult> {
  return parseComparison(
    await getJson(
      `/comparisons/${encodeURIComponent(id)}`,
      "No s'ha trobat la comparació",
    ),
  );
}
