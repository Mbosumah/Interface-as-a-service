"use client";

import { C } from "@/data/world";
import { Header, SkinsModal } from "@/components/iaas/chrome";
import { AccessView, AgentsView, InboxView, InsightsView, PlaysView, SetupView } from "@/components/iaas/library-views";
import { IaasProvider, useIaas } from "@/components/iaas/provider";
import { RunView } from "@/components/iaas/run-view";

export function IaasFrame() {
  const iaas = useIaas();
  return (
    <div className="iaas-root" style={{ background: "#fff", color: C.ink, minHeight: "100%", padding: "24px 24px 48px", boxSizing: "border-box" }}>
      <SkinsModal />
      {iaas.userMenu || iaas.trayOpen || iaas.micMenu ? <div onClick={iaas.closeMenus} style={{ position: "fixed", inset: 0, zIndex: 10 }} /> : null}
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Header />
        <div style={{ marginTop: 36 }}>
          {iaas.view === "run" ? <RunView /> : null}
          {iaas.view === "plays" ? <PlaysView /> : null}
          {iaas.view === "agents" ? <AgentsView /> : null}
          {iaas.view === "setup" ? <SetupView /> : null}
          {iaas.view === "admin" ? <InsightsView /> : null}
          {iaas.view === "access" ? <AccessView /> : null}
          {iaas.view === "inbox" ? <InboxView /> : null}
        </div>
        <div style={{ marginTop: 48, textAlign: "center", fontSize: 12, color: C.ink3 }}>Mockup · all names, numbers and times are demo data</div>
      </div>
    </div>
  );
}

export function IaasApp() {
  return (
    <IaasProvider>
      <IaasFrame />
    </IaasProvider>
  );
}
