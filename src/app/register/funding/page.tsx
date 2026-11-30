"use client";

import React, { useState } from "react";
import RegisterFrame from "@/components/register/RegisterFrame";
import { Chips, Field, INPUT, TermsCheckbox } from "@/components/register/fields";
import { registerAccount } from "@/lib/api-client";

const YIELD_PREFERENCES = ["Conservative (5–8% APY)", "Balanced (8–12% APY)", "Growth (12–18% APY)", "Aggressive (18%+ APY)"];
const FUNDING_SECTORS = ["Healthcare Innovation", "Tech Startups", "Agriculture", "Community Growth", "Education", "Renewable Energy", "Any Sector"];

export default function FundingRegisterPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [yieldPreference, setYieldPreference] = useState("");
  const [fundingSectors, setFundingSectors] = useState<string[]>([]);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = "Required";
    if (!lastName.trim()) e.lastName = "Required";
    if (!agree) e.agree = "Please accept the terms to continue";
    setErrors(e);
    if (Object.keys(e).length) return false;

    await registerAccount("funding", { firstName, lastName, yieldPreference, fundingSectors, acceptTerms: true });
  };

  return (
    <RegisterFrame role="funding" eyebrow="Funding recipient" title={<>Fund growth, <em>your way.</em></>} intro="Start with your name and preferences. Identity (KYC) details are added later, from your workspace, before any funding activity." submitLabel="Create my account" onSubmit={submit}>
      <div className="grid gap-7 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName}><input className={INPUT} value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" autoFocus /></Field>
        <Field label="Last name" error={errors.lastName}><input className={INPUT} value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" /></Field>
      </div>
      <Field label="Yield preference" hint="Optional. You can change this later.">
        <select className={INPUT} value={yieldPreference} onChange={(e) => setYieldPreference(e.target.value)}>
          <option value="">Choose one…</option>
          {YIELD_PREFERENCES.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </Field>
      <Field label="Sectors you'd like to fund" hint="Optional."><Chips options={FUNDING_SECTORS} value={fundingSectors} onChange={setFundingSectors} /></Field>
      <TermsCheckbox checked={agree} onChange={setAgree} error={errors.agree} />
    </RegisterFrame>
  );
}
