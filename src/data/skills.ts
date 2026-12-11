// Skills: the grid (tiles, then rows by domain) and the 3D constellation of the desktop.
// Data from the J6 mockup. Icons: see icons.ts. Constellation: x and y are the place of a logo when
// the sky is at rest (wide layout, in px from the centre), z its depth (-1..1).
import type { IconName } from './icons';

export type L10n = { fr: string; en: string };
export type Text = string | L10n;

export const SKILL_GROUPS = [
  { id: 'ia', label: { fr: "IA et agents", en: "AI and agents" } },
  { id: 'web', label: { fr: "Web", en: "Web" } },
  { id: 'game', label: { fr: "Jeu vidéo et 3D", en: "Games and 3D" } },
  { id: 'prod', label: { fr: "Production", en: "Production" } },
  { id: 'base', label: { fr: "Bases", en: "Foundations" } },
  { id: 'pm', label: { fr: "Gestion de projet", en: "Project management" } },
] as const;
export type SkillGroupId = (typeof SKILL_GROUPS)[number]['id'];

export interface SkillTile { wide?: boolean; color: string; icons: { name: IconName; color: string | null }[]; name: Text; sub: Text }
export interface SkillRow { title: Text; items: { label: Text; icon: IconName; color?: string }[] }
export interface SkyNode {
  id: string; label: L10n; icon: IconName; group: SkillGroupId; main: boolean; color: string;
  /** Regular expression matched against a project stack: the projects that use this skill. */
  match: string;
  note?: L10n; x: number; y: number; z: number;
}

export const SKILL_TILES: SkillTile[] = [
  { wide: true, color: "#c5a86a", icons: [{ name: "lu:brain-circuit", color: "#c5a86a" }], name: {"fr":"IA appliquée et agents","en":"Applied AI and agents"}, sub: {"fr":"LLM, RAG, orchestration multi-agents","en":"LLM, RAG, multi-agent orchestration"} },
  { color: "#D97757", icons: [{ name: "si:claude", color: "#D97757" }], name: "Claude Code", sub: {"fr":"MCP, Codex, skills et agents","en":"MCP, Codex, skills and agents"} },
  { color: "#4b93e0", icons: [{ name: "si:typescript", color: "#4b93e0" }], name: "TypeScript", sub: {"fr":"Node.js, tests","en":"Node.js, testing"} },
  { color: "#61DAFB", icons: [{ name: "si:react", color: "#61DAFB" }, { name: "si:nextdotjs", color: null }], name: "React / Next.js", sub: {"fr":"Applications web complètes","en":"Full web applications"} },
  { color: "#f5c542", icons: [{ name: "si:tanstack", color: "#e8edf3" }], name: "TanStack Start / Query", sub: {"fr":"Applications full-stack typées","en":"Type-safe full-stack apps"} },
  { color: "#c873f2", icons: [{ name: "si:astro", color: "#c873f2" }], name: "Astro", sub: {"fr":"Sites statiques, SEO","en":"Static sites, SEO"} },
  { color: "#6d95f5", icons: [{ name: "si:postgresql", color: "#6d95f5" }], name: "PostgreSQL", sub: {"fr":"Modèle de données, Drizzle","en":"Data modelling, Drizzle"} },
  { color: "#2496ED", icons: [{ name: "si:docker", color: "#2496ED" }], name: "Docker", sub: {"fr":"Mise en production, CI/CD","en":"Production, CI/CD"} },
  { color: "#5aa3d8", icons: [{ name: "si:godotengine", color: "#5aa3d8" }], name: "Godot", sub: {"fr":"GDScript, physique","en":"GDScript, physics"} },
  { color: "#e8edf3", icons: [{ name: "si:unity", color: null }], name: "Unity", sub: {"fr":"C#, AR/VR, 4 certificats","en":"C#, AR/VR, 4 certificates"} },
  { color: "#c5a86a", icons: [{ name: "lu:kanban", color: "#c5a86a" }], name: {"fr":"Gestion de projet","en":"Project management"}, sub: {"fr":"Analyse de processus métier, PMBOK, Scrum","en":"Business process analysis, PMBOK, Scrum"} },
];

