"use client";

import { Tag, Typography } from "antd";
import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/platform/api/client";
import { listRequestParams, type PageResult } from "@/platform/api/pagination";
import { ResourceTable, type ProColumns } from "@/platform/components/resource-table";
import { formatDateTime } from "@/platform/i18n/format";
import { isMessageKey } from "@/platform/i18n/messages";
import { usePreferences } from "@/platform/providers";
import { useListRequest } from "@/platform/routing/use-list-request";

type InAppDeliveryEntry = {
  id: string;
  recipientId: string;
  ownerUsername: string;
  ownerDisplayName: string;
  kind: string;
  titleKey: string;
  bodyKey: string;
  params: string;
  href: string | null;
  read: boolean;
  createdAt: string;
  expiresAt: string | null;
};

function parseNotificationParams(raw: string): Record<string, string | number> {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const entries = Object.entries(parsed as Record<string, unknown>)
      .filter((entry): entry is [string, string | number] => typeof entry[1] === "string" || typeof entry[1] === "number");
    return Object.fromEntries(entries);
  } catch {
    return {};
  }
}

export function InAppDeliveryPage() {
  const { t, locale } = usePreferences();
  const [request, setRequest] = useListRequest();
  const query = useQuery({
    queryKey: ["in-app-deliveries", request],
    queryFn: ({ signal }) => api<PageResult<InAppDeliveryEntry>>(`/platform/notifications?${listRequestParams(request)}`, { signal }),
    refetchInterval: 10_000,
  });
  const formatTime = (value: string) => <time dateTime={value}>{formatDateTime(value, locale, { dateStyle: "short", timeStyle: "medium" })}</time>;
  const columns: ProColumns<InAppDeliveryEntry>[] = [
    { title: t("targetId"), dataIndex: "id", search: false },
    {
      title: t("notificationRecipients"),
      dataIndex: "ownerUsername",
      search: true,
      render: (_, entry) => entry.ownerDisplayName ? `${entry.ownerDisplayName} (${entry.ownerUsername})` : entry.ownerUsername,
    },
    {
      title: t("notificationTitle"),
      dataIndex: "title",
      search: true,
      render: (_, entry) => {
        const values = parseNotificationParams(entry.params);
        const title = isMessageKey(entry.titleKey) ? t(entry.titleKey, values) : String(values.title ?? entry.titleKey);
        return <Typography.Text strong>{title}</Typography.Text>;
      },
    },
    {
      title: t("status"),
      dataIndex: "read",
      search: true,
      valueEnum: { true: { text: t("read") }, false: { text: t("unread") } },
      render: (_, entry) => <Tag color={entry.read ? "green" : "default"}>{entry.read ? t("read") : t("unread")}</Tag>,
    },
    { title: t("eventTime"), dataIndex: "createdAt", valueType: "dateTimeRange", render: (_, entry) => formatTime(entry.createdAt) },
    { title: t("mailExpires"), dataIndex: "expiresAt", search: false, render: (_, entry) => entry.expiresAt ? formatTime(entry.expiresAt) : "—" },
  ];

  return (
    <ResourceTable<InAppDeliveryEntry>
      result={query.error instanceof ApiError && query.error.status === 403 ? undefined : query.data}
      loading={query.isFetching}
      error={query.error}
      request={request}
      onChange={setRequest}
      onRetry={() => void query.refetch()}
      columns={columns}
    />
  );
}
