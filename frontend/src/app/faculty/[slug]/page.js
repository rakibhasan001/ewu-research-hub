import { Suspense } from "react";
import FacultyProfilePage from "../../../components/faculty/faculty-profile-page";

export const metadata = {
  title: "Faculty Profile | EWU ResearchHub",
  description: "Official East West University faculty profile.",
};

async function FacultyProfileContent({ params }) {
  const { slug } = await params;
  return <FacultyProfilePage slug={slug} />;
}

export default function FacultyProfileRoute({ params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[65vh] items-center justify-center bg-white px-5">
          <p className="text-sm text-[#687383]">Loading faculty profile…</p>
        </main>
      }
    >
      <FacultyProfileContent params={params} />
    </Suspense>
  );
}
