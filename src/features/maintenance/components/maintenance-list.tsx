import { listMaintenanceRequests } from "@/features/maintenance/actions";

const priorityColors: Record<string, string> = {
  low: "bg-gray-100 text-gray-800",
  medium: "bg-blue-100 text-blue-800",
  high: "bg-yellow-100 text-yellow-800",
  urgent: "bg-red-100 text-red-800",
};

const statusColors: Record<string, string> = {
  open: "bg-orange-100 text-orange-800",
  in_progress: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-gray-100 text-gray-800",
};

export async function MaintenanceList() {
  const requests = await listMaintenanceRequests();

  if (requests.length === 0) {
    return (
      <div className="rounded-lg border p-8 text-center text-muted-foreground">
        No maintenance requests found.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <div key={request.id} className="rounded-lg border p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    priorityColors[request.priority] ?? "bg-gray-100"
                  }`}
                >
                  {request.priority}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    statusColors[request.status] ?? "bg-gray-100"
                  }`}
                >
                  {request.status.replace("_", " ")}
                </span>
              </div>
              <div className="mt-2 font-medium">{request.title}</div>
              {request.description && (
                <div className="mt-1 text-sm text-muted-foreground">{request.description}</div>
              )}
              {request.unit && (
                <div className="mt-1 text-xs text-muted-foreground">Unit: {request.unit.label}</div>
              )}
            </div>
            {request.estimated_cost !== null && (
              <div className="text-sm font-semibold">
                KES {request.estimated_cost.toLocaleString()}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
