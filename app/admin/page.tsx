import { authorized, localRequest } from "@/lib/server";
import { Editor } from "./Editor";
import { Form } from "@/components/Forms";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Owner workspace",
  robots: { index: false, follow: false },
};
export default async function Admin() {
  return (
    <main className="wrap inner">
      <h1>Owner workspace</h1>
      {!(await localRequest()) ? (
        <p>Administration is unavailable on this read-only deployment.</p>
      ) : (await authorized()) ? (
        <Editor />
      ) : (
        <Form login />
      )}
    </main>
  );
}
