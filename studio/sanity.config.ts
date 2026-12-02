import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./schemas";

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || "awsx4pwb";
const dataset = process.env.SANITY_STUDIO_DATASET || "production";
const apiVersion = process.env.SANITY_STUDIO_API_VERSION || "2023-07-26";

export default defineConfig({
  name: "default",
  title: "Niko Travels",

  projectId,
  dataset,
  apiVersion,

  plugins: [structureTool(), visionTool()],

  schema: {
    types: schemaTypes,
  },
});
