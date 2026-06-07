export interface LedgerResult {
  success: boolean;
  message: string;
  txid: string;
  refNumber?: string;
  transaction?: any;
}
