import {
  getSlidesJapan,
  getPackages,
  getPlaces,
  getPlaceTypes,
  getBlogs,
  getAds,
} from "/sanity/sanity-utils";
import GetCountry from "@/components/getCountry";
import HeroCarousel from "@/components/heroCarousel";
import CommonSections from "@/components/commonSections";
import AboutJapan from "./aboutJapan";
import FadeUp from "@/components/animations/fadeUp";

export const metadata = {
  title:
    "Discover Japan's Charm with Niko Travels : Unforgettable Tour Packages & Cultural Escapades",
  description:
    "Embark on a journey through Japan's wonders with Niko Travels in Kochi. Explore ancient traditions, modern marvels, and scenic landscapes with our expertly crafted tour packages. Book now for exclusive deals and immerse yourself in the beauty of Japan. Your adventure awaits with Niko Travels.",
};

export default async function ExploreJapan() {
  const slidesJapan = await getSlidesJapan();
  const packs = await getPackages();
  const places = await getPlaces();
  const placeTypes = await getPlaceTypes();
  const blogs = await getBlogs();
  const ads = await getAds();

  const allPackages = packs.filter(
    (pack) => pack.country && pack.country.includes("Japan")
  );

  const trendingPackages = allPackages.filter((pack) => pack.isTrending);

  const businessPackages = allPackages.filter((pack) => pack.isBusiness);

  const placesJapan = places.filter(
    (pack) => pack.country && pack.country.includes("Japan")
  );

  return (
    <div>
      <HeroCarousel slides={slidesJapan} />
      <FadeUp delay="0.3">
        <AboutJapan />
      </FadeUp>
      <CommonSections
        placeTypes={placeTypes}
        packages={allPackages}
        firstSectionPackages={null}
        secondSectionPackages={trendingPackages}
        businessPackages={businessPackages}
        places={placesJapan}
        ads={ads}
        blogs={blogs}
        indianPackDetails={packs
          .filter((pack) => pack.country && pack.country.includes("India"))
          .map((item) => ({ name: item.packageName, slug: item.slug }))}
        japanesePackDetails={packs
          .filter((pack) => pack.country && pack.country.includes("Japan"))
          .map((item) => ({ name: item.packageName, slug: item.slug }))}
      />
      <GetCountry country={null} />
    </div>
  );
}

export const revalidate = 300;
