import { GreenNestApp } from "@/components/GreenNestApp";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GreenNestApp mode="product" id={id} />;
}
