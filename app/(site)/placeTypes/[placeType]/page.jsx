import { notFound } from "next/navigation";
import PlaceTypeContent from "../placeTypeContent";
import { getPlaceType, getPackages, getPlaces } from "/sanity/sanity-utils";
import GetCountry from "@/components/getCountry";

const PlaceType = async ({ params }) => {
  const { placeType: slug } = await params;
  const placeType = await getPlaceType({ slug });
  if (!placeType) {
    notFound();
  }
  const packages = await getPackages();
  const places = await getPlaces();

  const relatedPacks = packages.filter((pack) => {
    return (
      pack.placeTypes &&
      pack.placeTypes.some((item) =>
        item.placeTypeName.includes(placeType.placeTypeName)
      )
    );
  });
  const relatedPlaces = places.filter((place) => {
    return (
      place.placeTypes &&
      place.placeTypes.some((item) =>
        item.placeTypeName.includes(placeType.placeTypeName)
      )
    );
  });

  const slides = placeType && placeType.placeTypeImages;

  return (
    <div className="container mt-0 lg:mt-24">
      <PlaceTypeContent
        placeType={placeType}
        slides={slides}
        relatedPacks={relatedPacks}
        relatedPlaces={relatedPlaces}
      />
      <GetCountry country={null} />
    </div>
  );
};

export default PlaceType;

export const revalidate = 300;
