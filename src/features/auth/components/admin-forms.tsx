"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { initialActionState } from "../action-state";
import { createLandlord, inviteMember } from "../actions";

type LandlordOption = { id: string; name: string };

export function AdminForms({ landlords }: { landlords: LandlordOption[] }) {
  const [createState, createAction, createPending] = useActionState(
    createLandlord,
    initialActionState,
  );
  const [inviteState, inviteAction, invitePending] = useActionState(
    inviteMember,
    initialActionState,
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form action={createAction} className="space-y-3 rounded-lg border bg-white p-4" noValidate>
        <h2 className="text-lg font-semibold">New landlord</h2>
        <div className="space-y-2">
          <Label htmlFor="landlord-name">Name</Label>
          <Input id="landlord-name" name="name" required className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="landlord-phone">Phone</Label>
          <Input id="landlord-phone" name="phone" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="landlord-email">Email</Label>
          <Input id="landlord-email" name="email" type="email" className="min-h-11" />
        </div>
        {createState.error && (
          <p role="alert" className="text-sm text-red-600">
            {createState.error}
          </p>
        )}
        {createState.success && <p className="text-sm text-green-700">Landlord created.</p>}
        <Button type="submit" disabled={createPending} className="min-h-11">
          {createPending ? "Saving..." : "Create landlord"}
        </Button>
      </form>

      <form action={inviteAction} className="space-y-3 rounded-lg border bg-white p-4" noValidate>
        <h2 className="text-lg font-semibold">Invite user</h2>
        <div className="space-y-2">
          <Label htmlFor="invite-landlord">Landlord</Label>
          <select
            id="invite-landlord"
            name="landlordId"
            required
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">Select a landlord</option>
            {landlords.map((landlord) => (
              <option key={landlord.id} value={landlord.id}>
                {landlord.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-email">Email</Label>
          <Input id="invite-email" name="email" type="email" required className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-name">Full name</Label>
          <Input id="invite-name" name="fullName" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-role">Role</Label>
          <select
            id="invite-role"
            name="role"
            required
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="landlord">Landlord</option>
            <option value="caretaker">Caretaker</option>
          </select>
        </div>
        {inviteState.error && (
          <p role="alert" className="text-sm text-red-600">
            {inviteState.error}
          </p>
        )}
        {inviteState.success && <p className="text-sm text-green-700">Invitation sent.</p>}
        <Button type="submit" disabled={invitePending} className="min-h-11">
          {invitePending ? "Sending..." : "Send invitation"}
        </Button>
      </form>
    </div>
  );
}
