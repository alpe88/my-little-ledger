import { api } from "./api";
import type { TransactionSplit, CreateSplitsRequest } from "../types/split";

export async function getSplitsForTransaction(
  transactionId: string
): Promise<TransactionSplit[]> {
  return api.get(`/transactions/${transactionId}/splits`);
}

export async function createSplits(
  transactionId: string,
  request: CreateSplitsRequest
): Promise<TransactionSplit[]> {
  return api.post(`/transactions/${transactionId}/splits`, request);
}

export async function deleteSplits(transactionId: string): Promise<void> {
  await api.delete(`/transactions/${transactionId}/splits`);
}

export async function deleteSplit(splitId: string): Promise<void> {
  await api.delete(`/splits/${splitId}`);
}

