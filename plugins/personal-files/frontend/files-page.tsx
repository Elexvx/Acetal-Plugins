"use client";
import { FileUsage } from "./file-usage";
import { useEffect, useRef, useState } from "react";
import { App, Button, Modal, Space, Tabs } from "antd";
import { TableActions } from "@/platform/components/table-actions";
import { AsyncButton } from "@/platform/components/async-button";
import { FileDropUpload } from "@/platform/components/media-upload";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, isRolePreviewReadOnly, mutate, upload } from "@/platform/api/client";
import { errorCode } from "@/platform/api/errors";
import { ResourceTable } from "@/platform/components/resource-table";
import type { PageResult } from "@/platform/api/pagination";
import { DeleteAction } from "@/platform/components/delete-action";
import { usePreferences } from "@/platform/providers";
import { useListRequest } from "@/platform/routing/use-list-request";
import { listRequestParams } from "@/platform/api/pagination";
import { FileTrashActions } from "@/platform/files/file-trash-actions";
import { FileDownloadAction } from "@/platform/files/file-download-action";
import { FileRenameAction } from "@/platform/files/file-rename-action";
import { FilePreviewDrawer } from "@/platform/files/file-preview-drawer";
import { FileNameCell } from "@/platform/files/file-name-cell";
import { fileCreatedAtColumn, fileDeletedAtColumn, fileIdentityColumns } from "@/platform/files/file-table-columns";
import { useFileCleanupTracker } from "./use-file-cleanup-tracker";
import { useFileBatchActions } from "@/platform/files/use-file-batch-actions";
import { useTabAnchor } from "@/platform/routing/use-tab-anchor";

type FileEntry = { id: string; originalName: string; sizeBytes: number | null; state: "UPLOADING" | "READY" | "DELETING"; version: number; createdAt: string };
type TrashedFile = Omit<FileEntry, "state"> & { state: "TRASHED"; trashedAt: string };


