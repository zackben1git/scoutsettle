export class ReplayGuard {
  private readonly seen = new Set<string>();

  accept(scope: 'order' | 'result', orderId: string): boolean {
    const key = `${scope}:${orderId}`;
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    return true;
  }
}
