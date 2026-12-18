const illustrations = {
  products: { src: "/images/portal/products-apple.png", viewBox: "478 36 815 976" },
  statistics: { src: "/images/portal/statistics-bee.png", viewBox: "515 100 849 840" },
  account: { src: "/images/portal/account-hen.png", viewBox: "481 48 1022 948" },
};

export function PortalIllustration({ kind }: { kind: keyof typeof illustrations }) {
  const illustration = illustrations[kind];
  return <span className="portal-dashboard-icon" aria-hidden="true">
    <svg width="40" height="40" viewBox={illustration.viewBox} focusable="false">
      <image href={illustration.src} width="1920" height="1080" />
    </svg>
  </span>;
}
