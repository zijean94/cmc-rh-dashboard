export const PALETTE = ["#144EDE", "#0D9256", "#EE5A07", "#7640D8", "#0EA5B7", "#DC2626", "#64748B", "#C026D3"];

export const COULEUR_CONTRAT: Record<string, string> = {
  CDI: "#144EDE",
  CDD: "#0D9256",
  Prestation: "#EE5A07",
  Stage: "#7640D8",
};

export const COULEUR_SEXE: Record<string, string> = {
  Hommes: "#144EDE",
  Femmes: "#C026D3",
};

export function couleurParIndex(i: number): string {
  return PALETTE[i % PALETTE.length]!;
}
