import { notFound } from "next/navigation";
import { requireCmsSession } from "@/modules/auth";
import { BlogError, blogId } from "../lib/blog-validation";
import { BlogAdminList } from "./blog-admin-list";
import { BlogEditor } from "./blog-editor";
import { BlogForm } from "./blog-form";

const CmsBlogsPage = async () => { await requireCmsSession(); return <BlogAdminList />; };
const CmsNewBlogPage = async () => { await requireCmsSession(); return <BlogForm />; };
const CmsBlogEditorPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  await requireCmsSession(); const { id } = await params;
  try { blogId(id); } catch (error) { if (error instanceof BlogError) notFound(); throw error; }
  return <BlogEditor id={id} />;
};

export { CmsBlogsPage, CmsNewBlogPage, CmsBlogEditorPage };