export const SKILL_ROWS: SkillRow[] = [
  { title: {"fr":"IA","en":"AI"}, items: [
    { label: "LLM, RAG", icon: "lu:database", color: "#c5a86a" },
    { label: "MCP", icon: "si:modelcontextprotocol" },
    { label: "Codex", icon: "si:openai" },
    { label: "ML / DL", icon: "lu:network", color: "#c5a86a" },
    { label: "Python", icon: "si:python", color: "#5a9fd4" },
  ] },
  { title: "Web", items: [
    { label: "Node.js", icon: "si:nodedotjs", color: "#6cc24a" },
    { label: "Tailwind", icon: "si:tailwindcss", color: "#22d3ee" },
    { label: "Hono", icon: "si:hono", color: "#ff7a1a" },
    { label: "Drizzle", icon: "si:drizzle", color: "#C5F74F" },
    { label: "Stripe", icon: "si:stripe", color: "#8f89ff" },
    { label: "Svelte", icon: "si:svelte", color: "#FF3E00" },
    { label: "Angular", icon: "si:angular", color: "#e23237" },
    { label: "Playwright", icon: "si:playwright", color: "#45ba4b" },
  ] },
  { title: {"fr":"3D et jeux","en":"3D and games"}, items: [
    { label: "three.js", icon: "si:threedotjs" },
    { label: "Babylon.js", icon: "si:babylondotjs", color: "#e0686d" },
    { label: "Blender", icon: "si:blender", color: "#E87D0D" },
    { label: "AR / VR", icon: "lu:headset", color: "#c5a86a" },
    { label: "WebRTC", icon: "si:webrtc" },
  ] },
  { title: {"fr":"Bases","en":"Foundations"}, items: [
    { label: "C", icon: "si:c", color: "#A8B9CC" },
    { label: "C++", icon: "si:cplusplus", color: "#5c9bd6" },
    { label: "C#", icon: "si:dotnet", color: "#9b7bf0" },
    { label: "Design patterns", icon: "lu:puzzle", color: "#c5a86a" },
    { label: {"fr":"Tests","en":"Testing"}, icon: "lu:test-tube-diagonal", color: "#c5a86a" },
  ] },
  { title: "Production", items: [
    { label: "Linux", icon: "si:linux", color: "#FCC624" },
    { label: "CI/CD", icon: "si:githubactions", color: "#4b93e0" },
    { label: "Git", icon: "si:git", color: "#F05032" },
    { label: {"fr":"Supervision","en":"Monitoring"}, icon: "lu:activity", color: "#c5a86a" },
    { label: {"fr":"Sauvegardes","en":"Backups"}, icon: "lu:hard-drive", color: "#c5a86a" },
    { label: "Raspberry Pi", icon: "si:raspberrypi", color: "#d6406c" },
  ] },
  { title: {"fr":"Méthode","en":"Method"}, items: [
    { label: "WBS, PERT, Gantt", icon: "lu:chart-gantt", color: "#c5a86a" },
    { label: "Budget", icon: "lu:calculator", color: "#c5a86a" },
    { label: {"fr":"Cahier de recette","en":"Acceptance testing"}, icon: "lu:clipboard-list", color: "#c5a86a" },
    { label: {"fr":"Registre des risques","en":"Risk register"}, icon: "lu:shield-check", color: "#c5a86a" },
  ] },
];

