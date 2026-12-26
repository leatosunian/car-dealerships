import Image from "next/image";
import Link from "next/link";
import { getPublicCars, formatKm } from "@/lib/cars";
import { branches, site } from "@/lib/site";
import { ArrowIcon, CheckIcon, SwapIcon, TagIcon } from "@/components/site/icons";
import { CarPhoto } from "@/components/site/CarCards";
import { FinanceTeaser, HomeArrivals, HomeQuote, HomeSearch } from "@/components/site/HomeClient";
import { Letters, Words } from "@/components/site/Split";
import MapBg from "@/components/site/MapBg";
import heroImg from "@/public/images/hero-tiguan.jpg";
import buyImg from "@/public/images/c6.jpg";
import shifterImg from "@/public/images/i3.jpg";
import interiorImg from "@/public/images/i1.jpg";

export const dynamic = "force-dynamic";

const promises = [
  { t: "Revisión de 150 puntos", d: "Mecánica, electrónica, chapa y documentación. Te damos el informe completo, no un resumen." },
  { t: "Garantía escrita de 6 meses", d: "Motor y caja cubiertos en cualquier usado que compres, sin letra chica." },
  { t: "Transferencia y 08 incluidos", d: "Nos ocupamos del registro, la verificación policial y el formulario 08." },
  { t: "El precio publicado es el que pagás", d: "Gastos de patentamiento y flete detallados antes de reservar." },
];

const H2 = "text-[38px] font-semibold leading-none tracking-[-0.05em] lg:text-[60px]";

