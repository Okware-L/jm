"use client";

/**
 * Browser wallet helpers (EIP-1193). All trust decisions happen on the server:
 * these only obtain addresses and signatures from the user's own wallet.
 */
import type { UserResource, Web3Strategy } from "@clerk/shared/types";

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
  isOkxWallet?: boolean;
  isOKExWallet?: boolean;
}

export function getInjectedProvider(): Eip1193Provider {
  const w = window as unknown as { ethereum?: Eip1193Provider; okxwallet?: Eip1193Provider };
  const provider = w.ethereum ?? w.okxwallet;
  if (!provider) {
    throw new Error("No browser wallet was detected. Install MetaMask, Coinbase Wallet or OKX Wallet and try again.");
  }
  return provider;
}

/** Clerk needs the strategy that matches the wallet the user is signing with. */
export function detectStrategy(provider: Eip1193Provider): Web3Strategy {
  if (provider.isOkxWallet || provider.isOKExWallet) return "web3_okx_wallet_signature";
  if (provider.isCoinbaseWallet) return "web3_coinbase_wallet_signature";
  return "web3_metamask_signature";
}

const toHex = (text: string) =>
  `0x${Array.from(new TextEncoder().encode(text), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;

export async function requestAccount(provider: Eip1193Provider): Promise<string> {
  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  if (!accounts?.[0]) throw new Error("The wallet did not share an account.");
  return accounts[0];
}

export async function personalSign(provider: Eip1193Provider, message: string, address: string): Promise<string> {
  try {
    return (await provider.request({ method: "personal_sign", params: [toHex(message), address] })) as string;
  } catch (error) {
    const code = (error as { code?: number }).code;
    throw new Error(code === 4001 ? "You rejected the signature request in your wallet." : "The wallet could not sign the message.");
  }
}

/** Links (and verifies by signature) the connected wallet to the signed-in Clerk user. */
export async function linkWalletToAccount(user: UserResource): Promise<string> {
  const provider = getInjectedProvider();
  const address = await requestAccount(provider);
  const strategy = detectStrategy(provider);

  const existing = user.web3Wallets.find((wallet) => wallet.web3Wallet.toLowerCase() === address.toLowerCase());
  if (existing?.verification?.status === "verified") return address.toLowerCase();

  let wallet = existing ?? (await user.createWeb3Wallet({ web3Wallet: address }));
  wallet = await wallet.prepareVerification({ strategy });

  const challenge = wallet.verification?.message ?? wallet.verification?.nonce;
  if (!challenge) throw new Error("Clerk did not return a wallet challenge. Check that Web3 wallets are enabled in the Clerk dashboard.");

  const signature = await personalSign(provider, challenge, address);
  await wallet.attemptVerification({ signature, strategy });
  await user.reload();
  return address.toLowerCase();
}
