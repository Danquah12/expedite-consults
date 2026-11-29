import { getRecentSearches, queryTorrents } from "@/lib/storage";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [popular, recent, history] = await Promise.all([
    queryTorrents({ section: "popular", sort: "seeders" }),
    queryTorrents({ section: "recent", sort: "newest" }),
    getRecentSearches(),
  ]);

  return (
    <HomeClient
      initialPopular={popular.slice(0, 6)}
      initialRecent={recent.slice(0, 6)}
      initialHistory={history}
    />
  );
}
