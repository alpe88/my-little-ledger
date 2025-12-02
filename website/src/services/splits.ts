import { fetchAPI } from "./api";
import type { TransactionSplit, CreateSplitsRequest } from "../types/split";

export async function getSplitsForTransaction(
  transactionId: string
): Promise<TransactionSplit[]> {
  return fetchAPI(`/api/transactions/${transactionId}/splits`);
}

export async function createSplits(
  transactionId: string,
  request: CreateSplitsRequest
): Promise<TransactionSplit[]> {
  return fetchAPI(`/api/transactions/${transactionId}/splits`, {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function deleteSplits(transactionId: string): Promise<void> {
  await fetchAPI(`/api/transactions/${transactionId}/splits`, {
    method: "DELETE",
  });
}

export async function deleteSplit(splitId: string): Promise<void> {
  await fetchAPI(`/api/splits/${splitId}`, {
    method: "DELETE",
  });
}

