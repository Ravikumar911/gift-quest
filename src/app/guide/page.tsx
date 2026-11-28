import { redirect } from "next/navigation";

/** The old guide now lives inside the Academy; keep old links working. */
export default function GuidePage() {
  redirect("/learn");
}
