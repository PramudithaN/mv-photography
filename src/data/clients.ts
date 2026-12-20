export interface ClientItem {
  id: string;
  name: string;
  sector: string;
  /** Optional SVG/PNG logo path. When omitted, renders a refined typographic wordmark. */
  logo?: string;
}

/**
 * Edit this list to update the "Clients & Collaborators" strip on the home page.
 */
export const CLIENTS: ClientItem[] = [
  { id: 'kora', name: 'KORA Atelier', sector: 'Fragrance' },
  { id: 'velour', name: 'Velour Cultural', sector: 'Editorial' },
  { id: 'colombo-biennial', name: 'Colombo Biennial', sector: 'Architecture' },
  { id: 'nocturne', name: 'Nocturne Gallery', sector: 'Contemporary Art' },
  { id: 'monolith', name: 'Monolith Press', sector: 'Publishing' },
  { id: 'southframe', name: 'Southframe', sector: 'Commercial Studio' },
];
