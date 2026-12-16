import { authorized } from "@/lib/server";
import { notFound } from "next/navigation";
import { Frame } from "./Frame";
export const dynamic = "force-dynamic";
export const metadata = {
  robots: { index: false, follow: false },
  title: "Private preview",
};
export default async function Preview() {
  if (!(await authorized())) notFound();
  return <Frame />;
}
