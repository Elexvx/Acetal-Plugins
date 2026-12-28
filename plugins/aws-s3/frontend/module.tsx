import type { FrontendModule } from "@/platform/modules/types";
import { ObjectStorageWorkbench, type ObjectStorageProviderMeta } from "../../sdk/frontend/object-storage-workbench";
import { awsS3Manifest } from "./manifest";

const meta: ObjectStorageProviderMeta = {
  pluginId: "aws-s3",
  titleZh: "AWS S3 对象存储",
  titleEn: "Amazon S3 Object Storage",
  subtitleZh: "使用原生 AWS Signature V4 协议接入 Amazon S3（亦兼容 Cloudflare R2 等标准 S3 端点），凭据加密保存。",
  subtitleEn: "Connects to Amazon S3 (and standard S3 endpoints like Cloudflare R2) with native AWS Signature V4.",
  endpointPlaceholder: "https://s3.us-east-1.amazonaws.com",
  endpointExtraZh: "填写 AWS S3 地域端点（不含 Bucket 名称），例如 https://s3.us-east-1.amazonaws.com 或 https://s3.ap-northeast-1.amazonaws.com。",
  endpointExtraEn: "Enter the AWS S3 regional endpoint without bucket name, e.g. https://s3.us-east-1.amazonaws.com.",
  regionPlaceholder: "us-east-1",
  bucketPlaceholder: "my-lumira-s3-bucket",
  accessKeyLabelZh: "AWS Access Key ID",
  accessKeyLabelEn: "AWS Access Key ID",
  secretKeyLabelZh: "AWS Secret Access Key",
  secretKeyLabelEn: "AWS Secret Access Key",
  defaultPathStyle: false,
};

export const awsS3FrontendModule = {
  ...awsS3Manifest,
  pages: {
    "aws-s3-settings": ({ hasOperation, readOnlyPreview }) => (
      <ObjectStorageWorkbench
        meta={meta}
        canUpdate={hasOperation("update")}
        canTest={hasOperation("test")}
        readOnlyPreview={readOnlyPreview}
      />
    ),
  },
} satisfies FrontendModule;
