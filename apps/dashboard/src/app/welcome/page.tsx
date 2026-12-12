import type { Metadata } from "next";

import { WelcomeLandingView } from "@/features/welcome/presentation/view/WelcomeLandingView";

export const metadata: Metadata = {
  title: "Foreman | AI Agent Governance & Policy Proxy",
  description:
    "Enforce plain-English OPA policies, human-in-the-loop approvals, vaulted credentials, and tamper-evident SHA-256 audit logs for every AI agent.",
};

export default function WelcomePage() {
  return <WelcomeLandingView />;
}
