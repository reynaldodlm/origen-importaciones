export default function Loading() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-6 sm:px-8 lg:pt-14" aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-4 w-32" />
      <div className="skeleton mt-4 h-12 w-[min(520px,90%)]" />
      <div className="skeleton mt-8 h-[260px] w-full rounded-[2rem]" />
      <div className="mt-10 grid gap-2.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-[76px] w-full rounded-[1.5rem]" style={{ animationDelay: `${i * 120}ms` }} />
        ))}
      </div>
    </div>
  );
}
