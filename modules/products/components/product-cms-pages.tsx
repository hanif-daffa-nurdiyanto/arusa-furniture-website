import { notFound } from "next/navigation";
import { requireCmsSession } from "@/modules/auth";
import { productId, ProductError } from "../lib/product-validation";
import { ProductAdminList } from "./product-admin-list";
import { ProductEditor } from "./product-editor";
import { ProductForm } from "./product-form";

const CmsProductsPage = async () => { await requireCmsSession(); return <ProductAdminList />; };
const CmsNewProductPage = async () => { await requireCmsSession(); return <ProductForm />; };
const CmsProductEditorPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  await requireCmsSession();
  const { id } = await params;
  try { productId(id); }
  catch (error) { if (error instanceof ProductError) notFound(); throw error; }
  return <ProductEditor id={id} />;
};

export { CmsProductsPage, CmsNewProductPage, CmsProductEditorPage };
