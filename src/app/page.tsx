import { Suspense } from "react";
import { Gate } from "@/components/Gate";
import { Home } from "@/components/Home";
import { isAuthed } from "@/lib/session";

export default function Page() {
  return (
    <Suspense fallback={<div className="loading" aria-label="Loading">📷</div>}>
      <Session />
    </Suspense>
  );
}

async function Session() {
  if (!(await isAuthed())) return <Gate />;
  return <Home />;
}
