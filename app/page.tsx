import { VillageGame } from "@/components/village/village-game";

export default function Home() {
  return (
    <main className="flex h-dvh items-center justify-center overflow-hidden bg-[#2f4a2c]">
      <h1 className="sr-only">클로이드밸리</h1>
      <VillageGame />
    </main>
  );
}
