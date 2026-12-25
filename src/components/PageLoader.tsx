const PageLoader = () => (
  <div
    className="fixed inset-0 z-[9998] flex flex-col items-center justify-center gap-4 bg-[#FAFAFA]/95 backdrop-blur-[2px]"
    role="status"
    aria-live="polite"
    aria-label="Chargement de la page"
  >
    <img
      src="/mideessi-light.webp"
      alt="MIDEESSI"
      className="h-8 w-auto object-contain select-none"
      loading="eager"
      decoding="sync"
    />
    <div
      className="w-8 h-8 rounded-full border-[2.5px] border-[#E5E7EB] border-t-[#191970] animate-spin"
      style={{ animationDuration: '0.7s' }}
    />
  </div>
);

export default PageLoader;
