"use client";
import { PlatformForm as Form } from "@/platform/components/platform-form";

import { Input, InputNumber, Switch, Typography } from "antd";
import { SettingsSection } from "@/platform/components/settings-section";
import { SettingsEnabledControls } from "@/platform/components/settings-enabled-controls";
import { isOriginUrl, isRpId } from "@/platform/forms/validation-rules";
import { usePreferences } from "@/platform/providers";

/** Relying-party policy stays versioned through the shared settings editor. */
export function PasskeyPage({ canWrite, onSaved }: { canWrite: boolean; onSaved?: () => void | Promise<void> }) {
  const { t } = usePreferences();
  return <SettingsSection section="passkey" className="passkey-settings" canWrite={canWrite} showSecondaryActions={false} onSaved={onSaved}>
    <section className="auth-settings-section">
      <Typography.Title level={5}>{t("passkeySettings")}</Typography.Title>
      <Typography.Paragraph type="secondary">{t("passkeySettingsHint")}</Typography.Paragraph>
      <Form.Item name={["data", "enabled"]} label={t("passkeyEnabled")} valuePropName="checked" className="auth-settings-switch-row">
        <Switch />
      </Form.Item>
      <SettingsEnabledControls>
        <div className="auth-settings-grid">
          <Form.Item name={["data", "passwordlessEnabled"]} label={t("passkeyPasswordlessEnabled")} valuePropName="checked" className="auth-settings-switch-row">
            <Switch />
          </Form.Item>
          <Form.Item name={["data", "selfBindingEnabled"]} label={t("passkeySelfBindingEnabled")} valuePropName="checked" className="auth-settings-switch-row">
            <Switch />
          </Form.Item>
        </div>
      </SettingsEnabledControls>
    </section>
    <SettingsEnabledControls>
      <section className="auth-settings-section">
        <Typography.Title level={5}>{t("passkeyRpSettings")}</Typography.Title>
        <div className="auth-settings-grid">
          <Form.Item
            name={["data", "rpId"]}
            label={t("passkeyRpId")}
            rules={[
              { required: true, whitespace: true, message: t("fieldRequired") },
              {
                validator: async (_, value: unknown) => {
                  if (typeof value === "string" && value.trim() && !isRpId(value)) {
                    throw new Error(t("invalidHostFormat"));
                  }
                },
              },
            ]}
          >
            <Input maxLength={253} autoComplete="off" />
          </Form.Item>
          <Form.Item
            name={["data", "rpName"]}
            label={t("passkeyRpName")}
            rules={[{ required: true, whitespace: true, max: 255, message: t("fieldRequired") }]}
          >
            <Input maxLength={255} autoComplete="off" />
          </Form.Item>
          <Form.Item
            name={["data", "allowedOrigins"]}
            label={t("passkeyAllowedOrigins")}
            extra={t("passkeyAllowedOriginsHint")}
            rules={[
              {
                validator: async (_, value: string[] | undefined) => {
                  const origins = (value ?? []).map(item => item.trim()).filter(Boolean);
                  if (origins.length === 0) throw new Error(t("fieldRequired"));
                  if (origins.some(origin => !isOriginUrl(origin))) throw new Error(t("invalidOriginFormat"));
                },
              },
            ]}
            getValueProps={(value: string[] | undefined) => ({ value: (value ?? []).join("\n") })}
            getValueFromEvent={(event) => event.target.value.split("\n").map((value: string) => value.trim()).filter(Boolean)}
            className="auth-settings-wide"
          >
            <Input.TextArea rows={4} maxLength={16_384} autoComplete="off" />
          </Form.Item>
          <Form.Item
            name={["data", "challengeTtlSeconds"]}
            label={t("passkeyChallengeTtl")}
            rules={[
              { required: true, message: t("fieldRequired") },
              { type: "integer", min: 30, max: 600, message: t("invalidIntegerRange", { min: 30, max: 600 }) },
            ]}
          >
            <InputNumber min={30} max={600} precision={0} addonAfter={t("seconds")} />
          </Form.Item>
        </div>
      </section>
    </SettingsEnabledControls>
  </SettingsSection>;
}
