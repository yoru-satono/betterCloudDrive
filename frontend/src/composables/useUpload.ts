import { errorMessage } from '@/platform/messages'
import { i18n as __i18n } from '@/i18n'
const __t = __i18n.global.t
import { ref } from 'vue'
import { useUploadStore, type UploadIdentity } from '@/stores/upload'
import { useFilesStore } from '@/stores/files'
import { chooseFolderUploadPlan, isFolderPickerCancel, type FolderUploadPlan } from '@/api/desktopFolderUpload'
import {
  isDesktopFolderUploadRuntime,
  registerDesktopUploadListeners,
  uploadDesktopFiles,
  uploadDesktopFolder,
} from '@/api/desktopUpload'
import * as filesApi from '@/api/files'
import { findResumableDirectory, saveResumableDirectory } from '@/api/resumableUpload'
import { toast } from 'vue-sonner'

const FILE_NAME_CONFLICT_CODE = 409001
let desktopUploadListenersReady = false

export function useUpload() {
  const uploadStore = useUploadStore()
  const filesStore = useFilesStore()
  const isDragging = ref(false)

  registerDesktopUploadBridge(uploadStore, filesStore)

  function onDragEnter(e: DragEvent) {
    if (e.dataTransfer?.types.includes('Files')) isDragging.value = true
  }

  function onDragLeave(e: DragEvent) {
    if (!(e.currentTarget as Element).contains(e.relatedTarget as Element)) {
      isDragging.value = false
    }
  }

  function onDragOver(e: DragEvent) {
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    isDragging.value = false
    const files = Array.from(e.dataTransfer?.files ?? [])
    if (files.length) uploadFiles(files)
  }

  function triggerFilePicker() {
    if (isDesktopFolderUploadRuntime()) {
      uploadDesktopFiles(filesStore.currentParentId).then((result) => {
        if (result.selected && result.rootName) {
          toast.success(__t('team.useupload.hasBeenAddedToTheTransmissionQueue', { p0: result.rootName }))
        }
      }).catch((error) => {
        const message = errorMessage(error, 'team.useupload.fileUploadFailed')
        if (message) toast.error(message)
      })
      return
    }
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.onchange = () => {
      if (input.files?.length) uploadFiles(Array.from(input.files))
    }
    input.click()
  }

  async function triggerFolderPicker() {
    let expected: UploadIdentity | undefined
    try {
      if (isDesktopFolderUploadRuntime()) {
        const result = await uploadDesktopFolder(filesStore.currentParentId)
        if (result.selected && result.rootName) {
          toast.success(__t('team.useupload.hasBeenAddedToTheTransmissionQueue', { p0: result.rootName }))
        }
        return
      }

      expected = uploadStore.captureIdentity()
      const baseParentId = filesStore.currentParentId
      const plan = await chooseFolderUploadPlan(baseParentId)
      uploadStore.assertUploadIdentity(expected)
      if (!plan) return
      const entries = await prepareFolderUploadEntries(plan, baseParentId, expected, () => uploadStore.assertUploadIdentity(expected!))
      uploadStore.assertUploadIdentity(expected)
      uploadStore.addUploadFiles(entries)
      toast.success(__t('transferUi.useupload.hasBeenAddedToTheUploadQueue', { p0: plan.rootName }))
      if (plan.directoryCount > 0 && entries.length === 0) {
        await filesStore.refresh()
      }
    } catch (error) {
      if (expected) {
        try { uploadStore.assertUploadIdentity(expected) } catch { return }
      }
      if (isFolderPickerCancel(error)) return
      const message = errorMessage(error, 'commonUi.desktopupload.failedToUploadFolder')
      if (message) toast.error(message)
    }
  }

  function uploadFiles(files: File[]) {
    uploadStore.addFiles(files, filesStore.currentParentId)
  }

  return {
    isDragging,
    onDragEnter,
    onDragLeave,
    onDragOver,
    onDrop,
    triggerFilePicker,
    triggerFolderPicker,
    uploadFiles,
  }
}

function registerDesktopUploadBridge(uploadStore: ReturnType<typeof useUploadStore>, filesStore: ReturnType<typeof useFilesStore>) {
  if (desktopUploadListenersReady || !isDesktopFolderUploadRuntime()) return
  desktopUploadListenersReady = true
  registerDesktopUploadListeners({
    onItemUpdated: (item) => {
      void item
    },
    onBatchCompleted: () => {
      filesStore.refresh()
      toast.success(__t('transferUi.useupload.folderUploadCompleted'))
    },
    onError: (message) => {
      if (message) toast.error(message)
    },
  }).catch((error) => {
    desktopUploadListenersReady = false
    const message = errorMessage(error, 'transferUi.useupload.initialClientUploadFailed')
    if (message) toast.error(message)
  })
}

async function prepareFolderUploadEntries(plan: FolderUploadPlan, baseParentId: number | null, expected: UploadIdentity, check: () => void) {
  const directoryIds = new Map<string, number | null>()
  directoryIds.set(directoryPathKey([], baseParentId), baseParentId)
  const paths = collectDirectoryPaths(plan)
  for (const path of paths) {
    check()
    const key = directoryPathKey(path, baseParentId)
    const stored = findResumableDirectory(expected.scope, key)
    if (stored) {
      directoryIds.set(key, stored.remoteId)
      continue
    }

    const parentPath = path.slice(0, -1)
    const parentKey = directoryPathKey(parentPath, baseParentId)
    const parentId = directoryIds.get(parentKey) ?? baseParentId
    const remote = await createUniqueRemoteFolder(parentId, path[path.length - 1], check)
    check()
    directoryIds.set(key, remote.id)
    saveResumableDirectory(expected.scope, {
      pathKey: key,
      parentPathKey: parentKey || null,
      baseParentId,
      remoteId: remote.id,
      remoteName: remote.fileName,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
  }

  return plan.files.map(file => ({
    file: file.file,
    parentId: directoryIds.get(directoryPathKey(file.directoryPath, baseParentId)) ?? baseParentId,
    fileName: file.fileName,
    displayName: file.displayName,
  }))
}

function collectDirectoryPaths(plan: FolderUploadPlan) {
  const keys = new Map<string, string[]>()
  for (const file of plan.files) {
    for (let depth = 1; depth <= file.directoryPath.length; depth += 1) {
      const path = file.directoryPath.slice(0, depth)
      keys.set(path.join('/'), path)
    }
  }
  for (const directory of plan.emptyDirectories) {
    for (let depth = 1; depth <= directory.length; depth += 1) {
      const path = directory.slice(0, depth)
      keys.set(path.join('/'), path)
    }
  }
  return [...keys.values()]
}

async function createUniqueRemoteFolder(parentId: number | null, folderName: string, check: () => void) {
  let index = 0
  while (true) {
    check()
    const candidate = index === 0 ? folderName : `${folderName} (${index})`
    try {
      const { data } = await filesApi.createFolder(parentId, candidate)
      return data.data
    } catch (error) {
      check()
      const code = (error as { response?: { data?: { code?: number } } }).response?.data?.code
      if (code !== FILE_NAME_CONFLICT_CODE) throw error
      index += 1
    }
  }
}

function directoryPathKey(path: string[], baseParentId: number | null) {
  return `${baseParentId ?? 'root'}:${path.join('/')}`
}
