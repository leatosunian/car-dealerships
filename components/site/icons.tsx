type P = { size?: number; className?: string };

export const ArrowIcon = ({ size = 15 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const BackIcon = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const WaIcon = ({ size = 19 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z" />
    <path d="M9 9.5c.3 1.8 1.7 3.4 3.6 4.1l1-1 1.6.7-.4 1.5c-3 .2-6.2-2.6-6.6-5.6l1.4-.6.8 1.5z" fill="currentColor" stroke="none" />
  </svg>
);

export const MenuIcon = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M5 9h14M5 15h10" />
  </svg>
);

export const CloseIcon = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const SearchIcon = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

export const CheckIcon = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

export const TagIcon = ({ size = 28 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M3 12V4h8l10 10-8 8L3 12z" />
    <circle cx="7.5" cy="8.5" r="1.5" />
  </svg>
);

export const SwapIcon = ({ size = 28 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M4 8h13l-3-3M20 16H7l3 3" />
  </svg>
);

export const InspectIcon = ({ size = 28 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5M8 11l2 2 4-4" />
  </svg>
);

export const WrenchIcon = ({ size = 28 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L4 16.8V20h3.2l5.3-5.3a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.3-.6-.6-2.3z" />
  </svg>
);

export const SortIcon = ({ size = 15 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
  </svg>
);

// Franjas de agua que tapan el reflejo de la R. Son los huecos entre ondas: se pintan del color
// del fondo encima del reflejo, asi la R de abajo queda cortada en rayas como reflejada en el rio.
// Cada par es [y, alto] dentro de la caja de 120. Van de arriba hacia abajo y se hacen mas anchas,
// por eso el reflejo se va desarmando a medida que se aleja de la orilla.
// Despues de y 106 no hace falta tapar nada porque el reflejo termina ahi (la R arranca en y 14).
const WATER_GAPS: [number, number][] = [
  [69, 3],
  [76.5, 3.5],
  [84, 4],
  [91.5, 4.5],
  [99, 4.5],
];

// La R dibujada con relleno (no con trazo) para que se vea igual en cualquier tamaño.
// La caja es de 120 y la R ocupa de y 14 a y 56, justo arriba de la linea de orilla que esta en y 60.
// Va aparte porque se usa dos veces: derecha arriba y espejada abajo como reflejo.
function ReflejoR() {
  return (
    <>
      <rect x="40" y="14" width="10" height="42" />
      {/* Panza de la R: el borde de afuera tiene radio 15 y el agujero de adentro radio 5 */}
      <path d="M40 14H62A15 15 0 0 1 62 44H45V34H62A5 5 0 0 0 62 24H40Z" />
      {/* Pata a 45 grados, cortada plana en y 56 para que apoye sobre la orilla */}
      <path d="M56.5 42.5L63.5 35.5L84.1 56H69.9Z" />
    </>
  );
}

// Simbolo de la marca (propuesta Reflejo): la R y su reflejo en el agua, separados por la orilla.
// Ribera es justo eso, la linea donde termina la tierra y empieza el rio.
// Se usa en el header (42 en escritorio, 40 en celular), en el footer (46) y en el pin del mapa de sucursales (24).
// En el admin va en el rail (32), en el login (36) y en la pantalla de carga (56).
// size: el lado del cuadrado en px. radius: el redondeo de las esquinas en px, igual que antes.
// El viewBox es de 120, asi que el radio se pasa a esa escala: por ejemplo radius 14 con size 42 da 40 unidades.
// bg: el color del cuadrado. Por defecto es --paper, que solo existe en el sitio publico (.rb);
// el admin no tiene --paper y usa --mist para el claro, por eso ahi se pasa bg="var(--mist)".
// No usa clipPath ni mask a proposito: el simbolo aparece varias veces en la misma pagina
// y con ids repetidos algunos navegadores pintan mal, por eso las ondas son rectangulos encima.
export function Mark({ size = 42, radius = 14, bg = "var(--paper)" }: { size?: number; radius?: number; bg?: string }) {
  const rx = (radius * 120) / size;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" className="flex-none">
      <rect width="120" height="120" rx={rx} fill={bg} />
      <g fill="var(--ink)">
        <ReflejoR />
      </g>
      {/* La orilla y el reflejo van en el color de la marca (--mk-water, definido en ribera.css).
          En el admin esa variable no existe, asi que caen al grafito y al 0.42 de siempre. */}
      <rect x="22" y="59" width="76" height="2" fill="var(--mk-water, var(--ink))" />
      {/* Reflejo: la misma R espejada sobre y 60 (y pasa a ser 120 menos y) y mas clara */}
      <g fill="var(--mk-water, var(--ink))" style={{ opacity: "var(--mk-ro, 0.42)" }} transform="translate(0 120) scale(1 -1)">
        <ReflejoR />
      </g>
      {/* Las franjas cubren solo de x 34 a x 90, que es donde esta la R. Si fueran de lado a lado
          taparian las esquinas redondeadas del cuadrado con el color del fondo. */}
      <g fill={bg}>
        {WATER_GAPS.map(([y, h]) => (
          <rect key={y} x="34" y={y} width="56" height={h} />
        ))}
      </g>
    </svg>
  );
}
