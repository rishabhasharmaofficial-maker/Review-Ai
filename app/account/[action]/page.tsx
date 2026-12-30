import { Suspense } from "react";
import { notFound } from "next/navigation";
import AccountForm from "./AccountForm";

type Props = { params: Promise<{ action: string }>; searchParams: Promise<{ token?: string | string[] }> };
async function Content({ params, searchParams }: Props) {
  const { action } = await params;
  if (action !== "verify" && action !== "reset" && action !== "forgot" && action !== "resend") notFound();
  const { token } = await searchParams;
  return <AccountForm action={action} token={typeof token === "string" ? token : ""} />;
}
export default function AccountPage(props: Props) {
  return <Suspense fallback={<p className="p-8">Loading...</p>}><Content {...props} /></Suspense>;
}
