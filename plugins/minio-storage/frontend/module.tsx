import type { FrontendModule } from "@/platform/modules/types";
import { ObjectStorageWorkbench, type ObjectStorageProviderMeta } from "../../sdk/frontend/object-storage-workbench";
import { minioStorageManifest } from "./manifest";

const meta: ObjectStorageProviderMeta = {
  pluginId: "minio-storage",
  titleZh: "MinIO 私有对象存储",
  titleEn: "MinIO Object Storage",
  subtitleZh: "接入自建或集群化 MinIO 对象存储服务，默认启用路径风格（Path-Style）访问与加密凭据托管。",
  subtitleEn: "Connects to self-hosted or clustered MinIO object storage with path-style addressing enabled by default.",
  endpointPlaceholder: "https://minio.example.com:9000",
  endpointExtraZh: "填写 MinIO API 端点地址（默认 9000 端口，非 Console 管理端口），例如 https://minio.example.com:9000。",
  endpointExtraEn: "Enter the MinIO S3 API endpoint (typically port 9000, not the web console port).",
  regionPlaceholder: "us-east-1",
  bucketPlaceholder: "acetal-files",
  accessKeyLabelZh: "Access Key（Root / Service Account）",
  accessKeyLabelEn: "Access Key",
  secretKeyLabelZh: "Secret Key",
  secretKeyLabelEn: "Secret Key",
  defaultPathStyle: true,
};

export const minioStorageFrontendModule = {
  ...minioStorageManifest,
  pages: {
    "minio-storage-settings": ({ hasOperation, readOnlyPreview }) => (
      <ObjectStorageWorkbench
        meta={meta}
        canUpdate={hasOperation("update")}
        canTest={hasOperation("test")}
        readOnlyPreview={readOnlyPreview}
      />
    ),
  },
} satisfies FrontendModule;
