import { createSanityImageHelpers } from "@churchwebsite/newsletters/sanity-image";

export {
  getSanityImageDimensions,
  getSanityImageObjectPosition,
  type SanityImageSource,
} from "@churchwebsite/newsletters/sanity-image";

// `env` is undefined when Node's test runner imports this file without Vite.
export const { getSanityImageUrl } = createSanityImageHelpers({
  projectId: import.meta.env?.PUBLIC_SANITY_PROJECT_ID,
  dataset: import.meta.env?.PUBLIC_SANITY_DATASET,
  label: "Church Main",
});
