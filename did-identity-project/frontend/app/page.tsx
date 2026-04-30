"use client";

import React, { useState, useEffect } from "react";
import { uploadToIPFS } from "../lib/ipfs";
import { getContract } from "../lib/contract";
import { QRCodeCanvas } from "qrcode.react";
import Link from "next/link";
import { AuthGate } from "@/components/AuthGate";
import { AppIntroSplash } from "@/components/AppIntroSplash";

type EthereumProvider = {
  request: (args: { method: string }) => Promise<string[]>;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<"default" | "success" | "error">("default");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<{ identifier: string; method: "email" | "phone" | "google" } | null>(null);

  useEffect(() => {
    void checkSession();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void connectWallet();
    }
  }, [isAuthenticated]);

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

  async function connectWallet() {
    const ethereum = (window as Window & { ethereum?: EthereumProvider }).ethereum;
    if (ethereum) {
      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0]);
      return;
    }

    setStatusType("error");
    setStatus("MetaMask not detected. Please install MetaMask to continue.");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsAuthenticated(false);
    setAuthUser(null);
    setAccount(null);
    setHash(null);
    setStatus(null);
  }

  async function register() {
    if (!file) {
      setStatusType("error");
      setStatus("Please select a file to upload.");
      return;
    }

    setLoading(true);
    setStatusType("default");
    setStatus("Uploading to IPFS...");

    try {
      const ipfsHash = await uploadToIPFS(file);
      setHash(ipfsHash);
      setStatusType("default");
      setStatus("Uploaded to IPFS. Sending blockchain transaction...");

      const contract = await getContract();
      if (!contract) {
        setStatusType("error");
        setStatus("Wallet not connected. Connect MetaMask.");
        return;
      }

      const tx = await contract.registerIdentity(ipfsHash);
      setStatus("Waiting for confirmation...");
      await tx.wait();

      setStatusType("success");
      setStatus("✅ Identity stored on blockchain!");
    } catch (err: unknown) {
      console.error(err);
      setStatusType("error");
      setStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <AppIntroSplash title="Secure Identity Vault" subtitle="Decentralized Trust Layer" />
      <div className="page-container">
        <header className="topbar topbar-elevated">
          <div className="brand-block">
            <p className="eyebrow">DID registry platform</p>
            <h1 className="brand">Secure Identity Vault</h1>
            <p className="muted">Production-grade decentralized identity workflow for institutions and users.</p>
          </div>

          <div className="topbar-actions">
            {authUser && <div className="wallet-pill">{authUser.identifier}</div>}
            <div className="wallet-pill">
              {account ? `Wallet: ${account.slice(0, 6)}...${account.slice(-4)}` : "Wallet not connected"}
            </div>
            {!isAuthenticated && !authLoading && (
              <a href="#signin-section" className="btn btn-primary">
                Sign In
              </a>
            )}
            <Link href="/verify" className="btn btn-ghost">
              Verify Records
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
            <p className="eyebrow">Trusted by modern teams</p>
            <h2 className="hero-title">Issue tamper-proof credentials with seamless on-chain evidence.</h2>
            <p className="muted">
              Upload identity proofs to IPFS, commit immutable references to blockchain, and share instantly verifiable
              records.
            </p>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <p className="stat-value">99.99%</p>
              <p className="stat-label">Proof integrity</p>
            </div>
            <div className="stat">
              <p className="stat-value">&lt; 2 min</p>
              <p className="stat-label">Onboarding flow</p>
            </div>
            <div className="stat">
              <p className="stat-value">24/7</p>
              <p className="stat-label">Verification readiness</p>
            </div>
          </div>
        </section>

        <main className="grid-2">
          <section className="card animate-rise">
            <h2 className="section-title">Register Identity Proof</h2>
            <p className="muted">Upload a document, pin to IPFS, and register the proof hash on-chain.</p>

            <input
              className="file-input"
              type="file"
              aria-label="Identity proof file"
              onChange={(e) => {
                if (e.target.files) setFile(e.target.files[0]);
              }}
            />

            <div className="btn-row">
              <button className="btn btn-primary" onClick={register} disabled={loading}>
                {loading ? "Processing..." : "Upload Identity"}
              </button>
              <button className="btn btn-ghost" onClick={() => void connectWallet()}>
                Reconnect Wallet
              </button>
            </div>

            {status && <p className={`status ${statusType !== "default" ? statusType : ""}`}>{status}</p>}

            {hash && (
              <div className="result-block">
                <p className="result-label">Document Link</p>
                <a
                  className="result-link"
                  href={`https://ipfs.io/ipfs/${hash}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open on IPFS Gateway
                </a>
              </div>
            )}
          </section>

          <aside className="card card-soft animate-rise delay-1">
            <h3 className="section-title">Verification QR</h3>
            <p className="muted">Share this QR to let others verify the document reference.</p>
            {hash ? (
              <div className="qr-wrap">
                <QRCodeCanvas value={`https://ipfs.io/ipfs/${hash}`} size={180} includeMargin />
              </div>
            ) : (
              <p className="muted">QR appears after successful upload and transaction confirmation.</p>
            )}

            <ul className="helper-list">
              <li>Blockchain stores only the IPFS hash for trust and integrity.</li>
              <li>Use the verify page to check hashes by wallet address.</li>
              <li>Public gateways can be viewed by anyone with the link.</li>
            </ul>
          </aside>
        </main>

        <section className="feature-grid">
          <article className="card feature-card animate-rise delay-1">
            <h3 className="section-title">Compliance Ready</h3>
            <p className="muted">
              Support KYC and regulatory checks by storing signed references without exposing private documents
              on-chain.
            </p>
          </article>
          <article className="card feature-card animate-rise delay-2">
            <h3 className="section-title">Team Friendly</h3>
            <p className="muted">
              Designed for operations teams with a fast workflow, clear transaction states, and reusable verifiable
              links.
            </p>
          </article>
          <article className="card feature-card animate-rise delay-3">
            <h3 className="section-title">Scalable Architecture</h3>
            <p className="muted">
              Built with modular smart contract integrations and a clean frontend layer for enterprise extensions.
            </p>
          </article>
        </section>
          </>
        )}
      </div>
    </div>
  );
}