import StudentApp from "@/components/StudentApp";

export default function HomePage() {
  const collegeName =
    process.env.NEXT_PUBLIC_COLLEGE_NAME || "College Assistant";
  return <StudentApp collegeName={collegeName} />;
}
