"use client";

/** 普通登录用户自服务收银台与个人账单页，仅读写当前账号自身订单，绝不暴露商户密钥或退款权限。
 * Authenticated user self-service cashier and personal billing page scoped strictly to the caller's own orders. */

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Input, InputNumber, Modal, QRCode, Select, Space, Tag, Typography } from "antd";
import { api, mutate } from "@/platform/api/client";
import { FeedbackBubble } from "@/platform/components/feedback-bubble";
import { FormDrawer } from "@/platform/components/form-drawer";
import { PlatformForm as Form } from "@/platform/components/platform-form";
import { ResourceTable, type PageResult, type ProColumns } from "@/platform/components/resource-table";
import { TableActions } from "@/platform/components/table-actions";
import { useCenteredModalConfirm } from "@/platform/components/use-centered-modal-confirm";
import { formatDateTime } from "@/platform/i18n/format";
import { useListRequest } from "@/platform/routing/use-list-request";
import { usePreferences } from "@/platform/providers";
import { validPaymentText } from "../../sdk/frontend/payment-input-validation";
import { trustedPaymentQrUrl } from "../../sdk/frontend/payment-qr-policy";
import { paymentCoreMessages } from "./messages";
import type { PaymentLocale } from "../../sdk/frontend/payment-channel-workbench";

type PublicChannelInfo = {
  channelId: string;
  displayName: string;
  currency: string;
  modes: string[];
};

type PublicChannelsResponse = {
  enabled: boolean;
  channels: PublicChannelInfo[];
};

type AccountPaymentOrder = {
  orderId: string;
  merchantOrderNo: string;
  providerId: string;
  amountFen: number;
  currency: string;
  subject: string;
  status: string;
  codeUrl: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string | null;
  refundedAt: string | null;
  refundStatus: string | null;
  providerTradeNo: string | null;
};

type AccountOrderRow = AccountPaymentOrder & { id: string };

type AccountOrderPage = {
  items: AccountPaymentOrder[];
  total: number;
  page: number;
  size?: number;
  pageSize?: number;
};

const ACCOUNT_PAYMENT_API = "/account/payments";

function money(amountFen: number, locale: string) {
  if (!Number.isSafeInteger(amountFen) || amountFen < 0) return "—";
  return new Intl.NumberFormat(locale, { style: "currency", currency: "CNY" }).format(amountFen / 100);
}

function localDateTime(value: string | null, locale: string) {
  return value ? formatDateTime(value, locale) : "—";
}

function providerLabel(providerId: string, t: (key: string) => string) {
  if (providerId === "wechat-pay") return t("wechatPay");
  if (providerId === "alipay-pay") return t("alipayPay");
  return providerId;
}

