import type { FrontendModule } from "@/platform/modules/types";
import { ObjectStorageWorkbench, type ObjectStorageProviderMeta } from "../../sdk/frontend/object-storage-workbench";
import { tencentCosManifest } from "./manifest";

const meta: ObjectStorageProviderMeta = {
  pluginId: "tencent-cos",
  titleZh: "腾讯云 COS 对象存储",
  titleEn: "Tencent Cloud COS Storage",
  subtitleZh: "通过腾讯云 COS（原生 S3 兼容 Signature V4 端点）保存平台文件、头像与站点品牌资源，凭据自动加密存储。",
  subtitleEn: "Stores platform files, avatars, and branding assets in Tencent Cloud COS via S3-compatible Signature V4.",
  endpointPlaceholder: "https://cos.ap-guangzhou.myqcloud.com",
  endpointExtraZh: "填写腾讯云 COS 地域端点（不含 Bucket 名称），例如 https://cos.ap-guangzhou.myqcloud.com；Bucket 请填完整名称（含 APPID 后缀）。",
  endpointExtraEn: "Enter the Tencent COS regional endpoint without bucket name, e.g. https://cos.ap-guangzhou.myqcloud.com (include APPID suffix in Bucket).",
  regionPlaceholder: "ap-guangzhou",
  bucketPlaceholder: "acetal-files-1250000000",
  accessKeyLabelZh: "SecretId",
  accessKeyLabelEn: "SecretId",
  secretKeyLabelZh: "SecretKey",
  secretKeyLabelEn: "SecretKey",
  defaultPathStyle: false,
};

export const tencentCosFrontendModule = {
  ...tencentCosManifest,
  pages: {
    "tencent-cos-settings": ({ hasOperation, readOnlyPreview }) => (
      <ObjectStorageWorkbench
        meta={meta}
        canUpdate={hasOperation("update")}
        canTest={hasOperation("test")}
        readOnlyPreview={readOnlyPreview}
      />
    ),
  },
} satisfies FrontendModule;
