import type { ExecutionReceipt } from '../domain/audit';

type ObjectUrlApi = Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'>;

export function downloadExecutionReceipt(
  receipt: ExecutionReceipt,
  documentRef: Document = document,
  urlApi: ObjectUrlApi = URL,
): void {
  const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' });
  const objectUrl = urlApi.createObjectURL(blob);
  const link = documentRef.createElement('a');
  link.href = objectUrl;
  link.download = `scoutsettle-${receipt.orderId}.json`;
  link.click();
  urlApi.revokeObjectURL(objectUrl);
}
