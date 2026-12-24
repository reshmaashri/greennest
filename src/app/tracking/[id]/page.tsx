import { GreenNestApp } from "@/components/GreenNestApp";

export default async function TrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GreenNestApp mode="tracking" id={id} />;
}
