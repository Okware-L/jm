import "server-only";

import { z } from "zod";
import { ApiError } from "../api";
import { repo } from "../repo";
import { recordAuditLog } from "./audit";
import { INDUSTRY_OPTIONS, type CompanyRecord } from "../../platform";
import type { Identity } from "../session";

const t = (max: number) => z.string().trim().max(max);
const req = (max: number) => t(max).min(1);

export const companyRegistration = z.object({
  clerkOrganizationId: req(128),
  companyName: req(200),
  registrationNumber: req(100),
  industry: z.enum(INDUSTRY_OPTIONS),
  description: t(4000).default(""),
  employees: t(50).default(""),
  founded: t(10).default(""),
  email: z.string().trim().toLowerCase().email().max(254).optional(),
  phone: t(40).default(""),
  website: t(300).default(""),
  address: t(300).default(""),
  city: t(100).default(""),
  country: t(100).default(""),
  fundingNeeds: t(2000).default(""),
  fundingAmount: t(50).default(""),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "You must accept the terms." }) }),
});

export const clientRegistration = z.object({
  firstName: req(80),
  lastName: req(80),
  phone: t(40).default(""),
  city: t(100).default(""),
  country: t(100).default(""),
  serviceNeeds: z.array(req(100)).max(30).default([]),
  description: t(4000).default(""),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "You must accept the terms." }) }),
});

export const fundingRegistration = z.object({
  firstName: req(80),
  lastName: req(80),
  phone: t(40).default(""),
  city: t(100).default(""),
  country: t(100).default(""),
  // KYC details are collected after sign-up, from the workspace ("Complete Profile").
  idType: t(60).default(""),
  idNumber: t(100).default(""),
  investmentBackground: t(4000).default(""),
  yieldPreference: t(60).default(""),
  fundingSectors: z.array(req(100)).max(30).default([]),
  initialStakeAmount: t(50).default(""),
  sourceOfFunds: t(1000).default(""),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "You must accept the terms." }) }),
});

/** Optional details that used to be asked at registration; now completed later. */
export const profileDetails = {
  client: z.object({
    phone: t(40), city: t(100), country: t(100), description: t(4000),
  }).partial(),
  funding: z.object({
    phone: t(40), city: t(100), country: t(100), idType: t(60), idNumber: t(100),
    investmentBackground: t(4000), yieldPreference: t(60), initialStakeAmount: t(50), sourceOfFunds: t(1000),
  }).partial(),
  company: z.object({
    phone: t(40), website: t(300), address: t(300), city: t(100), country: t(100),
    description: t(4000), employees: t(50), founded: t(10), fundingNeeds: t(2000), fundingAmount: t(50),
  }).partial(),
};

async function assertUnregistered(identity: Identity) {
  if (!identity.emailVerified) throw new ApiError(403, "Verify your email address before registering.");
  if (identity.isSuperadmin) throw new ApiError(409, "Administrator accounts cannot self-register.");
  if (await repo.get("users", identity.userId)) throw new ApiError(409, "This account is already registered.");
}

async function writeUser(identity: Identity, data: Record<string, unknown>) {
  const now = new Date().toISOString();
  await repo.set("users", identity.userId, {
    email: identity.email,
    status: "active",
    photoURL: "",
    walletAddress: null,
    anonymousMode: false,
    ...data,
    termsAcceptedAt: now,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
  });
}

