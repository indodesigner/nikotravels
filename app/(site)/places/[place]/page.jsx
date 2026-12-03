import { notFound } from "next/navigation";
import PlaceContent from "../placeContent";
import { getPlace, getPlaces, getPackages } from "/sanity/sanity-utils";
import GetCountry from "@/components/getCountry";
import Advertisement from "@/components/advertisement";
import FadeUp from "@/components/animations/fadeUp";

export async function generateStaticParams() {
  const places = await getPlaces();
  return places
    .filter((place) => place?.slug)
    .map((place) => ({ place: place.slug }));
}

const Place = async ({ params }) => {
  const { place: slug } = await params;
  const place = await getPlace({ slug });
  if (!place) {
    notFound();
  }
  const slides = place.placeImages;

  const packages = await getPackages(); //fetch places from sanity query can be fount in (sanity/sanity-utils.js)

  const relatedPacks = packages.filter((pack) => {
    return (
      pack.place &&
      pack.place.some((item) => item.placeName.includes(place.placeName))
    );
  });

  const countryName =
    Array.isArray(place.country) && place.country.length > 0
      ? place.country[0].toLowerCase()
      : "";

  return (
    <>
      <div className="container mt-0 lg:mt-24 lg:pb-8">
        <PlaceContent
          place={place}
          slides={slides}
          country={countryName}
          relatedPacks={relatedPacks}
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

export default Place;
