/** 复用对象存储插件配置页，支持阿里云 OSS、腾讯云 COS、AWS S3 与 MinIO 独立配置、凭据加密与实时连通性测试。
 * Shared settings workbench for object storage plugins (Aliyun OSS, Tencent COS, AWS S3, MinIO). */
"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Input, Space, Spin, Switch, Tag, Typography } from "antd";
import { api, mutate } from "@/platform/api/client";
import { FeedbackBubble } from "@/platform/components/feedback-bubble";
import { PlatformForm as Form } from "@/platform/components/platform-form";
import { usePreferences } from "@/platform/providers";

export type ObjectStorageProviderMeta = {
  pluginId: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  endpointPlaceholder: string;
  endpointExtraZh: string;
  endpointExtraEn: string;
  regionPlaceholder: string;
  bucketPlaceholder: string;
  accessKeyLabelZh: string;
  accessKeyLabelEn: string;
  secretKeyLabelZh: string;
  secretKeyLabelEn: string;
  defaultPathStyle: boolean;
};

type SettingsView = {
  pluginId: string;
  backendId: string;
  displayName: string;
  enabled: boolean;
  activeDefault: boolean;
  configured: boolean;
  activeWriteBackend: string;
  isActiveWriteBackend: boolean;
  version: number;
  endpoint: string;
  region: string;
  bucket: string;
  keyPrefix: string;
  pathStyleAccess: boolean;
  accessKeyConfigured: boolean;
  secretKeyConfigured: boolean;
  accessKeyMasked: string;
  updatedAt: string | null;
};

type ConnectionTestResult = {
  ok: boolean;
  detail: string;
  latencyMs: number;
};

type FormValues = {
  enabled: boolean;
  activeDefault: boolean;
  endpoint: string;
  region: string;
  bucket: string;
  keyPrefix: string;
  pathStyleAccess: boolean;
};