export function AccountPaymentsPage({ readOnlyPreview = false }: { readOnlyPreview?: boolean }) {
  const { locale, t } = usePreferences();
  const lang = (locale in paymentCoreMessages ? locale : "en") as PaymentLocale;
  const messages = paymentCoreMessages[lang] ?? paymentCoreMessages.en;
  const text = (key: string) => messages[key] ?? messages.requestFailed;
  const { message } = App.useApp();
  const client = useQueryClient();
  const confirm = useCenteredModalConfirm();
  const [request, setRequest] = useListRequest();
  const [createForm] = Form.useForm<{ providerId?: string; amountFen?: number; subject?: string }>();
  const [createOpen, setCreateOpen] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [qrOrder, setQrOrder] = useState<AccountPaymentOrder | null>(null);
  const [qrNow, setQrNow] = useState(() => Date.now());
  const createAttempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const mayWrite = !readOnlyPreview;

  useEffect(() => {
    const interval = window.setInterval(() => setQrNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const providersQuery = useQuery({
    queryKey: ["payment-channels"],
    queryFn: ({ signal }) => api<PublicChannelsResponse>(ACCOUNT_PAYMENT_API + "/channels", { signal }),
  });

  const ordersQuery = useQuery({
    queryKey: ["payment-core", "account", "orders", request],
    refetchInterval: qrOrder?.status === "PENDING" ? 3_000 : false,
    refetchIntervalInBackground: false,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ page: String(request.page), size: String(request.pageSize) });
      const result = await api<AccountOrderPage>(ACCOUNT_PAYMENT_API + "/orders?" + params.toString(), { signal });
      return {
        items: result.items.map(order => ({ ...order, id: order.orderId })),
        total: result.total,
        page: result.page,
        pageSize: result.pageSize ?? result.size ?? request.pageSize,
      } satisfies PageResult<AccountOrderRow>;
    },
  });

  useEffect(() => {
    if (!qrOrder) return;
    const latest = ordersQuery.data?.items.find(item => item.orderId === qrOrder.orderId);
    if (latest) setQrOrder(latest);
  }, [ordersQuery.data, qrOrder]);

  const configuredProviders = (providersQuery.data?.channels ?? []).map(item => ({ providerId: item.channelId, configured: true }));

  function qrAvailable(order: AccountPaymentOrder | null, now: number) {
    if (!order || order.status !== "PENDING" || !order.codeUrl || !order.expiresAt) return false;
    const expiresAt = Date.parse(order.expiresAt);
    return Number.isFinite(expiresAt) && expiresAt > now && Boolean(trustedPaymentQrUrl(order));
  }

  function statusCopy(status: string) {
    switch (status) {
      case "PENDING": return text("statePending");
      case "PAID": return text("statePaid");
      case "CLOSED": return text("stateClosed");
      case "FAILED": return text("stateFailed");
      case "REFUND_PENDING": return text("stateRefundPending");
      case "REFUNDED": return text("stateRefunded");
      default: return text("stateUnknown");
    }
  }

  async function refreshAccountOrders() {
    await client.invalidateQueries({ queryKey: ["payment-core", "account", "orders"] });
  }

  async function submitOrder(values: { providerId?: string; amountFen?: number; subject?: string }) {
    if (!mayWrite) return;
    const providerId = values.providerId?.trim() ?? "";
    const amountFen = values.amountFen;
    const subject = values.subject?.trim() ?? "";
    if (!providerId || !Number.isSafeInteger(amountFen) || Number(amountFen) < 1 || Number(amountFen) > 2_147_483_647 || !validPaymentText(subject, 127)) {
      setCreateError(text("requestFailed"));
      return;
    }
    setCreatePending(true);
    setCreateError(null);
    try {
      const fingerprint = JSON.stringify([providerId, amountFen, subject]);
      if (!createAttempt.current || createAttempt.current.fingerprint !== fingerprint) {
        createAttempt.current = { fingerprint, key: window.crypto.randomUUID() };
      }
      const created = await mutate<AccountPaymentOrder>(ACCOUNT_PAYMENT_API + "/orders", "POST", {
        idempotencyKey: createAttempt.current.key,
        providerId,
        amountFen,
        subject,
      });
      createAttempt.current = null;
      setCreateOpen(false);
      createForm.resetFields();
      await refreshAccountOrders();
      const qrUrl = trustedPaymentQrUrl(created);
      const now = Date.now();
      setQrNow(now);
      setQrOrder(qrUrl && qrAvailable(created, now) ? created : null);
      if (created.status === "UNKNOWN" || created.status === "CREATING") {
        void message.warning(messages.orderUnknownMessage ?? text("stateUnknown"));
      }
    } catch {
      setCreateError(text("requestFailed"));
    } finally {
      setCreatePending(false);
    }
  }

  async function queryOrder(order: AccountPaymentOrder) {
    if (!mayWrite) return;
    try {
      const result = await mutate<AccountPaymentOrder>(`${ACCOUNT_PAYMENT_API}/orders/${encodeURIComponent(order.orderId)}/query`, "POST", {});
      await refreshAccountOrders();
      if (result.status === "PAID") void message.success(text("statePaid"));
      else void message.info(statusCopy(result.status));
    } catch {
      void message.error(text("requestFailed"));
    }
  }

  function closeOrder(order: AccountPaymentOrder) {
    if (!mayWrite) return;
    confirm({
      title: text("confirmCloseTitle"),
      content: text("confirmCloseBody"),
      okText: text("close"),
      cancelText: text("cancel"),
      onOk: async () => {
        try {
          await mutate<AccountPaymentOrder>(`${ACCOUNT_PAYMENT_API}/orders/${encodeURIComponent(order.orderId)}/close`, "POST", {});
          await refreshAccountOrders();
          void message.success(text("saved"));
        } catch {
          void message.error(text("requestFailed"));
        }
      },
    });
  }

  const columns: ProColumns<AccountOrderRow>[] = [
    { title: text("merchantOrderNo"), dataIndex: "merchantOrderNo" },
    { title: t("paymentChannel"), dataIndex: "providerId", render: (_, row) => providerLabel(row.providerId, t) },
    { title: text("amountYuan"), dataIndex: "amountFen", render: (_, row) => money(row.amountFen, locale) },
    { title: text("subject"), dataIndex: "subject" },
    { title: text("status"), dataIndex: "status", render: (_, row) => <Tag color={row.status === "PAID" ? "success" : row.status === "PENDING" ? "processing" : "default"}>{statusCopy(row.status)}</Tag> },
    { title: text("createdAt"), dataIndex: "createdAt", render: (_, row) => localDateTime(row.createdAt, locale) },
    { title: text("paidAt"), dataIndex: "paidAt", render: (_, row) => localDateTime(row.paidAt, locale) },
    {
      title: text("actions"),
      key: "actions",
      render: (_, row) => (
        <TableActions wrap>
          {qrAvailable(row, qrNow) && (
            <Button type="link" onClick={() => setQrOrder(row)}>
              {text("qrCode")}
            </Button>
          )}
          {mayWrite && (
            <Button type="link" onClick={() => void queryOrder(row)}>
              {text("query")}
            </Button>
          )}
          {mayWrite && ["CREATING", "UNKNOWN", "PENDING"].includes(row.status) && (
            <Button type="link" danger onClick={() => closeOrder(row)}>
              {text("close")}
            </Button>
          )}
        </TableActions>
      ),
    },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      {!providersQuery.isLoading && configuredProviders.length === 0 && (
        <Alert
          type="info"
          showIcon
          title={t("myPaymentsNoChannelConfigured")}
          description={t("myPaymentsNoChannelConfiguredHint")}
        />
      )}
      <ResourceTable<AccountOrderRow>
        result={ordersQuery.data}
        loading={ordersQuery.isFetching}
        error={ordersQuery.error}
        request={request}
        onChange={setRequest}
        onRetry={() => void ordersQuery.refetch()}
        searchable={false}
        actions={mayWrite && (
          <Button
            type="primary"
            disabled={configuredProviders.length === 0}
            onClick={() => {
              createAttempt.current = null;
              createForm.resetFields();
              if (configuredProviders[0]) {
                createForm.setFieldValue("providerId", configuredProviders[0].providerId);
              }
              setCreateError(null);
              setCreateOpen(true);
            }}
          >
            {t("initiatePayment")}
          </Button>
        )}
        columns={columns}
      />

      <FormDrawer
        open={createOpen}
        title={t("initiatePayment")}
        pending={createPending}
        formId="account-payment-create"
        onClose={() => {
          if (createPending) return;
          setCreateOpen(false);
          createForm.resetFields();
          setCreateError(null);
        }}
      >
        <FeedbackBubble id="account-payment-create-error" content={createError} />
        <Form
          id="account-payment-create"
          form={createForm}
          layout="vertical"
          disabled={createPending}
          onFinish={values => submitOrder(values)}
        >
          <Form.Item
            name="providerId"
            label={t("paymentChannel")}
            rules={[{ required: true, message: t("fieldRequired") }]}
          >
            <Select
              options={configuredProviders.map(item => ({
                value: item.providerId,
                label: providerLabel(item.providerId, t),
              }))}
            />
          </Form.Item>
          <Form.Item
            name="amountFen"
            label={text("amountFen")}
            rules={[
              { required: true, message: t("fieldRequired") },
              { type: "number", min: 1, max: 2_147_483_647, message: t("invalidIntegerRange", { min: 1, max: 2_147_483_647 }) },
            ]}
          >
            <InputNumber min={1} max={2_147_483_647} precision={0} step={1} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            name="subject"
            label={text("subject")}
            rules={[
              { required: true, whitespace: true, message: t("fieldRequired") },
              {
                validator: (_rule, value: string | undefined) => !value || validPaymentText(value.trim(), 127)
                  ? Promise.resolve()
                  : Promise.reject(new Error(t("invalidCodeFormat"))),
              },
            ]}
          >
            <Input maxLength={127} />
          </Form.Item>
        </Form>
      </FormDrawer>

      <Modal
        open={qrOrder !== null}
        title={text("qrCode")}
        footer={null}
        onCancel={() => setQrOrder(null)}
      >
        {qrOrder?.status === "PAID" ? (
          <Alert type="success" showIcon title={text("statePaid")} />
        ) : qrOrder && qrAvailable(qrOrder, qrNow) ? (
          <Space direction="vertical" align="center" style={{ width: "100%" }}>
            <Typography.Text>{qrOrder.merchantOrderNo}</Typography.Text>
            <QRCode value={trustedPaymentQrUrl(qrOrder)!} size={240} />
            <Typography.Text type="secondary">
              {text("qrExpiresAt")}: {localDateTime(qrOrder.expiresAt, locale)}
            </Typography.Text>
          </Space>
        ) : (
          <Alert type="warning" showIcon title={qrOrder ? statusCopy(qrOrder.status) : text("qrInvalid")} />
        )}
      </Modal>
    </Space>
  );
}
