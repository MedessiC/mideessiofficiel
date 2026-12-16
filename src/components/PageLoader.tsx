const PageLoader = () => (
  <div
    className="fixed inset-0 z-[9999] flex items-center justify-center bg-white"
    role="status"
    aria-label="Chargement"
  >
    <div
      className="w-10 h-10 rounded-full border-4 border-[#e8ecf1] border-t-[#8e9ab4] animate-spin"
      style={{ animationDuration: '0.8s' }}
    />
  </div>
);

export default PageLoader;
