"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchIdentityHash, getContract } from "@/lib/contract";
import { AuthGate } from "@/components/AuthGate";
import { AppIntroSplash } from "@/components/AppIntroSplash";

export default function Verify() {
  const [address, setAddress] = useState("");
  const [hash, setHash] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<"default" | "success" | "error">("default");
  const [loading, setLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<{ identifier: string; method: "email" | "phone" | "google" } | null>(null);

  useEffect(() => {
    void checkSession();
  }, []);

  async function checkSession() {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      const data = (await response.json()) as {
        authenticated?: boolean;
        user?: { identifier?: string; method?: "email" | "phone" | "google" };
      };
      if (data.authenticated && data.user?.identifier && data.user.method) {
        setIsAuthenticated(true);
        setAuthUser({ identifier: data.user.identifier, method: data.user.method });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setAuthLoading(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsAuthenticated(false);
    setAuthUser(null);
    setAddress("");
    setHash(null);
    setStatus(null);
  }

  async function verify() {
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address.trim())) {
      setStatusType("error");
      setStatus("Enter a valid Ethereum wallet address.");
      setHash(null);
      return;
    }

    setLoading(true);
    setStatusType("default");
    setStatus("Fetching identity hash from contract...");
    try {
      const contract = await getContract();
      if (!contract) {
        setStatusType("error");
        setStatus("Contract not available. Connect wallet.");
        return;
      }

      const identityHash = await fetchIdentityHash(contract, address.trim());
      setHash(identityHash || null);
      if (!identityHash) {
        setStatusType("error");
        setStatus("No identity hash found. Check wallet/network and confirm contract deployment address.");
      } else {
        setStatusType("success");
        setStatus("Identity proof located.");
      }
    } catch (err: unknown) {
      console.error(err);
      setStatusType("error");
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("BAD_DATA") || message.includes("0x")) {
        setStatus("Contract read failed. You may be on wrong network or using a different contract address.");
      } else {
        setStatus("Verification failed. Check wallet/network and try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <AppIntroSplash title="Secure Identity Vault" subtitle="Verification Console" />
      <div className="page-container">
        <header className="topbar topbar-elevated">
          <div className="brand-block">
            <p className="eyebrow">Validation portal</p>
            <h1 className="brand">Verify On-chain Identity</h1>
            <p className="muted">Check if a wallet has a registered IPFS proof hash.</p>
          </div>
          <div className="topbar-actions">
            {authUser && <div className="wallet-pill">{authUser.identifier}</div>}
            {!isAuthenticated && !authLoading && (
              <a href="#signin-section" className="btn btn-primary">
                Sign In
              </a>
            )}
            <Link href="/" className="btn btn-ghost">
              Back to Upload
            </Link>
            {isAuthenticated && (
              <button className="btn btn-ghost" onClick={() => void logout()}>
                Logout
              </button>
            )}
          </div>
        </header>

        {authLoading ? (
          <section className="card auth-card animate-rise">
            <h2 className="section-title">Checking secure session...</h2>
          </section>
        ) : !isAuthenticated ? (
          <section id="signin-section">
            <AuthGate
              onAuthenticated={(user) => {
                setAuthUser(user);
                setIsAuthenticated(true);
              }}
            />
          </section>
        ) : (
          <>
        <section className="hero card card-soft animate-rise">
          <div>
            <p className="eyebrow">Real-time integrity checks</p>
            <h2 className="hero-title">Validate identity records in seconds with cryptographic certainty.</h2>
            <p className="muted">
              Search by wallet address and retrieve the exact IPFS-linked proof registered on the blockchain.
            </p>
          </div>
        </section>

        <section className="card verify-card animate-rise delay-1">
          <h2 className="section-title">Wallet Verification</h2>
          <p className="muted">Paste an Ethereum address to fetch its registered document hash.</p>

          <input
            className="input"
            placeholder="0x..."
            aria-label="Ethereum wallet address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />

          <div className="btn-row">
            <button className="btn btn-primary" onClick={verify} disabled={loading}>
              {loading ? "Verifying..." : "Verify Identity"}
            </button>
          </div>

          {status && <p className={`status ${statusType !== "default" ? statusType : ""}`}>{status}</p>}

          {hash && (
            <div className="result-block">
              <p className="result-label">Document Found</p>
              <a
                className="result-link"
                href={`https://ipfs.io/ipfs/${hash}`}
                target="_blank"
                rel="noreferrer"
              >
                Open document on IPFS
              </a>
            </div>
          )}
        </section>

        <section className="feature-grid">
          <article className="card feature-card animate-rise delay-1">
            <h3 className="section-title">Instant Results</h3>
            <p className="muted">
              Fast lookup against the contract registry with human-friendly status messages for every validation step.
            </p>
          </article>
          <article className="card feature-card animate-rise delay-2">
            <h3 className="section-title">Audit Trace</h3>
            <p className="muted">
              Every verification maps to immutable contract data, helping teams pass internal and external audits.
            </p>
          </article>
          <article className="card feature-card animate-rise delay-3">
            <h3 className="section-title">Reusable Links</h3>
            <p className="muted">
              IPFS links can be shared with partners and clients without exposing any hidden backend dependency.
            </p>
          </article>
        </section>
          </>
        )}
      </div>
    </div>
  );
}
