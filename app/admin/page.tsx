import { authorized, db, read } from "@/lib/server";
import { Editor, Form } from "@/components/Forms";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Owner workspace",
  robots: { index: false, follow: false },
};
export default async function Admin() {
  return (
    <main className="wrap inner">
      <h1>Owner workspace</h1>
      {(await authorized()) ? (
        <Editor
          content={read("draft")}
          inbox={
            db()
              .prepare("SELECT * FROM inbox ORDER BY id DESC")
              .all()
              .map((row) => ({ ...row })) as Record<string, string>[]
          }
          media={db()
            .prepare("SELECT id FROM media")
            .all()
            .map((r) => "/media/" + r.id)}
        />
      ) : (
        <Form login />
      )}
    </main>
  );
}