export default async function Home() {
  const cars = await getPublicCars();
  const featured = cars.find((c) => c.status === "OPORTUNIDAD") ?? cars[0];

  // Carrocerías con más unidades, con la foto del último auto de cada una.
  const byBody = new Map<string, { count: number; car: (typeof cars)[number] }>();
  for (const car of cars) {
    const entry = byBody.get(car.body);
    if (entry) entry.count++;
    else byBody.set(car.body, { count: 1, car });
  }
  const bodies = Array.from(byBody.entries()).sort((a, b) => b[1].count - a[1].count).slice(0, 4);

  const brandCounts = new Map<string, number>();
  for (const car of cars) brandCounts.set(car.brand, (brandCounts.get(car.brand) ?? 0) + 1);
  const brands = Array.from(brandCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <main>
      {/* Hero */}
      <section className="sheet mx-2.5 mt-2.5 lg:mx-8 lg:mt-6">
        {/* En desktop el hero ocupa casi toda la pantalla. Los 140px que se restan son el margen de arriba (24),
            el padding de la hoja donde va el header (92) y otros 24 abajo para que se vea el final de la hoja
            y se entienda que hay mas para scrollear. Por ejemplo en una ventana de 996px de alto queda en 856. El min y el max son para que en pantallas muy bajas no se pise el texto
            con la card y en monitores muy altos la foto no se estire de mas. Se usa svh y no vh para que la
            barra del navegador no lo haga saltar.
            El 100svh va dividido por --rb-z, la escala por alto de ribera.css: con zoom el svh tambien se achica,
            asi que sin la division el hero quedaria mas bajo que la pantalla. Por ejemplo en una ventana de 682px
            el zoom es 0.76, el hero mide 760 en px del diseño y en pantalla se ve de 576, justo hasta el borde. */}
        <div className="relative flex flex-col lg:block lg:h-[calc(100svh/var(--rb-z,1)-140px)] lg:min-h-[620px] lg:max-h-[940px]">
          {/* Coreografia de entrada (motion.css): la hoja se abre, las letras de la marca de agua suben,
              la foto se barre y se enciende, el titulo sube palabra por palabra y despues caen el texto,
              los botones y la card de la oportunidad. Los --d son los delays de cada parte. */}
          <span aria-hidden="true" data-in="letters" data-drift className="watermark left-4 top-3 text-[96px] [--d:150ms] lg:left-[30px] lg:top-0 lg:text-[236px]"><Letters text={site.name} /></span>
          {/* Foto a la derecha, sin nada encima del auto; los bordes se funden con la hoja */}
          <div data-in="photo" data-plx className="hero-photo relative mt-[60px] h-[240px] [--d:250ms] sm:h-[340px] lg:absolute lg:bottom-[64px] lg:left-[33%] lg:right-0 lg:top-0 lg:mt-0 lg:h-auto">
            <Image src={heroImg} alt="Volkswagen Tiguan Allspace gris con las luces encendidas" fill priority sizes="(min-width: 1024px) 67vw, 100vw" className="object-cover" style={{ objectPosition: "48% 55%" }} />
          </div>
          <div className="relative flex flex-col gap-5 px-6 pb-6 lg:absolute lg:bottom-[128px] lg:left-9 lg:w-[520px] lg:gap-6 lg:p-0">
            <h1 className="text-[42px] font-medium leading-[0.98] tracking-[-0.05em] [--d:500ms] lg:text-[64px]">
              <Words text="El próximo auto," /> <span style={{ color: "var(--acc)" }}><Words text="sin vueltas." from={3} /></span>
            </h1>
            <p data-in="fade" className="max-w-[460px] text-[15.5px] font-light leading-relaxed [--d:900ms] lg:text-[17px]" style={{ color: "var(--silver)" }}>
              0km de todas las marcas, usados revisados uno por uno y tu auto tomado como parte de pago. Todo en la misma visita.
            </p>
            <div data-in="stagger" className="mt-1 flex flex-col gap-2.5 [--d:1050ms] sm:flex-row">
              <Link href="/vehicles" className="btn acc go">Ver el stock<span className="arrow"><ArrowIcon /></span></Link>
              <Link href="/cotizar" className="btn dline">Cotizar mi usado</Link>
            </div>
          </div>
          {featured && (
            <Link
              href={`/vehicles/${featured.uuid}`}
              data-in="slide"
              className="lift relative m-2 mt-0 flex items-center gap-4 rounded-[26px] p-3 [--d:1300ms] lg:absolute lg:right-9 lg:top-6 lg:m-0 lg:gap-5 lg:p-3 lg:pr-5"
              style={{ background: "rgba(245,245,242,0.94)", color: "var(--ink)" }}
            >
              <span className="relative h-[72px] w-[96px] flex-none overflow-hidden rounded-[18px]" style={{ background: "var(--ink)" }}>
                <CarPhoto car={featured} sizes="96px" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="mut text-[13px]">{featured.status === "OPORTUNIDAD" ? "Oportunidad de la semana" : "Recién llegado"}</span>
                <span className="line-clamp-1 text-[16px] font-semibold tracking-[-0.02em] lg:max-w-[240px] lg:text-[18px]">{featured.name}</span>
                <span className="num mut text-[12px]">{featured.year} · {formatKm(featured.km)}</span>
              </span>
              <span className="hidden whitespace-nowrap text-[26px] font-semibold tracking-[-0.04em] lg:block">{featured.priceLabel}</span>
              <span className="arrow acc"><ArrowIcon /></span>
            </Link>
          )}
          {/* Buscador adentro de la hoja. En desktop ocupa la franja de abajo, alineado con el borde izquierdo
              de la foto (el mismo 33%) y con el margen derecho de la card de arriba, asi queda debajo del auto
              y no choca con los botones de la izquierda. Pisa un poco el borde de abajo de la foto, pero ahi
              la foto ya se funde con el negro asi que no se nota el corte. El bloque del titulo va a 128px del
              piso justamente para quedar por encima de la barra (28 de margen mas 78 de alto mas un aire), porque
              en pantallas de 1024 el 33% cae antes de donde terminan los botones y se tocaban. En mobile va al final de la hoja,
              debajo de la card de la oportunidad. */}
          <div data-in="fade" className="relative z-[6] m-2 mt-0 [--d:1400ms] lg:absolute lg:bottom-7 lg:left-[33%] lg:right-9 lg:m-0">
            <HomeSearch />
          </div>
        </div>
      </section>

      {/* Comprá · Vendé · Cambiá */}
      <section className="px-2.5 pt-16 lg:px-16 lg:pt-28">
        <div className="mb-7 flex flex-col gap-4 px-2.5 lg:mb-9 lg:flex-row lg:items-end lg:justify-between lg:gap-16 lg:px-0">
          <h2 data-r="title" className={H2}>Comprá, vendé o <span className="hl">cambiá</span>.</h2>
          <p data-r="up" className="mut max-w-[380px] text-[15px] leading-relaxed lg:text-[16.5px]">Las tres cosas se resuelven en una sola visita, con un asesor que te acompaña de punta a punta.</p>
        </div>
        <div className="grid gap-2.5 lg:grid-cols-[1.25fr_1fr_1fr] lg:gap-5">
          <Link href="/vehicles" data-r="card" className="lift relative block h-[340px] overflow-hidden rounded-[28px] lg:h-[400px] lg:rounded-[32px]" style={{ background: "var(--ink)", color: "var(--paper)" }}>
            <Image src={buyImg} alt="" fill sizes="(min-width: 1024px) 40vw, 95vw" className="object-cover" />
            <div className="glass absolute inset-x-3 bottom-3 flex items-end justify-between gap-5 rounded-3xl p-6">
              <span className="flex flex-col gap-2">
                <span className="text-[28px] font-semibold tracking-[-0.04em] lg:text-[30px]">Comprá</span>
                <span className="text-[15px] leading-normal" style={{ color: "var(--silver)" }}>0km de concesionario oficial y usados con garantía escrita.</span>
              </span>
              <span className="arrow inv" style={{ width: 48, height: 48 }}><ArrowIcon /></span>
            </div>
          </Link>
          <Link href="/cotizar" data-r="card" className="lift flex h-[300px] flex-col justify-between rounded-[28px] p-7 lg:h-[400px] lg:rounded-[32px] lg:p-[30px]" style={{ background: "var(--panel)" }}>
            <span className="icon-tile flex h-16 w-16 items-center justify-center rounded-[22px]"><TagIcon /></span>
            <span className="flex flex-col gap-2.5">
              <span className="text-[28px] font-semibold tracking-[-0.04em] lg:text-[30px]">Vendé</span>
              <span className="mut text-[15px] leading-normal">Revisamos tu auto en 40 minutos y te damos una oferta firme en el día.</span>
            </span>
            <span className="row-link text-[15px] font-medium">Cotizar mi usado<span className="arrow"><ArrowIcon /></span></span>
          </Link>
          <Link href="/financiacion" data-r="card" className="lift flex h-[300px] flex-col justify-between rounded-[28px] p-7 lg:h-[400px] lg:rounded-[32px] lg:p-[30px]" style={{ background: "var(--stone)" }}>
            <span className="icon-tile flex h-16 w-16 items-center justify-center rounded-[22px]"><SwapIcon /></span>
            <span className="flex flex-col gap-2.5">
              <span className="text-[28px] font-semibold tracking-[-0.04em] lg:text-[30px]">Cambiá</span>
              <span className="text-[15px] leading-normal" style={{ color: "var(--ink-5)" }}>Entregás tu auto como parte de pago y la diferencia la financiás en cuotas.</span>
            </span>
            <span className="row-link text-[15px] font-medium">Ver cómo funciona<span className="arrow"><ArrowIcon /></span></span>
          </Link>
        </div>
      </section>

      {/* Por tipo */}
      {bodies.length > 0 && (
        <section className="px-2.5 pt-16 lg:px-16 lg:pt-28">
          <div className="mb-7 flex items-end justify-between gap-6 px-2.5 lg:mb-9 lg:px-0">
            <h2 data-r="title" className={H2}>¿Qué estás buscando?</h2>
            <Link href="/vehicles" data-r="fade" className="btn line go hidden lg:inline-flex">Todo el stock<span className="arrow"><ArrowIcon /></span></Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-5">
            {bodies.map(([body, { count, car }]) => (
              <Link key={body} href={`/vehicles?body=${encodeURIComponent(body)}`} data-r="card" className="lift relative block h-[220px] overflow-hidden rounded-[26px] lg:h-[380px] lg:rounded-[32px]" style={{ background: "var(--ink)", color: "var(--paper)" }}>
                <CarPhoto car={car} sizes="(min-width: 1024px) 25vw, 50vw" />
                <div className="glass absolute inset-x-2 bottom-2 flex items-center justify-between rounded-[20px] py-3 pl-4 pr-2 lg:inset-x-2.5 lg:bottom-2.5 lg:rounded-[22px] lg:py-4 lg:pl-5 lg:pr-2.5">
                  <span className="flex flex-col gap-1">
                    <span className="text-[18px] font-semibold tracking-[-0.03em] lg:text-[22px]">{body}</span>
                    <span className="num text-[12px] lg:text-[12.5px]" style={{ color: "var(--silver)" }}>{count} {count === 1 ? "unidad" : "unidades"}</span>
                  </span>
                  <span className="arrow inv hidden lg:inline-flex"><ArrowIcon /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recién llegados */}
      <section className="px-2.5 pt-16 lg:px-16 lg:pt-28">
        <HomeArrivals cars={cars.slice(0, 9)} />
      </section>

      {/* Usado */}
      <section className="px-2.5 pt-16 lg:px-16 lg:pt-28">
        <div data-r="up" className="panel flex flex-col gap-4 p-2 lg:flex-row lg:p-4">
          <div className="flex flex-1 flex-col gap-7 px-4 py-6 lg:px-9 lg:py-10">
            <h2 data-r="title" className="text-[36px] font-semibold leading-none tracking-[-0.05em] lg:text-[52px]">
              Tu usado vale.<br /><span style={{ color: "var(--ash)" }}>Te decimos cuánto, <span className="hl">hoy</span>.</span>
            </h2>
            <p className="mut max-w-[520px] text-[15px] leading-relaxed lg:text-[16.5px]">
              Cargá tres datos y un tasador te responde por WhatsApp. La oferta firme llega después de una revisión de 40 minutos en cualquiera de nuestras sucursales.
            </p>
            <HomeQuote />
            <ol className="mt-2 grid grid-cols-3 gap-3 border-t pt-6 lg:gap-5" style={{ borderColor: "var(--stone)" }}>
              {["Cargás los datos", "Lo revisamos en 40 min", "Oferta firme en el día"].map((t, i) => (
                <li key={t} data-r="up" className="flex flex-col gap-1.5">
                  <span className="num mut text-[12.5px]">Paso {i + 1}</span>
                  <span className="text-[14px] font-medium lg:text-[15.5px]">{t}</span>
                </li>
              ))}
            </ol>
          </div>
          <div data-r="media" data-plx className="relative h-[240px] overflow-hidden rounded-[22px] lg:h-auto lg:w-[560px] lg:rounded-[26px]" style={{ background: "var(--ink)" }}>
            <Image src={shifterImg} alt="" fill sizes="(min-width: 1024px) 560px, 95vw" className="object-cover" />
            <span data-r="pop" className="glass absolute bottom-4 left-4 flex origin-bottom-left flex-col gap-1 rounded-[20px] px-[18px] py-3.5">
              <span className="text-[13px]" style={{ color: "var(--silver)" }}>Tomamos usados de hasta</span>
              <span className="text-[24px] font-semibold tracking-[-0.03em]" style={{ color: "var(--acc)" }}>15 años</span>
            </span>
          </div>
        </div>
      </section>

      {/* Financiación */}
      <section className="px-2.5 pt-2.5 lg:px-16 lg:pt-6">
        <div data-r="up" className="relative flex flex-col gap-8 overflow-hidden rounded-[28px] p-2 pt-8 lg:flex-row lg:gap-14 lg:rounded-[32px] lg:p-14" style={{ background: "var(--ink)", color: "var(--paper)" }}>
          <div className="flex flex-1 flex-col justify-between gap-6 px-4 lg:px-0">
            <div className="flex flex-col gap-[22px]">
              <h2 data-r="title" className="text-[34px] font-medium leading-none tracking-[-0.05em] lg:text-[52px]">
                Cuotas fijas en pesos.<br /><span className="hl-d">Ves el CFT antes de firmar.</span>
              </h2>
              <p className="max-w-[460px] text-[15px] leading-relaxed lg:text-[16.5px]" style={{ color: "var(--fog)" }}>
                Trabajamos con <span style={{ color: "var(--paper)" }}>4 bancos y financieras</span> para conseguirte la mejor tasa. Preaprobación en 24 horas, sin cuenta bancaria obligatoria.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {["Tasa fija", "UVA", "0km y usados", "Hasta 60 meses"].map((t) => <span key={t} data-r="pop" className="dchip">{t}</span>)}
            </div>
          </div>
          <FinanceTeaser />
        </div>
      </section>

      {/* Garantía */}
      <section className="flex flex-col gap-2.5 px-2.5 pt-16 lg:flex-row lg:gap-5 lg:px-16 lg:pt-28">
        <div data-r="media" data-plx className="relative h-[280px] flex-none overflow-hidden rounded-[28px] lg:h-[620px] lg:w-[600px] lg:rounded-[32px]" style={{ background: "var(--ink)" }}>
          <Image src={interiorImg} alt="" fill sizes="(min-width: 1024px) 600px, 95vw" className="object-cover" />
        </div>
        <div data-r="up" className="panel flex flex-1 flex-col justify-between gap-6 p-6 lg:p-12">
          <h2 data-r="title" className="text-[34px] font-semibold leading-[1.02] tracking-[-0.05em] lg:text-[48px]">
            Un usado de {site.name}<br /><span style={{ color: "var(--ash)" }}>se compra <span className="hl">tranquilo</span>.</span>
          </h2>
          <ul className="flex flex-col">
            {promises.map((g) => (
              <li key={g.t} data-r="up" className="flex items-start gap-[18px] border-t py-[22px]" style={{ borderColor: "var(--stone)" }}>
                <span className="step-dot flex h-9 w-9 flex-none items-center justify-center rounded-full"><CheckIcon /></span>
                <span className="flex flex-col gap-1">
                  <span className="text-[17px] font-medium tracking-[-0.02em] lg:text-[18px]">{g.t}</span>
                  <span className="mut text-[14.5px] leading-normal lg:text-[15px]">{g.d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Marcas */}
      {brands.length > 0 && (
        <section className="px-2.5 pt-2.5 lg:px-16 lg:pt-6">
          <div data-r="up" className="panel flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:gap-10 lg:px-10 lg:py-9">
            <p className="text-[16px] leading-normal lg:w-[260px] lg:flex-none">0km oficial de {site.officialBrands}. Usados de todas.</p>
            <div className="flex flex-1 flex-wrap gap-2.5">
              {brands.map(([name, count]) => (
                <Link key={name} href={`/vehicles?brand=${encodeURIComponent(name)}`} data-r="pop" className="pill-link flex h-14 items-center gap-2.5 rounded-full border bg-white px-6 text-[16px] font-semibold tracking-[-0.03em] lg:h-16 lg:px-7 lg:text-[17px]" style={{ borderColor: "var(--line)" }}>
                  {name}<span className="num mut text-[12px] font-normal">{count}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sucursales */}
      <section className="px-2.5 pt-16 lg:px-16 lg:pt-28">
        <div className="mb-7 flex items-end justify-between gap-6 px-2.5 lg:mb-9 lg:px-0">
          <h2 data-r="title" className={H2}>Vení a <span className="hl">verlos</span>.</h2>
          <Link href="/nosotros#sucursales" data-r="fade" className="btn line go hidden lg:inline-flex">Ver sucursales<span className="arrow"><ArrowIcon /></span></Link>
        </div>
        <div className="grid gap-2.5 lg:grid-cols-3 lg:gap-5">
          {branches.map((b, i) => (
            <Link key={b.name} href="/nosotros#sucursales" data-r="card" className="panel lift branch-card flex flex-col gap-7 overflow-hidden p-6 lg:p-[30px]">
              {/* Mapa ilustrativo de fondo (components/site/MapBg.tsx): la posicion i elige el tipo, costa, grilla o rotonda.
                  Los hijos de la card llevan relative en ribera.css para quedar por encima. */}
              <MapBg seed={b.name} variant={i} />
              <span className="text-[24px] font-semibold tracking-[-0.04em] lg:text-[26px]">{b.name}</span>
              <span className="flex flex-col gap-1.5 text-[15px] leading-normal">
                <span>{b.addr}</span>
                <span className="mut">{b.kind}</span>
              </span>
              <span className="row-link border-t pt-[18px]" style={{ borderColor: "var(--stone)" }}>
                <span className="num text-[13px]">{b.hours[0].d} · {b.hours[0].h}</span>
                <span className="arrow"><ArrowIcon /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
