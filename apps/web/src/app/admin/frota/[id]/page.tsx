import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BikesEditor } from "@/components/admin/bikes-editor";
import { ModelForm } from "@/components/admin/model-form";
import { PhotoEditor } from "@/components/admin/photo-editor";
import { SiteEditor } from "@/components/admin/site-editor";
import { VisibilityBadge } from "@/components/admin/visibility-badge";
import { BackLink } from "@/components/common/back-link";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { panel } from "@/content/panel";
import { getFleetModel, requireAdmin } from "@/lib/admin-api";

const text = panel.model;
type Props = PageProps<"/admin/frota/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireAdmin();
  const model = await getFleetModel((await params).id);
  return { title: model?.name ?? panel.fleet.notFound.title };
}

export default async function ModelPage({ params }: Props) {
  await requireAdmin();
  const model = await getFleetModel((await params).id);
  if (!model) notFound();
  const box = `p-5 text-sm ${boxClass}`;

  return (
    <>
      <BackLink href="/admin/frota" label={panel.fleet.title} />
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="wrap-anywhere font-semibold text-[1.8125rem]">{model.name}</h1>
        <VisibilityBadge model={model} />
      </div>
      <div className="mt-6 grid items-start gap-x-6 gap-y-7 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-7">
          <PanelBox title={text.bikes}>
            <div className={box}>
              <BikesEditor modelId={model.id} bikes={model.bikes} />
            </div>
          </PanelBox>
          <PanelBox title={text.data}>
            <div className={box}>
              <ModelForm model={model} />
            </div>
          </PanelBox>
        </div>
        <div className="space-y-7">
          <PanelBox title={text.photo}>
            <div className={box}>
              <PhotoEditor model={model} />
            </div>
          </PanelBox>
          <PanelBox title={text.site}>
            <div className={box}>
              <SiteEditor model={model} />
            </div>
          </PanelBox>
        </div>
      </div>
    </>
  );
}
