import type { Metadata } from "next";
import { AccessCard } from "@/components/account/access-card";
import { ResetForm } from "@/components/account/reset-form";
import { account } from "@/content/account";

const text = account.reset;
export const metadata: Metadata = { title: text.title };

/** `?equipe=1` só muda a ajuda do campo: quem confere o tamanho é a api, pela conta. */
export default async function ResetPage({ searchParams }: PageProps<"/nova-senha">) {
  const { equipe } = await searchParams;
  return (
    <AccessCard title={text.title} text={text.text}>
      <ResetForm userRole={equipe ? "ATTENDANT" : "CUSTOMER"} />
    </AccessCard>
  );
}
