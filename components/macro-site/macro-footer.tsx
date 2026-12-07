import { macroHomeContent } from "@/lib/macro-home/content";

export function MacroFooter() {
  const { chrome } = macroHomeContent;
  const copyBg = chrome.copyBg.replace("http://localhost:4000", "https://www.macro.com.ar");

  return (
    <footer className="macro-footer">
      <div className="macro-container macro-footer__sub">
        <ul className="macro-footer__sub-links">
          {chrome.subfooter.map((l) => (
            <li key={l.label}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
        </ul>
        <div className="macro-footer__social">
          {chrome.appBar.map((item) =>
            item.label ? (
              <a key={item.href} href={item.href} className="macro-footer__social-text">
                {item.label}
              </a>
            ) : (
              <a key={item.href} href={item.href} className="macro-footer__social-icon" aria-hidden>
                <span className="sr-only">{item.cls}</span>
              </a>
            )
          )}
        </div>
      </div>
      <div className="macro-container macro-footer__columns">
        {chrome.columns.map((col) => (
          <span key={col.title} style={{ display: "contents" }}>
            <details className="macro-footer__col" open>
              <summary>{col.title}</summary>
              <ul>
                {col.links.slice(1, 12).map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </details>
          </span>
        ))}
      </div>
      <div className="macro-footer__copy">
        <a
          href={chrome.copyImg}
          className="macro-footer__bcra"
          style={{ backgroundImage: copyBg }}
          aria-label="Usuarios financieros"
        />
        <p>{chrome.copyright}</p>
      </div>
    </footer>
  );
}