export async function registerCompany(identity: Identity, raw: unknown) {
  const { acceptTerms: _accepted, ...input } = companyRegistration.parse(raw);
  await assertUnregistered(identity);

  // The organization must exist in Clerk and the caller must be its admin.
  // Imported lazily: only company registration talks to Clerk, and this keeps the module loadable in tests.
  const { clerkClient } = await import("@clerk/nextjs/server");
  const client = await clerkClient();
  const memberships = await client.users.getOrganizationMembershipList({ userId: identity.userId });
  const membership = memberships.data.find((m) => m.organization.id === input.clerkOrganizationId);
  if (!membership || membership.role !== "org:admin") {
    throw new ApiError(403, "You must be an admin of that organization to register it.");
  }

  const taken = await repo.list<CompanyRecord>("companies", [
    { field: "clerkOrganizationId", op: "==", value: input.clerkOrganizationId },
  ]);
  if (taken.length > 0) throw new ApiError(409, "That organization is already registered.");

  const now = new Date().toISOString();
  const companyId = await repo.create("companies", {
    clerkOrganizationId: input.clerkOrganizationId,
    name: input.companyName,
    registrationNumber: input.registrationNumber,
    industry: input.industry,
    description: input.description,
    employees: input.employees,
    founded: input.founded,
    email: input.email ?? identity.email,
    phone: input.phone,
    website: input.website,
    address: input.address,
    city: input.city,
    country: input.country,
    fundingNeeds: input.fundingNeeds,
    fundingAmount: input.fundingAmount,
    status: "active",
    companyAdminId: identity.userId,
    workerCount: 0,
    clientCount: 0,
    createdAt: now,
    updatedAt: now,
  });

  const membershipId = `${companyId}_${identity.userId}`;
  await repo.set("companyMemberships", membershipId, {
    id: membershipId,
    companyId,
    userId: identity.userId,
    inviteEmail: identity.email,
    clerkOrganizationId: input.clerkOrganizationId,
    orgRole: "org:admin",
    invitedByUserId: identity.userId,
    claimedAt: now,
    role: "company_admin",
    status: "active",
    createdAt: now,
    updatedAt: now,
  });

  await writeUser(identity, {
    displayName: identity.displayName,
    platformRole: "company_user",
    orgRole: "org:admin",
    role: "company_admin",
    companyId,
    entityId: companyId,
    clerkOrganizationId: input.clerkOrganizationId,
    companyName: input.companyName,
    registrationNumber: input.registrationNumber,
    industry: input.industry,
  });

  await recordAuditLog({
    actorUserId: identity.userId,
    action: "company.created",
    entityType: "company",
    entityId: companyId,
    companyId,
    metadata: { companyName: input.companyName },
  });

  return { companyId };
}

export async function registerClient(identity: Identity, raw: unknown) {
  const { acceptTerms: _accepted, ...input } = clientRegistration.parse(raw);
  await assertUnregistered(identity);
  const now = new Date().toISOString();
  const displayName = `${input.firstName} ${input.lastName}`.trim();

  await repo.set("clients", identity.userId, {
    userId: identity.userId,
    ...input,
    displayName,
    email: identity.email,
    companyId: null,
    assignedWorkerId: null,
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
  await writeUser(identity, {
    displayName, platformRole: "client", orgRole: null, role: "client",
    entityId: identity.userId, companyId: null, clerkOrganizationId: null,
  });
  await recordAuditLog({
    actorUserId: identity.userId,
    action: "client.created",
    entityType: "client",
    entityId: identity.userId,
    metadata: { serviceCount: input.serviceNeeds.length },
  });
  return { ok: true };
}

export async function registerFunding(identity: Identity, raw: unknown) {
  const { acceptTerms: _accepted, ...input } = fundingRegistration.parse(raw);
  await assertUnregistered(identity);
  const now = new Date().toISOString();
  const displayName = `${input.firstName} ${input.lastName}`.trim();

  await repo.set("fundingRecipients", identity.userId, {
    userId: identity.userId,
    ...input,
    displayName,
    email: identity.email,
    walletAddress: null,
    stakedAmount: 0,
    totalEarned: 0,
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
  await writeUser(identity, {
    displayName, platformRole: "funding_recipient", orgRole: null, role: "funding_recipient",
    entityId: identity.userId, companyId: null, clerkOrganizationId: null,
  });
  await recordAuditLog({
    actorUserId: identity.userId,
    action: "funding_recipient.created",
    entityType: "fundingRecipient",
    entityId: identity.userId,
    metadata: { yieldPreference: input.yieldPreference },
  });
  return { ok: true };
}
