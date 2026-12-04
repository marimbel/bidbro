"use client";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { U } from "@/lib/demo/dataset";

export default function HomeSettings() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardHeader title="Profile" /><CardBody className="text-sm"><p>{U.dana.fullName}</p><p className="text-muted">{U.dana.email}</p></CardBody></Card>
        <Card><CardHeader title="Plan" /><CardBody className="text-sm"><p>Home Plus · $14.99/month (Stripe test mode)</p><p className="text-muted">100 Bro Credits · 30 renovation images per month</p></CardBody></Card>
        <Card><CardHeader title="Privacy" /><CardBody className="text-sm text-muted">Export or delete your data from here (planned). Photos are stored privately and location metadata is removed on upload.</CardBody></Card>
      </div>
    </>
  );
}
