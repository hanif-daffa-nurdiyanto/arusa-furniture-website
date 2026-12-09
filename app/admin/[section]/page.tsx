import { notFound, redirect } from "next/navigation";

export const instant = false;

const sections: Record<string, string> = {
  overview: "",
  home: "landing-page",
  products: "products",
  stories: "blog",
  lookbooks: "lookbooks",
  media: "media",
  site: "site",
  publish: "",
};

const Page = async ({
  params,
}: {
  params: Promise<{ section: string }>;
}) => {
  const { section } = await params;

  if (!Object.hasOwn(sections, section)) notFound();

  redirect(`/cms/${sections[section]}`);
};

export default Page;