export function ObjectStorageWorkbench({
  meta,
  canUpdate,
  canTest,
  readOnlyPreview = false,
}: {
  meta: ObjectStorageProviderMeta;
  canUpdate: boolean;
  canTest: boolean;
  readOnlyPreview?: boolean;
}) {
  const { locale, t } = usePreferences();
  const isZh = locale.startsWith("zh");
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<FormValues>();
  const [accessKeyInput, setAccessKeyInput] = useState("");
  const [secretKeyInput, setSecretKeyInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);

  const apiBase = `/plugins/${encodeURIComponent(meta.pluginId)}`;
  const queryKey = ["object-storage-settings", meta.pluginId] as const;

  const settingsQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => api<SettingsView>(`${apiBase}/settings`, { signal }),
  });

  useEffect(() => {
    const data = settingsQuery.data;
    if (!data) return;
    form.setFieldsValue({
      enabled: data.enabled,
      activeDefault: data.activeDefault,
      endpoint: data.endpoint,
      region: data.region,
      bucket: data.bucket,
      keyPrefix: data.keyPrefix,
      pathStyleAccess: data.pathStyleAccess,
    });
    setAccessKeyInput("");
    setSecretKeyInput("");
  }, [form, settingsQuery.data]);

  const snapshot = settingsQuery.data;
  const mayWrite = canUpdate && !readOnlyPreview;
  const mayTest = canTest && !readOnlyPreview;

  async function handleSave(values: FormValues) {
    if (!snapshot || !mayWrite || saving) return;
    setSaving(true);
    setErrorText(null);
    try {
      const saved = await mutate<SettingsView>(`${apiBase}/settings`, "PUT", {
        expectedVersion: snapshot.version,
        enabled: Boolean(values.enabled),
        activeDefault: Boolean(values.enabled && values.activeDefault),
        endpoint: values.endpoint?.trim() ?? "",
        region: values.region?.trim() ?? "",
        bucket: values.bucket?.trim() ?? "",
        keyPrefix: values.keyPrefix?.trim() ?? "",
        pathStyleAccess: Boolean(values.pathStyleAccess),
        accessKey: accessKeyInput.trim(),
        secretKey: secretKeyInput.trim(),
      });
      queryClient.setQueryData(queryKey, saved);
      setAccessKeyInput("");
      setSecretKeyInput("");
      void message.success(isZh ? "存储配置已保存并立即生效" : "Storage settings saved and applied");
    } catch {
      setErrorText(isZh ? "保存失败，请检查端点格式、必填项或刷新后重试" : "Failed to save settings; check endpoint and required fields");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    if (!mayTest || testing) return;
    setTesting(true);
    setErrorText(null);
    setTestResult(null);
    try {
      const values = form.getFieldsValue();
      const result = await mutate<ConnectionTestResult>(`${apiBase}/test`, "POST", {
        endpoint: values.endpoint?.trim() ?? "",
        region: values.region?.trim() ?? "",
        bucket: values.bucket?.trim() ?? "",
        keyPrefix: values.keyPrefix?.trim() ?? "",
        pathStyleAccess: Boolean(values.pathStyleAccess),
        accessKey: accessKeyInput.trim(),
        secretKey: secretKeyInput.trim(),
      });
      setTestResult(result);
      if (result.ok) {
        void message.success(isZh ? `连通性测试通过（${result.latencyMs} ms）` : `Connection succeeded (${result.latencyMs} ms)`);
      } else {
        void message.error(isZh ? `连通性测试失败：${result.detail}` : `Connection failed: ${result.detail}`);
      }
    } catch {
      setErrorText(isZh ? "测试请求失败，请检查后端服务状态" : "Connection test request failed");
    } finally {
      setTesting(false);
    }
  }

  return (
    <Card className="platform-settings-card" title={isZh ? meta.titleZh : meta.titleEn}>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
        {isZh ? meta.subtitleZh : meta.subtitleEn}
      </Typography.Paragraph>
      <FeedbackBubble id={`${meta.pluginId}-error`} content={errorText} />
      {settingsQuery.isLoading ? <Spin /> : null}
      {settingsQuery.error ? (
        <Alert
          type="error"
          showIcon
          title={isZh ? "加载存储配置失败" : "Failed to load storage settings"}
          action={<Button onClick={() => void settingsQuery.refetch()}>{t("retry")}</Button>}
        />
      ) : null}
      {!settingsQuery.error && snapshot && (
        <>
          <Space size={8} wrap style={{ marginBottom: 16 }}>
            <Tag color={snapshot.configured ? "success" : "warning"}>
              {snapshot.configured ? (isZh ? "凭据已就绪" : "Configured") : (isZh ? "待配置" : "Not Configured")}
            </Tag>
            <Tag color={snapshot.enabled ? "processing" : "default"}>
              {snapshot.enabled ? (isZh ? "已启用" : "Enabled") : (isZh ? "未启用" : "Disabled")}
            </Tag>
            <Tag color={snapshot.isActiveWriteBackend ? "green" : "default"}>
              {snapshot.isActiveWriteBackend
                ? (isZh ? "当前默认写入后端" : "Active Default Write Backend")
                : (isZh ? `当前默认后端：${snapshot.activeWriteBackend}` : `Current Active: ${snapshot.activeWriteBackend}`)}
            </Tag>
          </Space>

          {testResult && (
            <Alert
              style={{ marginBottom: 16 }}
              type={testResult.ok ? "success" : "error"}
              showIcon
              title={
                testResult.ok
                  ? (isZh ? `存储桶连通正常（耗时 ${testResult.latencyMs} ms）` : `Bucket reachable (${testResult.latencyMs} ms)`)
                  : (isZh ? `连通性异常：${testResult.detail}（${testResult.latencyMs} ms）` : `Connection failed: ${testResult.detail} (${testResult.latencyMs} ms)`)
              }
            />
          )}

          <Form
            form={form}
            className="settings-form"
            layout="vertical"
            disabled={saving || !mayWrite}
            onFinish={values => void handleSave(values)}
          >
            <Form.Item
              name="enabled"
              label={isZh ? "启用此存储插件" : "Enable Storage Provider"}
              valuePropName="checked"
              extra={isZh ? "启用后可供文件上传与读取路由使用。" : "Makes this provider available for file storage routing."}
            >
              <Switch />
            </Form.Item>

            <Form.Item
              name="activeDefault"
              label={isZh ? "设为平台默认写入后端" : "Set as Default Write Backend"}
              valuePropName="checked"
              extra={isZh ? "开启后，新上传的文件、头像与品牌图标将按整洁目录写入该存储；历史文件仍按原后端无感读取。" : "Routes all newly uploaded files, avatars, and branding assets to this storage while keeping existing files readable."}
            >
              <Switch />
            </Form.Item>

            <Form.Item
              name="endpoint"
              label={isZh ? "服务端点（Endpoint）" : "Endpoint URL"}
              extra={isZh ? meta.endpointExtraZh : meta.endpointExtraEn}
              rules={[{ required: true, whitespace: true, message: t("fieldRequired") }]}
            >
              <Input maxLength={512} placeholder={meta.endpointPlaceholder} autoComplete="off" />
            </Form.Item>

            <Form.Item
              name="region"
              label={isZh ? "地域（Region）" : "Region"}
              extra={isZh ? "用于 AWS Signature V4 请求签名校验。" : "Used for AWS Signature V4 signing."}
              rules={[{ required: true, whitespace: true, message: t("fieldRequired") }]}
            >
              <Input maxLength={64} placeholder={meta.regionPlaceholder} autoComplete="off" />
            </Form.Item>

            <Form.Item
              name="bucket"
              label={isZh ? "存储桶（Bucket）" : "Bucket Name"}
              rules={[{ required: true, whitespace: true, message: t("fieldRequired") }]}
            >
              <Input maxLength={128} placeholder={meta.bucketPlaceholder} autoComplete="off" />
            </Form.Item>

            <Form.Item
              name="keyPrefix"
              label={isZh ? "对象目录前缀（Key Prefix）" : "Object Key Prefix"}
              extra={isZh ? "文件将工整保存为 <前缀>/<类别>/<yyyy-MM>/<可读文件名>__<短ID>.<扩展名>。" : "Files are neatly stored as <prefix>/<category>/<yyyy-MM>/<readable-name>__<short-id>.<ext>."}
            >
              <Input maxLength={128} placeholder="acetal" autoComplete="off" />
            </Form.Item>

            <Form.Item
              name="pathStyleAccess"
              label={isZh ? "路径风格访问（Path-Style Access）" : "Path-Style Access"}
              valuePropName="checked"
              extra={isZh ? "MinIO 或自建内网端点通常需开启；阿里云 OSS、腾讯云 COS、AWS S3 公网默认关闭（使用虚拟主机风格）。" : "Enable for MinIO/self-hosted endpoints; keep off for virtual-hosted style on Aliyun OSS, Tencent COS, and AWS S3."}
            >
              <Switch />
            </Form.Item>

            <Form.Item
              label={isZh ? meta.accessKeyLabelZh : meta.accessKeyLabelEn}
              extra={
                snapshot.accessKeyConfigured
                  ? (isZh ? `已加密保存（${snapshot.accessKeyMasked}），留空则保持不变。` : `Encrypted and stored (${snapshot.accessKeyMasked}). Leave blank to keep unchanged.`)
                  : (isZh ? "将通过平台密钥库加密保存，不以明文返回。" : "Stored encrypted in the platform secret store.")
              }
            >
              <Input.Password
                value={accessKeyInput}
                autoComplete="new-password"
                maxLength={256}
                placeholder={snapshot.accessKeyConfigured ? (isZh ? "留空保持现有凭据" : "Leave blank to keep existing") : (isZh ? "请输入 AccessKey" : "Enter AccessKey")}
                onChange={event => setAccessKeyInput(event.target.value)}
              />
            </Form.Item>

            <Form.Item
              label={isZh ? meta.secretKeyLabelZh : meta.secretKeyLabelEn}
              extra={
                snapshot.secretKeyConfigured
                  ? (isZh ? "已加密保存，留空则保持不变。" : "Encrypted and stored. Leave blank to keep unchanged.")
                  : (isZh ? "将通过平台密钥库加密保存，不以明文返回。" : "Stored encrypted in the platform secret store.")
              }
            >
              <Input.Password
                value={secretKeyInput}
                autoComplete="new-password"
                maxLength={256}
                placeholder={snapshot.secretKeyConfigured ? (isZh ? "留空保持现有密钥" : "Leave blank to keep existing") : (isZh ? "请输入 SecretKey" : "Enter SecretKey")}
                onChange={event => setSecretKeyInput(event.target.value)}
              />
            </Form.Item>

            <Space className="form-actions" size={8} wrap>
              {mayWrite && (
                <Button type="primary" htmlType="submit" loading={saving}>
                  {isZh ? "保存配置" : "Save Settings"}
                </Button>
              )}
              {mayTest && (
                <Button loading={testing} disabled={saving} onClick={() => void handleTest()}>
                  {isZh ? "测试连通性" : "Test Connection"}
                </Button>
              )}
              <Button disabled={saving || testing} onClick={() => void settingsQuery.refetch()}>
                {t("reloadSettings")}
              </Button>
            </Space>
          </Form>
        </>
      )}
    </Card>
  );
}
