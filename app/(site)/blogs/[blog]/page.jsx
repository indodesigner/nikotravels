import { notFound } from "next/navigation";
import { getBlog, getBlogs } from "/sanity/sanity-utils";
import BlogContent from "../blogContent";

export async function generateStaticParams() {
  const blogs = await getBlogs();
  return blogs
    .filter((blog) => blog?.slug)
    .map((blog) => ({ blog: blog.slug }));
}

const Blog = async ({ params }) => {
  const { blog: slug } = await params;
  const blog = await getBlog({ slug });
  if (!blog) {
    notFound();
  }

  const placeName =
    Array.isArray(blog.place) && blog.place.length > 0
      ? blog.place.map((item) => item.toLowerCase())
      : "";
  return (
    <div className="container mt-0 md:mt-24">
      <BlogContent blog={blog} placeName={placeName} />
    </div>
  );
};

export default Blog;