export function FilesPage() {
  const { t, locale } = usePreferences(), { message } = App.useApp(), client = useQueryClient();
  const previewActive = isRolePreviewReadOnly();
  const trackFileCleanup = useFileCleanupTracker();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [tab, setTab] = useTabAnchor("", ["files", "trash"], "files");
  const [previewFile, setPreviewFile] = useState<FileEntry | null>(null);
  const [request, setRequest] = useListRequest();
  const [trashRequest, setTrashRequest] = useListRequest();
  const query = useQuery({ queryKey: ["files", request], queryFn: ({ signal }) => api<PageResult<FileEntry>>(`/account/files?${listRequestParams(request)}`, { signal }) });
  const trashQuery = useQuery({ queryKey: ["files", "trash", trashRequest], queryFn: ({ signal }) => api<PageResult<TrashedFile>>(`/account/files/trash?${listRequestParams(trashRequest)}`, { signal }), enabled: tab === "trash" && !previewActive });
  const filesBatch = useFileBatchActions(query.data?.items, "files", refresh, { onAccepted: refreshUsage });
  const trashBatch = useFileBatchActions(trashQuery.data?.items, "trash", refresh, { onCleanupStarted: trackFileCleanup, onAccepted: refreshUsage });
  const batchPending = filesBatch.pending || trashBatch.pending;

  useEffect(() => { filesBatch.reset(); trashBatch.reset(); }, [tab]);
  useEffect(() => {
    if (previewActive) setPreviewFile(null);
  }, [previewActive]);


  useEffect(() => {
    for (const file of query.data?.items ?? []) {
      if (file.state === "DELETING") trackFileCleanup(file.id);
    }
  }, [query.data, trackFileCleanup]);

  async function refresh() {
    await client.invalidateQueries({ queryKey: ["files"] });
  }

  async function refreshUsage() {
    await client.invalidateQueries({ queryKey: ["files", "usage"] });
  }

  function retryFiles() {
    if (batchPending) return;
    filesBatch.reset();
    void query.refetch();
  }

  function retryTrash() {
    if (batchPending) return;
    trashBatch.reset();
    void trashQuery.refetch();
  }

  const filesIdentityColumns = fileIdentityColumns<FileEntry>({
    t,
    locale,
    renderName: file => <FileNameCell name={file.originalName} previewable={file.state === "READY"} onPreview={() => setPreviewFile(file)} />,
  });
  const trashIdentityColumns = fileIdentityColumns<TrashedFile>({
    t,
    locale,
    renderName: file => <FileNameCell name={file.originalName} />,
  });

  function appendFiles(picked: File[]) {
    setSelectedFiles(current => {
      const seen = new Set(current.map(item => `${item.name}:${item.size}:${item.lastModified}`));
      const next = [...current];
      for (const item of picked) {
        const key = `${item.name}:${item.size}:${item.lastModified}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(item);
        }
      }
      return next;
    });
  }

  async function sendBatch(filesToUpload: File[]) {
    if (busy.current || filesToUpload.length === 0) return;
    busy.current = true;
    setPending(true);
    const failedFiles: File[] = [];
    let succeededCount = 0;
    let lastErrorKey: "sensitiveContent" | "uploadRateLimited" | "fileUploadExpired" | "fileTooLarge" | "fileQuotaExceeded" | "fileUploadUncertain" | null = null;
    let shouldResetPage = false;

    try {
      for (let index = 0; index < filesToUpload.length; index++) {
        const file = filesToUpload[index];
        setUploadProgress({ current: index + 1, total: filesToUpload.length });
        if (file.size > 20 * 1024 * 1024) {
          failedFiles.push(file);
          lastErrorKey = "fileTooLarge";
          continue;
        }
        try {
          await upload<FileEntry>(`/account/files?${new URLSearchParams({ filename: file.name })}`, file);
          succeededCount += 1;
          shouldResetPage = true;
        } catch (error) {
          const key = errorCode(error) === "sensitiveContent" ? "sensitiveContent" : error instanceof ApiError && error.status === 429 ? "uploadRateLimited" : error instanceof ApiError && error.status === 408 ? "fileUploadExpired" : error instanceof ApiError && error.status === 413 ? "fileTooLarge" : error instanceof ApiError && error.message === "fileQuotaExceeded" ? "fileQuotaExceeded" : "fileUploadUncertain";
          if (key === "fileUploadUncertain") shouldResetPage = true;
          lastErrorKey = key;
          failedFiles.push(file);
          if (key === "fileQuotaExceeded" || key === "uploadRateLimited") {
            failedFiles.push(...filesToUpload.slice(index + 1));
            break;
          }
        }
      }

      if (shouldResetPage) {
        setRequest({ page: 1, pageSize: request.pageSize, search: "" });
      }
      if (failedFiles.length === 0) {
        setUploadOpen(false);
        setSelectedFiles([]);
      } else {
        setSelectedFiles(failedFiles);
        if (lastErrorKey) {
          void message.error(
            succeededCount > 0
              ? `${t(lastErrorKey)} (${succeededCount}/${filesToUpload.length})`
              : t(lastErrorKey),
          );
        }
      }
    } finally {
      busy.current = false;
      setPending(false);
      setUploadProgress(null);
      await refresh();
    }
  }

  const filesTable = <>{filesBatch.feedback}<ResourceTable<FileEntry> result={query.data} loading={query.isFetching || batchPending} error={query.error} request={request} onChange={next => { if (batchPending) return; filesBatch.reset(); setRequest(next); }} onRetry={retryFiles}
    rowSelection={previewActive ? undefined : filesBatch.rowSelection}
    actions={previewActive ? undefined : <>{filesBatch.actions}<AsyncButton type="primary" pending={pending} disabled={batchPending} onClick={() => { setSelectedFiles([]); setUploadOpen(true); }} label={t("uploadFile")} /></>}
    columns={[
      ...filesIdentityColumns,
      fileCreatedAtColumn<FileEntry>(t, locale),
      { title: t("actions"), key: "actions", search: false, render: (_, file) => <TableActions>{!previewActive && file.state === "READY" && <FileRenameAction disabled={batchPending} file={file} onChanged={refresh} />}{!previewActive && file.state === "READY" && <FileDownloadAction fileName={file.originalName} href={`/api/account/files/${file.id}/content`} label={t("downloadFile")} confirmation={t("fileDownloadConfirm", { name: file.originalName })} confirmText={t("downloadFile")} cancelText={t("cancel")} />}{!previewActive && file.state === "READY" && <DeleteAction confirmKey="files.trash" disabled={batchPending} name={file.originalName} actionLabel={t("moveToTrash")} confirmation={t("moveToTrashConfirm", { name: file.originalName })} onDelete={async () => { try { await mutate(`/account/files/${file.id}?version=${file.version}`, "DELETE"); } finally { await refresh(); } }} />}</TableActions> },
    ]} /></>;

  const trashTable = <>{trashBatch.feedback}<ResourceTable<TrashedFile> result={trashQuery.data} loading={trashQuery.isFetching || batchPending} error={trashQuery.error} request={trashRequest} onChange={next => { if (batchPending) return; trashBatch.reset(); setTrashRequest(next); }} onRetry={retryTrash}
    rowSelection={trashBatch.rowSelection}
    actions={trashBatch.actions}
    columns={[
      ...trashIdentityColumns,
      fileDeletedAtColumn<TrashedFile>(t, locale),
      { title: t("actions"), key: "actions", search: false, render: (_, file) => <TableActions><FileTrashActions disabled={batchPending} file={file} endpoint="/account/files" onChanged={refresh} onCleanupStarted={trackFileCleanup} /></TableActions> },
    ]} /></>;

  const uploadLabel = selectedFiles.length > 1 ? `${t("uploadFile")} (${selectedFiles.length})` : t("uploadFile");
  const uploadStatusText = uploadProgress && uploadProgress.total > 1
    ? `${t("uploadFile")} (${uploadProgress.current}/${uploadProgress.total})`
    : undefined;

  return <><FileUsage /><Tabs activeKey={previewActive ? "files" : tab} onChange={next => { if (previewActive || batchPending) return; filesBatch.reset(); trashBatch.reset(); setTab(next); }} items={[
    { key: "files", label: t("filesTab"), disabled: batchPending, children: filesTable },
    ...(!previewActive ? [{ key: "trash", label: t("fileTrash"), disabled: batchPending, children: trashTable }] : []),
  ]} />
    <FilePreviewDrawer file={previewFile} onClose={() => setPreviewFile(null)} />
    <Modal
      open={uploadOpen}
      title={t("uploadFile")}
      centered
      destroyOnHidden
      onCancel={() => { if (!pending) { setUploadOpen(false); setSelectedFiles([]); } }}
      footer={<Space>
        <Button disabled={pending} onClick={() => { setUploadOpen(false); setSelectedFiles([]); }}>{t("cancel")}</Button>
        <AsyncButton type="primary" pending={pending} disabled={selectedFiles.length === 0} label={uploadLabel} onClick={() => { void sendBatch(selectedFiles); }} />
      </Space>}
    >
      <FileDropUpload
        multiple
        files={selectedFiles}
        maxSizeBytes={20 * 1024 * 1024}
        disabled={pending}
        uploading={pending}
        uploadStatusText={uploadStatusText}
        enableImageCrop
        ariaLabel={t("uploadFile")}
        onSelectMultiple={appendFiles}
        onRemoveAt={index => setSelectedFiles(current => current.filter((_, itemIndex) => itemIndex !== index))}
        onClearAll={() => setSelectedFiles([])}
        onReplaceAt={(index, nextFile) => setSelectedFiles(current => current.map((item, itemIndex) => (itemIndex === index ? nextFile : item)))}
        onValidationError={(reason) => {
          if (reason === "size") void message.error(t("fileTooLarge"));
        }}
      />
    </Modal>
  </>;
}
