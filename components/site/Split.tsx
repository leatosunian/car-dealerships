import { Fragment, type CSSProperties } from "react";

// Helpers para partir un texto en pedazos animables. No tienen estado, asi que se pueden usar
// tanto en paginas de servidor como en componentes cliente.
// La animacion en si vive en app/(home)/motion.css (clases w y ltr).

// Parte un titulo en palabras para que cada una suba desde abajo de su propia mascara.
// Se usa en los h1 de todas las paginas publicas (home, stock, ficha, cotizar, financiacion, nosotros).
// text: el texto a partir. from: desde que numero arranca a contar, sirve cuando el titulo
// tiene dos partes (una en grafito y otra en amarillo) y la segunda tiene que seguir la cuenta.
// Por ejemplo Words con "El próximo auto," da tres palabras con indices 0, 1 y 2, y despues
// Words con "sin vueltas." y from 3 sigue con 3 y 4, asi la cascada no se reinicia en el color.
// El indice va en la variable --i y el CSS lo multiplica por 75ms para escalonar la entrada.
export function Words({ text, from = 0 }: { text: string; from?: number }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {/* El espacio va afuera de las cajas para que el navegador pueda cortar la linea ahi */}
          {i > 0 && " "}
          <span className="w">
            <span style={{ "--i": from + i } as CSSProperties}>{word}</span>
          </span>
        </Fragment>
      ))}
    </>
  );
}

// Parte una palabra en letras, para las marcas de agua gigantes (Ribera, Stock, Cuotas) y el loader.
// Cada letra lleva su indice en --i, por ejemplo "Stock" da S 0, t 1, o 2, c 3, k 4.
// Array.from en vez de split("") porque recorre por caracter y no por mitades de UTF-16.
export function Letters({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((ch, i) => (
        <span key={i} className="ltr" style={{ "--i": i } as CSSProperties}>{ch}</span>
      ))}
    </>
  );
}
