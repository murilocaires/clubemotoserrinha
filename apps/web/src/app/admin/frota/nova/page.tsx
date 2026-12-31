import type { Metadata } from "next";
import { ModelForm } from "@/components/admin/model-form";
import { BackLink } from "@/components/common/back-link";
import { boxClass } from "@/components/common/panel-box";
import { panel } from "@/content/panel";

const text = panel.model;
export const metadata: Metadata = { title: text.newTitle };

export default function NewModelPage() {
  return (
    <div className="max-w-160">
      <BackLink href="/admin/frota" label={panel.fleet.title} />
      <h1 className="mt-1 font-semibold text-[1.8125rem]">{text.newTitle}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.newText}</p>
      <div className={`p-5 ${boxClass}`}>
        <ModelForm />
      </div>
    </div>
  );
}
