"use client";

import React, { useRef, useState } from "react";
import { useOrganizationList } from "@clerk/nextjs";
import RegisterFrame from "@/components/register/RegisterFrame";
import { Field, INPUT, TermsCheckbox } from "@/components/register/fields";
import { INDUSTRY_OPTIONS } from "@/lib/platform";
import { registerAccount } from "@/lib/api-client";

export default function CompanyRegisterPage() {
  const { isLoaded, createOrganization, setActive } = useOrganizationList();
  const [companyName, setCompanyName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [industry, setIndustry] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // If registration fails after the organisation is created, a retry must reuse it, not create a second one.
  const orgId = useRef<string | null>(null);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!companyName.trim()) e.companyName = "Required";
    if (!registrationNumber.trim()) e.registrationNumber = "Required";
    if (!industry) e.industry = "Choose an industry";
    if (!agree) e.agree = "Please accept the terms to continue";
    setErrors(e);
    if (Object.keys(e).length) return false;

    if (!isLoaded || !createOrganization || !setActive) {
      throw new Error("Still loading. Please try again in a moment.");
    }
    if (!orgId.current) {
      const organization = await createOrganization({ name: companyName.trim() });
      orgId.current = organization.id;
      await setActive({ organization: organization.id });
    }
    await registerAccount("company", {
      clerkOrganizationId: orgId.current,
      companyName, registrationNumber, industry, acceptTerms: true,
    });
  };

  return (
    <RegisterFrame role="company" eyebrow="Company account" title={<>Set up your <em>company workspace.</em></>} intro="Three details create your workspace and make you its admin. Contact details, funding needs and the rest can wait." submitLabel="Create my workspace" onSubmit={submit}>
      <Field label="Company name" error={errors.companyName}><input className={INPUT} value={companyName} onChange={(e) => setCompanyName(e.target.value)} autoComplete="organization" autoFocus /></Field>
      <div className="grid gap-7 sm:grid-cols-2">
        <Field label="Registration number" error={errors.registrationNumber}><input className={INPUT} value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} /></Field>
        <Field label="Industry" error={errors.industry}>
          <select className={INPUT} value={industry} onChange={(e) => setIndustry(e.target.value)}>
            <option value="">Choose one…</option>
            {INDUSTRY_OPTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </Field>
      </div>
      <TermsCheckbox checked={agree} onChange={setAgree} error={errors.agree} />
    </RegisterFrame>
  );
}
