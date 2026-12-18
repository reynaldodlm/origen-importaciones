import { Nav } from "@/components/landing/nav";
import { Benefits, FinalCta, Footer, Hero, Kilo, Routes, Steps, Track } from "@/components/landing/sections";

export default function Home() {
  return (
    <main className="flex-1 overflow-x-clip bg-white">
      <Nav />
      <Hero />
      <Routes />
      <Benefits />
      <Steps />
      <Kilo />
      <Track />
      <FinalCta />
      <Footer />
    </main>
  );
}
