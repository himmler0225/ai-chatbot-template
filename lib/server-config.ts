export async function resolveAiLayer() {
  return {
    url: process.env.AI_LAYER_URL ?? 'http://localhost:8001',
    key: process.env.AI_LAYER_KEY ?? '',
  };
}

export async function resolveDataMiner() {
  return {
    url: process.env.DATA_MINER_URL ?? 'http://localhost:8000',
    key: process.env.DATA_MINER_KEY ?? '',
  };
}
