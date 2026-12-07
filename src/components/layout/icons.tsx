import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps) => ({
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...props,
});

export function IconHome(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" />
    </svg>
  );
}

export function IconBook(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z" />
    </svg>
  );
}

export function IconVariable(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M7.5 10.5 10 13l-2.5 2.5M13 15.5h3.5" />
    </svg>
  );
}

export function IconArray(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="7" width="5" height="10" rx="1.2" />
      <rect x="9.5" y="7" width="5" height="10" rx="1.2" />
      <rect x="16" y="7" width="5" height="10" rx="1.2" />
    </svg>
  );
}

export function IconMatrix(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
    </svg>
  );
}

export function IconText(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 6.5h14M5 6.5V5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v1.5M5 6.5V19M19 6.5V19M5 19h14" />
      <path d="M9 10.5v5M15 10.5v5" />
    </svg>
  );
}

/** Enregistrement : une carte avec des paires champ → valeur. */
export function IconRecord(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M6.5 9.25h4M6.5 12.5h4M6.5 15.75h4" />
      <path d="M13.5 9.25h4M13.5 12.5h4M13.5 15.75h4" />
    </svg>
  );
}

/** Liste chaînée : deux nœuds reliés par un pointeur fléché. */
export function IconList(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="8" width="7.5" height="8" rx="2.2" />
      <rect x="14" y="8" width="7.5" height="8" rx="2.2" />
      <path d="M10 12h4" />
      <path d="m12.4 9.6 2.4 2.4-2.4 2.4" />
    </svg>
  );
}

/** Pile : des cases empilées les unes sur les autres. */
export function IconStack(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="4" width="15" height="4.6" rx="1.5" />
      <rect x="4.5" y="9.7" width="15" height="4.6" rx="1.5" />
      <rect x="4.5" y="15.4" width="15" height="4.6" rx="1.5" />
      <path d="M12 1.8v1.6M10.4 2.9 12 1.6l1.6 1.3" />
    </svg>
  );
}

/** Arbre binaire : une racine reliée à deux enfants. */
export function IconTree(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="5" r="2.4" />
      <circle cx="5.5" cy="18" r="2.4" />
      <circle cx="18.5" cy="18" r="2.4" />
      <path d="M12 7.4 6.6 15.8M12 7.4l5.4 8.4" />
    </svg>
  );
}

/** Graphe : trois nœuds reliés par des arêtes (un triangle ouvert). */
export function IconGraph(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="5.5" cy="6.5" r="2.4" />
      <circle cx="18.5" cy="6.5" r="2.4" />
      <circle cx="12" cy="18" r="2.4" />
      <path d="M7.9 6.5h8.2M6.8 8.7 10.6 15.9M17.2 8.7 13.4 15.9" />
    </svg>
  );
}

/** Diviser pour régner : un rectangle scindé en deux par un trait. */
export function IconDivide(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M12 5.5v13" strokeDasharray="2.4 2.4" />
      <path d="M7.2 12h2.6M14.2 12h2.6" />
      <path d="m9 10.2 1.8 1.8L9 13.8M15 10.2l-1.8 1.8 1.8 1.8" />
    </svg>
  );
}

export function IconSort(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 19V9M10 19V5M15 19v-7M20 19v-4" />
    </svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

/** Condition : un losange de décision avec deux chemins qui divergent. */
export function IconCondition(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5 5.5 9.6 12 15.7 18.5 9.6z" />
      <path d="M8.6 17.4 6.2 20.8M15.4 17.4l2.4 3.4" />
    </svg>
  );
}

/** Expression logique : une table de vérité (entrées → résultat). */
export function IconLogic(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M3.5 9.5h17M3.5 14.5h17M12 4.5v15" />
    </svg>
  );
}

/** Boucle : deux flèches qui forment un cycle (répéter). */
export function IconLoop(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9.5h13M14 6.5l3 3-3 3" />
      <path d="M20 14.5H7M10 11.5l-3 3 3 3" />
    </svg>
  );
}

/** Procédure : une flèche qui entre dans un bloc (appel → action). */
export function IconProcedure(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="9.5" y="6.5" width="11" height="11" rx="2.5" />
      <path d="M2.5 12h6M6 9.5 8.5 12 6 14.5" />
    </svg>
  );
}

/** Fonction : un bloc qui renvoie une valeur vers l'extérieur (retour). */
export function IconFunction(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="6.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 12h6M18.5 9.5 21 12l-2.5 2.5" />
    </svg>
  );
}

/** Pointeur : une flèche qui désigne une case mémoire (adresse → contenu). */
export function IconPointer(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="12.5" y="6.5" width="8" height="11" rx="1.5" />
      <path d="M2.5 12h8M7.5 9.5 10 12l-2.5 2.5" />
      <path d="M16.5 10.5v3" />
    </svg>
  );
}

/** Récursivité : une flèche qui boucle vers le point de départ (appel vers soi-même). */
export function IconRecursion(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="14" r="1.7" />
      <path d="M12 6.5a7.5 7.5 0 1 1-7.5 7.5" />
      <path d="M2.9 11.9 4.5 14l2.2-1.3" />
    </svg>
  );
}

export function IconReference(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 4h9l4 4v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
      <path d="M14 4v5h5M8.5 13h7M8.5 16.5h5" />
    </svg>
  );
}

export function IconSettings(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 14.5a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9c.26.62.87 1.03 1.55 1.05H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function IconPlay(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z" />
    </svg>
  );
}

export function IconPause(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" />
    </svg>
  );
}

export function IconReset(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}

export function IconPrev(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <rect x="5" y="5.5" width="2.6" height="13" rx="1.2" />
      <path d="M18.5 6.6v10.8a1 1 0 0 1-1.54.84l-8.4-5.4a1 1 0 0 1 0-1.68l8.4-5.4a1 1 0 0 1 1.54.84z" />
    </svg>
  );
}

export function IconNext(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <path d="M5.5 6.6v10.8a1 1 0 0 0 1.54.84l8.4-5.4a1 1 0 0 0 0-1.68l-8.4-5.4a1 1 0 0 0-1.54.84z" />
      <rect x="16.4" y="5.5" width="2.6" height="13" rx="1.2" />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4.5 2.8 20h18.4z" />
      <path d="M12 10v4.5M12 17.4v.2" />
    </svg>
  );
}

/** Symbole AlgoLab : trois nœuds reliés (un petit graphe). */
export function AlgoMark(props: IconProps) {
  return (
    <svg
      width={30}
      height={30}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      {...props}
    >
      <path
        d="M8 9.5 16 16l8-6.5M16 16v7"
        stroke="var(--color-accent-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="8" cy="8" r="3.4" fill="var(--color-navy)" />
      <circle cx="24" cy="8" r="3.4" fill="var(--color-accent)" />
      <circle cx="16" cy="24.5" r="3.4" fill="var(--color-navy)" />
      <circle cx="16" cy="16" r="2.4" fill="var(--color-paper)" stroke="var(--color-navy)" strokeWidth="2" />
    </svg>
  );
}
