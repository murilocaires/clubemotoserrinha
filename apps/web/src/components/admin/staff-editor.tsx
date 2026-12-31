"use client";

import {
  createStaffSchema,
  type StaffLink,
  type StaffMember,
  type StaffRole,
  staffLinkSchema,
  staffRoleSchema,
  updateStaffSchema,
} from "@clube/contracts";
import { type FormEvent, useState } from "react";
import { StaffLinkBox } from "@/components/admin/staff-link-box";
import { OutcomeMessage } from "@/components/common/outcome";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { useFieldErrors } from "@/lib/form-fields";
import { useHydrated } from "@/lib/hydrated";
import { createStaff, createStaffLink, updateStaff } from "@/lib/panel-client";

const text = panel.staff;
const readLink = (body: unknown) => staffLinkSchema.safeParse(body).data ?? null;

/** Quem entra no painel e o que cada pessoa pode fazer (RP-32). */
export function StaffEditor({ members }: { members: StaffMember[] }) {
  return (
    <div className="space-y-7">
      <PanelBox title={text.list}>
        <ul className={`divide-y divide-panel-border px-5 text-sm ${boxClass}`}>
          {members.map((member) => (
            <MemberRow key={member.id} member={member} />
          ))}
        </ul>
      </PanelBox>
      <PanelBox title={text.add}>
        <div className={`p-5 text-sm ${boxClass}`}>
          <NewMember />
        </div>
      </PanelBox>
    </div>
  );
}

function NewMember() {
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const { errors, show, parse } = useFieldErrors();
  const [link, setLink] = useState<StaffLink | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setOutcome(null);
    setLink(null);
    const data = parse(form, createStaffSchema);
    if (!data) return;
    const result = await save(() => createStaff(data), text.created, text.failed);
    if (result?.kind === "refused" && show(form, result.fields)) setOutcome(null);
    if (result?.kind !== "done") return;
    form.reset();
    setLink(readLink(result.body));
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="name"
          label={text.name}
          autoComplete="off"
          required
          disabled={!hydrated}
          error={errors.name}
        />
        <Field
          name="email"
          type="email"
          label={text.email}
          autoComplete="off"
          autoCapitalize="none"
          required
          disabled={!hydrated}
          error={errors.email}
        />
      </div>
      <RoleChoice current="ATTENDANT" disabled={!hydrated} />
      <Field
        name="password"
        type="password"
        label={text.password}
        help={text.passwordHelp}
        autoComplete="current-password"
        required
        disabled={!hydrated}
        error={errors.password}
      />
      <OutcomeMessage outcome={outcome} />
      {link && <StaffLinkBox link={link} />}
      <Button type="submit" disabled={!hydrated} pendingLabel={busy ? text.saving : undefined}>
        {text.create}
      </Button>
    </form>
  );
}

function RoleChoice({ current, disabled }: { current: StaffRole; disabled: boolean }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="font-medium text-sm">{text.role}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {staffRoleSchema.options.toReversed().map((role) => (
          <label
            key={role}
            className="flex min-h-12 cursor-pointer items-start gap-2.5 rounded-control border border-border-control p-3 has-checked:border-surface-strong has-checked:bg-action-soft"
          >
            <input
              type="radio"
              name="role"
              value={role}
              defaultChecked={role === current}
              className="mt-0.5 size-4 shrink-0 accent-surface-strong"
            />
            <span>
              <span className="block font-medium">{text.roles[role]}</span>
              <span className="text-text-muted text-xs">{text.roleHelp[role]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function MemberRow({ member }: { member: StaffMember }) {
  const { id, name, email, role, isActive, isSelf } = member;
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const { errors, show, parse } = useFieldErrors();
  const [link, setLink] = useState<StaffLink | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  /** O botão tocado diz o que fazer; a senha é a mesma para qualquer um deles. */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const { submitter } = event.nativeEvent as SubmitEvent;
    const intent = submitter?.getAttribute("value") ?? "role";
    setOutcome(null);
    setLink(null);
    const data = parse(form, updateStaffSchema.pick({ role: true, password: true }));
    if (!data) return;

    if (intent === "link") {
      const write = () => createStaffLink(id, data.password);
      const result = await save(write, text.linkDone, text.failed);
      if (result?.kind === "refused" && show(form, result.fields)) setOutcome(null);
      if (result?.kind !== "done") return;
      form.reset();
      return setLink(readLink(result.body));
    }
    const change =
      intent === "access"
        ? { role, isActive: !isActive, password: data.password }
        : { ...data, isActive };
    const message = intent === "role" ? text.saved : isActive ? text.wasDisabled : text.wasEnabled;
    const result = await save(
      () => updateStaff(id, { ...change, expected: { role, isActive } }),
      message,
      text.failed,
    );
    if (result?.kind === "refused" && show(form, result.fields)) setOutcome(null);
    if (result?.kind === "done") setIsOpen(false);
  }

  const pendingLabel = busy ? text.saving : undefined;
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="wrap-anywhere font-semibold">
            {name}
            {isSelf && <span className="font-normal text-text-muted"> ({text.you})</span>}
          </p>
          <p className="wrap-anywhere mt-0.5 text-text-muted text-xs">{email}</p>
        </div>
        <p className={isActive ? "" : "text-danger"}>
          {isActive ? text.roles[role] : text.disabled}
        </p>
      </div>
      <OutcomeMessage outcome={outcome} takeFocus={!isOpen} />
      {link && <StaffLinkBox link={link} />}
      {!isSelf && (
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={text.change(name)}
          disabled={!hydrated || busy}
          onClick={() => {
            setOutcome(null);
            setLink(null);
            setIsOpen(!isOpen);
          }}
          className="mt-1 min-h-11 cursor-pointer underline underline-offset-3"
        >
          {text.changeShort}
        </button>
      )}
      {isOpen && (
        <form method="post" noValidate onSubmit={submit} className="mt-2 space-y-4">
          <RoleChoice key={role} current={role} disabled={busy} />
          <Field
            name="password"
            type="password"
            label={text.password}
            help={text.passwordHelp}
            autoComplete="current-password"
            required
            error={errors.password}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" value="role" pendingLabel={pendingLabel}>
              {text.saveRole}
            </Button>
            {isActive && (
              <Button type="submit" value="link" variant="secondary" disabled={busy}>
                {text.newLink}
              </Button>
            )}
            <Button type="submit" value="access" variant="secondary" disabled={busy}>
              {isActive ? text.disable : text.enable}
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}
