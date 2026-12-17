export default function Loading() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-8 lg:pt-12" aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-4 w-40" />
      <div className="skeleton mt-4 h-12 w-[min(560px,90%)]" />
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-[170px] rounded-[1.75rem]" style={{ animationDelay: `${i * 100}ms` }} />
        ))}
      </div>
      <div className="skeleton mt-6 h-[320px] rounded-[2rem]" />
    </div>
  );
}