export const SKY_NODES: SkyNode[] = [
  { id: "ia", label: { fr: "IA appliquée et agents", en: "Applied AI and agents" }, icon: "lu:brain-circuit", group: "ia", main: true, color: "#5eead4", match: "LLM|Claude|MCP|Codex|Image generation|Speech", note: { fr: "Agents, RAG et automatisations qui tournent en production chez mes clients.", en: "Agents, RAG and automations running in production for my clients." }, x: -430, y: -185, z: 0.62 },
  { id: "claude", label: { fr: "Claude Code", en: "Claude Code" }, icon: "si:claude", group: "ia", main: true, color: "#D97757", match: "Claude", note: { fr: "Mon outil de tous les jours. Nova, mon orchestrateur multi-agents, est bâti dessus.", en: "My daily tool. Nova, my multi-agent orchestrator, is built on it." }, x: -290, y: -45, z: 0.63 },
  { id: "mcp", label: { fr: "MCP", en: "MCP" }, icon: "lu:cpu", group: "ia", main: false, color: "#5eead4", match: "MCP", x: -515, y: 15, z: -0.64 },
  { id: "llm", label: { fr: "LLM, RAG", en: "LLM, RAG" }, icon: "lu:sparkles", group: "ia", main: false, color: "#5eead4", match: "LLM", x: -420, y: -55, z: -0.48 },
  { id: "codex", label: { fr: "Codex", en: "Codex" }, icon: "si:openai", group: "ia", main: false, color: "#ffffff", match: "Codex", x: -300, y: -225, z: -0.76 },
  { id: "anthropic", label: { fr: "API Claude", en: "Claude API" }, icon: "si:anthropic", group: "ia", main: false, color: "#e8d5c4", match: "Claude API", x: -530, y: -90, z: -0.97 },
  { id: "ml", label: { fr: "ML / DL", en: "ML / DL" }, icon: "lu:activity", group: "ia", main: false, color: "#5eead4", match: "OpenCV|Image generation", x: -410, y: 45, z: -0.92 },
  { id: "ts", label: { fr: "TypeScript", en: "TypeScript" }, icon: "si:typescript", group: "web", main: true, color: "#4b9be8", match: "TypeScript", note: { fr: "Ma langue de travail, du front au serveur.", en: "My working language, from front end to server." }, x: -100, y: -170, z: 0.85 },
  { id: "react", label: { fr: "React", en: "React" }, icon: "si:react", group: "web", main: true, color: "#61DAFB", match: "React", note: { fr: "Les interfaces de mes applications clients.", en: "The interfaces of my client applications." }, x: -150, y: 35, z: 0.86 },
  { id: "next", label: { fr: "Next.js", en: "Next.js" }, icon: "si:nextdotjs", group: "web", main: true, color: "#ffffff", match: "Next\\.js", note: { fr: "Applications clients et sinortica.fr.", en: "Client applications and sinortica.fr." }, x: 30, y: -35, z: 0.81 },
  { id: "astro", label: { fr: "Astro", en: "Astro" }, icon: "si:astro", group: "web", main: true, color: "#c77cf5", match: "Astro", note: { fr: "Sites vitrines rapides. Ce site aussi.", en: "Fast showcase sites. This site too." }, x: 95, y: -205, z: 0.93 },
  { id: "pg", label: { fr: "PostgreSQL", en: "PostgreSQL" }, icon: "si:postgresql", group: "web", main: true, color: "#6d8ff0", match: "PostgreSQL", note: { fr: "La base de toutes mes applications.", en: "The database behind all my applications." }, x: -20, y: 170, z: 0.98 },
  { id: "node", label: { fr: "Node.js", en: "Node.js" }, icon: "si:nodedotjs", group: "web", main: false, color: "#7cc06a", match: "Node\\.js", x: -195, y: -75, z: -0.89 },
  { id: "tailwind", label: { fr: "Tailwind", en: "Tailwind" }, icon: "si:tailwindcss", group: "web", main: false, color: "#22c8e6", match: "Tailwind", x: -205, y: -240, z: -0.24 },
  { id: "hono", label: { fr: "Hono", en: "Hono" }, icon: "si:hono", group: "web", main: false, color: "#f08a3c", match: "Hono", x: -130, y: 190, z: -0.78 },
  { id: "drizzle", label: { fr: "Drizzle", en: "Drizzle" }, icon: "si:drizzle", group: "web", main: false, color: "#C5F74F", match: "Drizzle", x: 85, y: 110, z: -0.83 },
  { id: "tanstack", label: { fr: "TanStack Start, Query", en: "TanStack Start, Query" }, icon: "si:tanstack", group: "web", main: true, color: "#f5c542", match: "TanStack", note: { fr: "Applications React typées de bout en bout.", en: "End-to-end type-safe React applications." }, x: 165, y: 45, z: 0.8 },
  { id: "stripe", label: { fr: "Stripe", en: "Stripe" }, icon: "si:stripe", group: "web", main: false, color: "#8b85ff", match: "Stripe", x: -28, y: 62, z: -0.83 },
  { id: "svelte", label: { fr: "Svelte", en: "Svelte" }, icon: "si:svelte", group: "web", main: false, color: "#ff6a3d", match: "Svelte", x: 135, y: -85, z: -0.22 },
  { id: "godot", label: { fr: "Godot", en: "Godot" }, icon: "si:godotengine", group: "game", main: true, color: "#6aa9dc", match: "Godot", note: { fr: "Mes jeux en cours : Fêlure, Voxel Smash, Oui Sergent !", en: "My games in progress: Fêlure, Voxel Smash, Oui Sergent !" }, x: 350, y: -190, z: 0.82 },
  { id: "unity", label: { fr: "Unity", en: "Unity" }, icon: "si:unity", group: "game", main: true, color: "#ffffff", match: "Unity", note: { fr: "Cinq ans de jeux et d'applications AR/VR, quatre certificats.", en: "Five years of games and AR/VR applications, four certificates." }, x: 470, y: -55, z: 0.85 },
  { id: "three", label: { fr: "three.js", en: "three.js" }, icon: "si:threedotjs", group: "game", main: false, color: "#ffffff", match: "Three\\.js", x: 345, y: -45, z: -0.24 },
  { id: "babylon", label: { fr: "Babylon.js", en: "Babylon.js" }, icon: "si:babylondotjs", group: "game", main: false, color: "#e0684b", match: "Babylon", x: 480, y: -245, z: -0.48 },
  { id: "blender", label: { fr: "Blender", en: "Blender" }, icon: "si:blender", group: "game", main: false, color: "#f0903a", match: "Blender", x: 545, y: -165, z: -0.62 },
  { id: "webrtc", label: { fr: "WebRTC", en: "WebRTC" }, icon: "si:webrtc", group: "game", main: false, color: "#ffffff", match: "WebRTC|Netcode", x: 235, y: -235, z: -0.56 },
  { id: "xr", label: { fr: "AR / VR", en: "AR / VR" }, icon: "lu:box", group: "game", main: false, color: "#5eead4", match: "\\bXR\\b|\\bAR\\b|Vuforia", x: 540, y: 75, z: -0.89 },
  { id: "docker", label: { fr: "Docker", en: "Docker" }, icon: "si:docker", group: "prod", main: true, color: "#3aa3f2", match: "Docker", note: { fr: "Tout ce que je livre part en conteneur, sur des serveurs en Europe.", en: "Everything I ship runs in containers, on servers in Europe." }, x: 330, y: 120, z: 0.66 },
  { id: "linux", label: { fr: "Linux", en: "Linux" }, icon: "si:linux", group: "prod", main: false, color: "#FCC624", match: "systemd|Raspberry|Traefik", x: 450, y: 95, z: -0.96 },
  { id: "cicd", label: { fr: "CI/CD", en: "CI/CD" }, icon: "si:github", group: "prod", main: false, color: "#ffffff", match: "", x: 540, y: 175, z: -0.46 },
  { id: "playwright", label: { fr: "Playwright", en: "Playwright" }, icon: "si:playwright", group: "prod", main: false, color: "#45c04b", match: "Playwright", x: 445, y: 215, z: -0.88 },
  { id: "vitest", label: { fr: "Tests", en: "Tests" }, icon: "si:vitest", group: "prod", main: false, color: "#9bc53d", match: "", x: 225, y: 235, z: -0.11 },
  { id: "supervision", label: { fr: "Supervision", en: "Monitoring" }, icon: "lu:server", group: "prod", main: false, color: "#5eead4", match: "systemd", x: 545, y: 265, z: -0.5 },
  { id: "python", label: { fr: "Python", en: "Python" }, icon: "si:python", group: "base", main: false, color: "#5a9fd4", match: "Python", x: 255, y: -25, z: -0.97 },
  { id: "rust", label: { fr: "Rust", en: "Rust" }, icon: "si:rust", group: "base", main: false, color: "#f0a070", match: "Rust", x: 240, y: -110, z: -0.91 },
  { id: "c", label: { fr: "C, C++, C#", en: "C, C++, C#" }, icon: "lu:code", group: "base", main: false, color: "#5eead4", match: "\\bC\\b|C#", x: 110, y: 225, z: -0.12 },
  { id: "pm", label: { fr: "Gestion de projet", en: "Project management" }, icon: "lu:kanban", group: "pm", main: true, color: "#e2b968", match: "", note: { fr: "Charte, découpage, risques, recette : la même méthode pour mes agents IA.", en: "Charter, breakdown, risks, acceptance: the same method for my AI agents." }, x: -420, y: 170, z: 0.83 },
  { id: "process", label: { fr: "Processus métier", en: "Business processes" }, icon: "lu:compass", group: "pm", main: false, color: "#e2b968", match: "", x: -285, y: 120, z: -0.48 },
  { id: "scrum", label: { fr: "PMBOK, Scrum", en: "PMBOK, Scrum" }, icon: "lu:clipboard-list", group: "pm", main: false, color: "#e2b968", match: "", x: -530, y: 115, z: -0.62 },
  { id: "gantt", label: { fr: "WBS, Gantt", en: "WBS, Gantt" }, icon: "lu:target", group: "pm", main: false, color: "#e2b968", match: "", x: -290, y: 240, z: -0.25 },
  { id: "budget", label: { fr: "Budget", en: "Budgeting" }, icon: "lu:gauge", group: "pm", main: false, color: "#e2b968", match: "", x: -530, y: 235, z: -0.62 },
];

/** [from, to] indexes in SKY_NODES; a third value 1 marks a link between two domains (dashed). */
export const SKY_EDGES: [number, number, 1?][] = [[0,3],[3,6],[6,2],[2,5],[3,1],[0,4],[7,16],[16,10],[7,13],[10,18],[18,9],[9,17],[17,8],[17,11],[11,14],[8,12],[9,15],[19,24],[19,22],[22,23],[23,20],[20,21],[20,25],[26,27],[27,29],[29,28],[28,31],[26,30],[32,33],[32,34],[35,37],[37,39],[35,36],[36,38],[1,7,1],[1,35,1],[9,26,1],[10,19,1],[20,26,1],[9,32,1],[32,26,1]];
