import { getPackages } from "/sanity/sanity-utils";
import AboutView from "./aboutView";

export default async function AboutPage() {
  const packages = await getPackages();

  return (
    <AboutView
      indianPackDetails={packages
        .filter((pack) => pack.country && pack.country.includes("India"))
        .map((item) => ({ name: item.packageName, slug: item.slug }))}
      japanesePackDetails={packages
        .filter((pack) => pack.country && pack.country.includes("Japan"))
        .map((item) => ({ name: item.packageName, slug: item.slug }))}
    />
  );
}

export const revalidate = 300;
