export type AgentRole = 'buyer' | 'provider';

export function agentStorageConfig(sessionId: string, role: AgentRole) {
  return {
    dbName: `scoutsettle-${sessionId}-${role}`,
    prefix: `scoutsettle_${role}_${sessionId}_`,
    deviceId: `scoutsettle-${sessionId}-${role}`,
  };
}

export async function claimNametag(
  existing: string | undefined,
  role: AgentRole,
  isAvailable: (candidate: string) => Promise<boolean>,
  register: (candidate: string) => Promise<void>,
  suffix: () => string,
  attempts = 5,
): Promise<string | undefined> {
  if (existing) return existing;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = `ss-${role[0]}-${suffix()}`;
    if (!(await isAvailable(candidate))) continue;
    await register(candidate);
    return candidate;
  }
  return undefined;
}
