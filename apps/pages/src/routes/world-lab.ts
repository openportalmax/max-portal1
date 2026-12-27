export const worldLabProofParam = "proofWorld";

export function worldLabReceiptPath(worldId: string) {
  const search = new URLSearchParams({ [worldLabProofParam]: worldId });
  return `/portal/domains/max-games?${search}`;
}
