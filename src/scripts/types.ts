// Data passed from the server to the browser scripts (JSON in the page).

export interface CorridorProject {
  slug: string;
  fam: string;
  year: number;
  url: string;
  img: string;
  imgSm: string | null;
}

export interface CorridorData {
  fams: { id: string; n: string; title: string }[];
  projects: CorridorProject[];
  labels: { list: string; g3d: string };
}

export interface SkyNodeData {
  g: string;
  main: boolean;
  x: number;
  y: number;
  z: number;
  label: string;
  group: string;
  note: string | null;
  projects: { slug: string; title: string; url: string }[];
}

export interface SkyData {
  nodes: SkyNodeData[];
  edges: [number, number, 1?][];
  groups: { id: string; label: string; members: string[] }[];
  /** grid and sky: HTML (icon + label) of the view switch */
  labels: { usedIn: string; project: string; projects: string; grid: string; sky: string };
}
