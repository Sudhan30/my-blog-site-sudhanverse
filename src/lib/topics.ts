// Topic display names. URLs keep the raw tag; only the words change.

const TOPIC_NAMES: Record<string, string> = {
  ai: 'AI',
  'ai-agents': 'AI agents',
  llm: 'LLM',
  sql: 'SQL',
  gcp: 'GCP',
  k3s: 'K3s',
  gitops: 'GitOps',
  devops: 'DevOps',
  android: 'Android',
  typescript: 'TypeScript',
  bigquery: 'BigQuery',
  'google-cloud': 'Google Cloud',
  snowflake: 'Snowflake',
  claude: 'Claude',
  gemini: 'Gemini',
  kubernetes: 'Kubernetes',
  firebase: 'Firebase',
  ollama: 'Ollama',
};

export const TOPIC_NAME_MAP: Readonly<Record<string, string>> = TOPIC_NAMES;

/** Display name inside a sentence: the map, else hyphens become spaces with no case change. */
export function topicName(tag: string): string {
  const key = tag.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(TOPIC_NAMES, key)) return TOPIC_NAMES[key];
  return tag.replace(/-+/g, ' ').trim();
}

/** Display name as a page title: the same name with a capital first letter. */
export function topicTitle(tag: string): string {
  const name = topicName(tag);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Tags ordered by count, highest first, then alphabetically by raw tag. */
export function orderTopics(counts: Record<string, number>): string[] {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([tag]) => tag);
}
