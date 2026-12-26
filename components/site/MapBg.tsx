// Fondo de mapa ilustrativo para las cards de sucursales de la home (seccion "Vení a verlos").
// No es un mapa real: es un dibujo de calles en SVG, sin servicios de mapas de por medio, asi no
// hay que pagar una API ni cargar tiles de afuera para algo que va casi transparente atras del texto.
//
// Hay tres tipos de mapa y cada card usa uno distinto, segun su posicion en la lista:
// 0 costa: la orilla del rio a la derecha, con la costanera siguiendo la curva (Zona Norte, sobre Libertador);
// 1 grilla: damero casi derecho con una diagonal y una via de tren (CABA, Palermo);
// 2 rotonda: una plaza redonda con avenidas que salen para todos lados (Zona Oeste, Moron).
// Si se agrega una cuarta sucursal vuelve a empezar por la costa, por eso es posicion modulo 3.
//
// Los detalles chicos (el angulo de las calles, el ancho de las manzanas, cuantas avenidas salen de
// la rotonda) salen del nombre de la sucursal. El mismo nombre da siempre el mismo dibujo, en el
// servidor y en el navegador, asi que no hay saltos al hidratar.
//
// Los estilos (la mascara que lo desvanece hacia el texto y el efecto del hover) estan en ribera.css,
// en la parte de mapa de fondo.

// Hash FNV-1a del texto: lo convierte en un numero de 32 bits para usar de semilla.
// Por ejemplo "CABA" da siempre el mismo numero, y "Zona Norte" uno bien distinto.
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    // Multiplicar por el primo de FNV con Math.imul mantiene la cuenta en 32 bits; con * comun
    // el numero se va de rango y JS pierde precision.
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Generador de numeros al azar con semilla (mulberry32). Devuelve una funcion que en cada llamada
// da un numero entre 0 y 1, siempre la misma secuencia para la misma semilla. Math.random no sirve
// aca porque daria un mapa distinto en el servidor y en el navegador.
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// El dibujo mide 600 por 300 y va anclado arriba a la derecha (xMaxYMin slice), asi el pin queda
// siempre en la zona libre de la card, a la derecha del nombre, sea la card ancha o angosta.
const W = 600;
const H = 300;
const PIN = { x: 450, y: 62 };
// Hasta donde se estiran las lineas. Con la grilla girada hace falta pasarse bastante del dibujo,
// si no se ven las puntas de las calles en las esquinas.
const FAR = 900;

// Paleta del mapa: manzanas un poco mas oscuras que la card, calles del color de la card y avenidas
// en blanco, como un mapa en modo claro. Plaza y agua apenas teñidas, casi grises.
const C = {
  block: "#ebeae5",
  street: "#f7f7f5",
  avenue: "#fff",
  park: "#e1e5dc",
  water: "#dde3e7",
  shore: "#d2d9de",
  rail: "#d9d8d2",
};

// Damero de calles alrededor del pin, girado angle grados. sx y sy son el ancho y el alto de las
// manzanas. Va de -9 a 9 cuadras para cada lado y la cuadra 0 pasa justo por el pin, asi las avenidas
// que se dibujan despues cruzan exactamente ahi. width es el grosor de las calles comunes.
function Grid({ angle, sx, sy, width = 4.5 }: { angle: number; sx: number; sy: number; width?: number }) {
  const ks = Array.from({ length: 19 }, (_, i) => i - 9);
  return (
    <g transform={`rotate(${angle.toFixed(2)} ${PIN.x} ${PIN.y})`}>
      {ks.map((k) => <line key={`v${k}`} x1={PIN.x + k * sx} y1={-FAR} x2={PIN.x + k * sx} y2={FAR} stroke={C.street} strokeWidth={width} />)}
      {ks.map((k) => <line key={`h${k}`} x1={-FAR} y1={PIN.y + k * sy} x2={FAR + W} y2={PIN.y + k * sy} stroke={C.street} strokeWidth={width} />)}
    </g>
  );
}

// Avenida recta que pasa por el pin con el angulo dado (0 es horizontal, 90 vertical).
function Avenue({ angle, width = 12 }: { angle: number; width?: number }) {
  return <line x1={PIN.x - FAR} y1={PIN.y} x2={PIN.x + FAR} y2={PIN.y} stroke={C.avenue} strokeWidth={width} transform={`rotate(${angle.toFixed(2)} ${PIN.x} ${PIN.y})`} />;
}

type Between = (min: number, max: number) => number;

