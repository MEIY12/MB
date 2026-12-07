import Link from "next/link";

import {
  MACRO_HEADER_LOGO_ALT,
  MACRO_HEADER_LOGO_SRC,
  macroHomeContent,
} from "@/lib/macro-home/content";

export function MacroHeader() {
  const { chrome } = macroHomeContent;

  return (
    <header className="macro-header-macro">
      <div className="macro-header__utility">
        <div className="macro-container macro-header__utility-inner">
          <div className="macro-header__pills">
            <a className="macro-pill macro-pill--active" href="https://hacetecliente.macro.com.ar/">
              Para vos
            </a>
            <a className="macro-pill" href="https://hacetecliente.macro.com.ar/empresas">
              Para tu Negocio
            </a>
          </div>
          <div className="macro-header__utility-links">
            <a href="https://www.macro.com.ar/conocenos/canales-de-atencion/turnos-online">
              Turnos online
            </a>
            <span className="macro-header__sep">|</span>
            <a href="https://www.macro.com.ar/eme">Contactanos</a>
            <span className="macro-header__sep">|</span>
            <a href="https://www.macro.com.ar/conocenos/canales-de-atencion/buscador-de-cajeros-y-sucursales">
              Cajeros y Sucursales
            </a>
          </div>
        </div>
      </div>
      <div className="macro-header__main">
        <div className="macro-container macro-header__main-inner">
          <Link href="/en-US/home-page" className="macro-header__logo" aria-label="Banco Macro">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={MACRO_HEADER_LOGO_SRC} alt={MACRO_HEADER_LOGO_ALT} width={172} height={38} />
          </Link>
          <nav className="macro-header__nav" aria-label="Principal">
            {chrome.nav.map((item) => (
              <a key={item.label} href={item.href} className="macro-header__nav-link">
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
      <div className="macro-header__banca">
        <div className="macro-container">
          <div className="macro-banca-tabs">
            <span className="macro-banca-tabs__tab macro-banca-tabs__tab--active">
              BANCA INTERNET
            </span>
            <a
              className="macro-banca-tabs__link"
              href="https://www.macro.com.ar/acceso-banca-internet"
            >
              Personas
            </a>
            <a
              className="macro-banca-tabs__link"
              href="https://www.macro.com.ar/acceso-banca-internet-empresas"
            >
              Empresas
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
