import { useState } from "react";
import { Link } from "react-router-dom";
import { post } from "./api";
import type { Listing, Page, User } from "./contracts";
import {
  Feedback,
  Pager,
  Workspace,
  button,
  panel,
  secondary,
  useAction,
  useResource,
} from "./ui";
export function Admin() {
  const [tab, setTab] = useState("properties"),
    [page, setPage] = useState(1),
    action = useAction();
  const properties = useResource<Page<Listing>>(
    tab === "properties"
      ? `admin/properties?status=pending_review&PageNumber=${page}&PageSize=20`
      : null,
  );
  const users = useResource<Page<User>>(
    tab === "users" ? `admin/users?PageNumber=${page}&PageSize=20` : null,
  );
  return (
    <Workspace title="Administration">
      <div className="flex gap-3">
        {["properties", "users"].map((t) => (
          <button
            key={t}
            className={tab === t ? button : secondary}
            onClick={() => {
              setTab(t);
              setPage(1);
            }}
          >
            {t === "properties" ? "Property review" : "Users"}
          </button>
        ))}
      </div>
      <Feedback error={action.error || properties.error || users.error} />
      {properties.data?.items.map((p) => (
        <article key={p.id} className={`${panel} mb-4 space-y-3`}>
          <h2 className="text-xl font-semibold">{p.title}</h2>
          <p className="whitespace-pre-wrap">{p.description}</p>
          <p>
            {p.location.city}, {p.location.region} · {p.price} {p.currency}
          </p>
          <div className="flex gap-3">
            {[true, false].map((approve) => (
              <button
                key={String(approve)}
                className={approve ? button : secondary}
                disabled={action.busy}
                onClick={() => {
                  const reason = window.prompt(
                    approve ? "Approval reason" : "Rejection reason",
                  );
                  if (reason?.trim())
                    void action.run(async () => {
                      await post(
                        `admin/properties/${p.id}/${approve ? "approve" : "reject"}`,
                        { reason },
                      );
                      properties.reload();
                    });
                }}
              >
                {approve ? "Approve" : "Reject"}
              </button>
            ))}
          </div>
        </article>
      ))}
      {users.data?.items.map((u) => (
        <article
          key={u.id}
          className={`${panel} mb-3 flex flex-wrap items-center justify-between gap-3`}
        >
          <div>
            <h2 className="font-semibold">{u.email}</h2>
            <p>
              {u.roles.join(", ")} · {u.suspended ? "Suspended" : "Active"}
            </p>
          </div>
          <button
            className={secondary}
            disabled={action.busy}
            onClick={() => {
              const reason = window.prompt(
                u.suspended ? "Reactivation reason" : "Suspension reason",
              );
              if (reason?.trim())
                void action.run(async () => {
                  await post(`admin/users/${u.id}/suspension`, {
                    suspended: !u.suspended,
                    reason,
                  });
                  users.reload();
                });
            }}
          >
            {u.suspended ? "Reactivate" : "Suspend"}
          </button>
        </article>
      ))}
      {(properties.loading || users.loading) && <p>Loading…</p>}
      {(properties.data || users.data) && (
        <Pager
          page={page}
          pageSize={20}
          total={(properties.data ?? users.data)!.total}
          onPage={setPage}
        />
      )}
      <Link to="/account">Back to account</Link>
    </Workspace>
  );
}
