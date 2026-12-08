import { listRentIncreases } from "@/features/rent-increases/actions";

export async function RentIncreaseList() {
  const increases = await listRentIncreases();

  if (increases.length === 0) {
    return (
      <div className="rounded-lg border p-8 text-center text-muted-foreground">
        No rent increases recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {increases.map((increase) => (
        <div key={increase.id} className="rounded-lg border p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="font-medium">
                {increase.tenancy?.tenant?.full_name ?? "Unknown Tenant"}
              </div>
              <div className="text-sm text-muted-foreground">
                Unit: {increase.tenancy?.unit?.label ?? "Unknown"}
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">
                  KES {increase.old_amount.toLocaleString()}
                </span>
                <span>→</span>
                <span className="font-semibold text-green-600">
                  KES {increase.new_amount.toLocaleString()}
                </span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Effective: {increase.effective_date} | Notice: {increase.notice_date}
              </div>
              {increase.reason && (
                <div className="mt-1 text-xs text-muted-foreground">Reason: {increase.reason}</div>
              )}
            </div>
            <div className="text-sm font-semibold text-green-600">
              +
              {Math.round(
                ((increase.new_amount - increase.old_amount) / increase.old_amount) * 100,
              )}
              %
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