// Costa: la orilla baja en curva por la derecha y el agua ocupa todo lo que queda a su derecha.
// Las calles se recortan contra la tierra con un clipPath, asi no se meten en el rio, y la costanera
// copia la curva de la orilla corrida 22px hacia la tierra.
// x0 es donde la orilla toca el borde de arriba; por ejemplo con 508 el agua arranca a unos 58px del pin.
function Coast({ between, id }: { between: Between; id: string }) {
  const x0 = between(500, 516);
  const shore = `M ${x0} -20 C ${x0 + 22} 50, ${x0 - 18} 130, ${x0 + 28} 200 S ${x0 + 90} 290, ${x0 + 140} 330`;
  const angle = between(-16, -8);
  return (
    <>
      <defs>
        <clipPath id={id}>
          <path d={`M -20 -20 L ${x0} -20 C ${x0 + 22} 50, ${x0 - 18} 130, ${x0 + 28} 200 S ${x0 + 90} 290, ${x0 + 140} 330 L -20 330 Z`} />
        </clipPath>
      </defs>
      <path d={`${shore} L ${W + 60} 330 L ${W + 60} -20 Z`} fill={C.water} />
      <g clipPath={`url(#${id})`}>
        <Grid angle={angle} sx={between(52, 62)} sy={between(38, 46)} />
        <Avenue angle={angle} />
        <Avenue angle={angle + 90} width={10} />
      </g>
      <path d={shore} fill="none" stroke={C.shore} strokeWidth="2" />
      <path d={shore} fill="none" stroke={C.avenue} strokeWidth="11" transform="translate(-22 0)" />
      {/* Dos muelles cortitos que se meten en el agua, para que se lea como costa y no como un parche gris. */}
      <line x1={x0 + 6} y1={150} x2={x0 + 46} y2={140} stroke={C.street} strokeWidth="5" strokeLinecap="round" />
      <line x1={x0 + 40} y1={238} x2={x0 + 78} y2={226} stroke={C.street} strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

// Grilla: damero casi derecho (entre 4 y 10 grados), una avenida diagonal que cruza por el pin, una
// plaza a una o dos cuadras y una via de tren en curva por abajo. La via es una linea gris ancha con
// otra punteada encima del color de las calles, que hace de durmientes.
function Checker({ between, pick }: { between: Between; pick: () => number }) {
  const angle = between(4, 10) * (pick() < 0.5 ? -1 : 1);
  const sx = between(48, 58);
  const sy = between(34, 42);
  const park = { c: Math.round(between(1, 2)) * (pick() < 0.5 ? -1 : 1), f: pick() < 0.5 ? 0 : -1 };
  const diag = between(38, 52) * (pick() < 0.5 ? -1 : 1);
  const railY = between(190, 220);
  const rail = `M -20 ${railY} C 180 ${railY - 50}, 360 ${railY + 60}, ${W + 40} ${railY - 30}`;
  return (
    <>
      <g transform={`rotate(${angle.toFixed(2)} ${PIN.x} ${PIN.y})`}>
        <rect x={PIN.x + park.c * sx + 4} y={PIN.y + park.f * sy + 4} width={sx - 8} height={sy - 8} rx="6" fill={C.park} />
      </g>
      <Grid angle={angle} sx={sx} sy={sy} />
      <Avenue angle={angle} />
      <Avenue angle={angle + 90} />
      <Avenue angle={angle + diag} width={9} />
      <path d={rail} fill="none" stroke={C.rail} strokeWidth="7" />
      <path d={rail} fill="none" stroke={C.street} strokeWidth="3" strokeDasharray="10 8" />
    </>
  );
}

// Rotonda: la plaza redonda va justo debajo del pin y de ahi salen entre 5 y 7 avenidas repartidas
// en circulo, con un giro inicial al azar para que no queden siempre en las mismas horas del reloj.
// Atras hay un damero bien girado y con calles mas finitas, y un anillo grande de 130px que hace de
// boulevard de circunvalacion. Por ejemplo con 6 avenidas salen una cada 60 grados.
function Roundabout({ between }: { between: Between }) {
  const n = Math.round(between(5, 7));
  const start = between(0, 360 / n);
  return (
    <>
      <Grid angle={between(22, 34)} sx={between(46, 54)} sy={between(46, 54)} width={3.5} />
      <circle cx={PIN.x} cy={PIN.y} r="130" fill="none" stroke={C.street} strokeWidth="8" />
      {Array.from({ length: n }, (_, i) => (
        <line key={i} x1={PIN.x + 40} y1={PIN.y} x2={PIN.x + FAR} y2={PIN.y} stroke={C.avenue} strokeWidth={i % 2 ? 8 : 11} transform={`rotate(${(start + (i * 360) / n).toFixed(2)} ${PIN.x} ${PIN.y})`} />
      ))}
      <circle cx={PIN.x} cy={PIN.y} r="38" fill={C.park} stroke={C.avenue} strokeWidth="12" />
    </>
  );
}

// seed: el nombre de la sucursal, para los detalles. variant: la posicion de la card en la lista,
// que elige el tipo de mapa (ver la lista de arriba).
export default function MapBg({ seed, variant }: { seed: string; variant: number }) {
  const h = hash(seed);
  const pick = seeded(h);
  const between: Between = (min, max) => min + pick() * (max - min);
  // El modulo con el + 3 y otra vez % 3 es para que un numero negativo tambien caiga entre 0 y 2.
  const kind = ((variant % 3) + 3) % 3;

  return (
    <div className="map-bg" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMin slice" width="100%" height="100%">
        <rect width={W} height={H} fill={C.block} />
        {/* El id del recorte de la costa sale del hash: tiene que ser unico en la pagina y estable entre servidor y navegador. */}
        {kind === 0 && <Coast between={between} id={`map-land-${h}`} />}
        {kind === 1 && <Checker between={between} pick={pick} />}
        {kind === 2 && <Roundabout between={between} />}
        <g className="map-pin">
          <circle className="map-pin-halo" cx={PIN.x} cy={PIN.y} r="26" />
          <circle cx={PIN.x} cy={PIN.y} r="10" fill="var(--ink)" stroke="#fff" strokeWidth="3" />
          <circle cx={PIN.x} cy={PIN.y} r="3.5" fill="var(--acc)" />
        </g>
      </svg>
    </div>
  );
}
