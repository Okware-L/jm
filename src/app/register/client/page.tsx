"use client";

import React, { useState } from "react";
import RegisterFrame from "@/components/register/RegisterFrame";
import { Chips, Field, INPUT, TermsCheckbox } from "@/components/register/fields";
import { registerAccount } from "@/lib/api-client";

const SERVICE_NEEDS = [
  "Funding Application Assistance", "Business Registration", "Legal & Compliance",
  "Financial Advisory", "Healthcare Services", "Technology Solutions", "Other",
];

export default function ClientRegisterPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [serviceNeeds, setServiceNeeds] = useState<string[]>([]);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = "Required";
    if (!lastName.trim()) e.lastName = "Required";
    if (!agree) e.agree = "Please accept the terms to continue";
    setErrors(e);
    if (Object.keys(e).length) return false;

    await registerAccount("client", { firstName, lastName, serviceNeeds, acceptTerms: true });
  };

  return (
    <RegisterFrame role="client" eyebrow="Client account" title={<>Welcome. <em>Let&apos;s get you started.</em></>} intro="Two details and you're in. Tell us what you need help with so we can match you with the right team." submitLabel="Create my account" onSubmit={submit}>
      <div className="grid gap-7 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName}><input className={INPUT} value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" autoFocus /></Field>
        <Field label="Last name" error={errors.lastName}><input className={INPUT} value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" /></Field>
      </div>
      <Field label="What do you need help with?" hint="Optional. Pick any that apply."><Chips options={SERVICE_NEEDS} value={serviceNeeds} onChange={setServiceNeeds} /></Field>
      <TermsCheckbox checked={agree} onChange={setAgree} error={errors.agree} />
    </RegisterFrame>
  );
}
