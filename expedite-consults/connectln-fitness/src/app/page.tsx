import ConnectLnFitHome from "@/components/ConnectLnFitHome";
import Navbar from "@/components/Navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#07070A]">
      <Navbar />
      <main>
        <ConnectLnFitHome />
      </main>
    </div>
  );
}
