import { GreenNestApp } from "@/components/GreenNestApp";

export default async function GardenerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GreenNestApp mode="gardener" id={id} />;
}
