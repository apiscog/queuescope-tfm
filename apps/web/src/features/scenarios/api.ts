import {
  ScenarioSchema,
  type Scenario,
  type GenerateScenarioInput,
} from '@queuescope/contracts';
import { getJson, postJson } from '../../http';

function parseScenario(value: unknown): Scenario {
  const result = ScenarioSchema.safeParse(value);
  if (!result.success)
    throw new Error("La resposta de l'API no té el format esperat");
  return result.data;
}

export async function listScenarios(): Promise<Scenario[]> {
  const result = ScenarioSchema.array().safeParse(await getJson('/scenarios'));
  if (!result.success)
    throw new Error("La resposta de l'API no té el format esperat");
  return result.data;
}
export async function getScenario(id: string): Promise<Scenario> {
  return parseScenario(await getJson(`/scenarios/${encodeURIComponent(id)}`));
}
export async function previewScenario(
  input: GenerateScenarioInput,
): Promise<Scenario> {
  return parseScenario(await postJson('/scenarios/preview', input));
}
export async function createScenario(scenario: Scenario): Promise<Scenario> {
  return parseScenario(await postJson('/scenarios', scenario));
}
