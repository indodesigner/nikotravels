import { notFound } from "next/navigation";
import { getPackage, getPackages } from "/sanity/sanity-utils";
import GetCountry from "@/components/getCountry";
import PackageContent from "../packageContent";
import Advertisement from "@/components/advertisement";
import FadeUp from "@/components/animations/fadeUp";

export async function generateStaticParams() {
  const packages = await getPackages();
  return packages
    .filter((pack) => pack?.slug)
    .map((pack) => ({ package: pack.slug }));
}

const TourPackage = async ({ params }) => {
  const { package: slug } = await params;
  const tourPackage = await getPackage({ slug });
  if (!tourPackage) {
    notFound();
  }
  const slides = tourPackage.packageImages;
  const slicedSlides = slides && slides.slice(1);

  const countryName =
    Array.isArray(tourPackage.country) && tourPackage.country.length > 0
      ? tourPackage.country[0].toLowerCase()
      : "";

  return (
    <>
      <div className="container mt-0 lg:mt-24 lg:pb-8">
        <PackageContent
          country={countryName}
          slides={slicedSlides}
          tourPackage={tourPackage}
          currentPack={tourPackage}
        />

        <GetCountry country={countryName} />
      </div>
      <hr className="border-neutral-300 dark:border-neutral-700 border-opacity-50 dark:border-opacity-70 mt-2" />

      <FadeUp delay="0.3">
        <div className="container">
          <Advertisement />
        </div>
      </FadeUp>
    </>
  );
};

export default TourPackage;
