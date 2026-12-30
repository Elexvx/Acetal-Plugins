import type { FrontendModule } from "@/platform/modules/types";
import { ObjectStorageWorkbench, type ObjectStorageProviderMeta } from "../../sdk/frontend/object-storage-workbench";
import { aliyunOssManifest } from "./manifest";

const meta: ObjectStorageProviderMeta = {
  pluginId: "aliyun-oss",
  titleZh: "阿里云 OSS 对象存储",
  titleEn: "Aliyun OSS Object Storage",
  subtitleZh: "通过阿里云 OSS（S3 兼容 Signature V4 端点）保存平台文件、头像与站点品牌资源，凭据自动加密存储。",
  subtitleEn: "Stores platform files, avatars, and branding assets in Alibaba Cloud OSS using S3-compatible Signature V4.",
  endpointPlaceholder: "https://oss-cn-hangzhou.aliyuncs.com",
  endpointExtraZh: "填写阿里云 OSS 地域端点（不含 Bucket 名称），例如 https://oss-cn-hangzhou.aliyuncs.com 或内网端点。",
  endpointExtraEn: "Enter the Aliyun OSS regional endpoint without bucket name, e.g. https://oss-cn-hangzhou.aliyuncs.com.",
  regionPlaceholder: "cn-hangzhou",
  bucketPlaceholder: "my-acetal-oss-bucket",
  accessKeyLabelZh: "AccessKey ID",
  accessKeyLabelEn: "AccessKey ID",
  secretKeyLabelZh: "AccessKey Secret",
  secretKeyLabelEn: "AccessKey Secret",
  defaultPathStyle: false,
};

export const aliyunOssFrontendModule = {
  ...aliyunOssManifest,
  pages: {
    "aliyun-oss-settings": ({ hasOperation, readOnlyPreview }) => (
      <ObjectStorageWorkbench
        meta={meta}
        canUpdate={hasOperation("update")}
        canTest={hasOperation("test")}
        readOnlyPreview={readOnlyPreview}
      />
    ),
  },
} satisfies FrontendModule;
