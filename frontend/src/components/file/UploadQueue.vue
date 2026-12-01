<script setup lang="ts">
import { useFormatters } from '@/composables/useFormatters'
const { formatNumber, formatSize } = useFormatters()
import { displayMessage } from '@/platform/messages'
import { i18n as __i18n } from '@/i18n'
const __t = __i18n.global.t

import OButton from '@/components/base/OButton.vue'
import { useUploadStore, type UploadItem } from '@/stores/upload'
import { computed } from 'vue'

const store = useUploadStore()

const activeCount = computed(() => store.queue.filter(i => i.status === 'uploading' || i.status === 'pending' || i.status === 'hashing').length)
const allDone = computed(() => store.queue.length > 0 && store.queue.every(i => i.status === 'done' || i.status === 'instant' || i.status === 'error' || i.status === 'canceled'))

const statusLabel = computed<Record<string, string>>(() => ({
  pending: __t('transferUi.transfer.waiting'),
  hashing: __t('transferUi.transfer.calculating'),
  uploading: __t('transferUi.upload.uploading'),
  done: __t('transferUi.transfer.finish'),
  instant: __t('transferUi.transfer.secondTransfer'),
  error: __t('commonUi.transfer.fail'),
  canceled: __t('commonUi.transfer.canceled'),
  resume_required: __t('transferUi.upload.toBeContinued')
}))

const formatProgress = (progress: number) => formatNumber(progress, 2, 2)

function selectResumeFile(item: UploadItem) {
  const input = document.createElement('input')
  input.type = 'file'
  input.onchange = () => {
    const file = input.files?.[0]
    if (file) store.resumeUploadWithFile(item.id, file)
  }
  input.click()
}
</script>

<template>
  <Transition name="slide-up-queue">
    <div v-if="store.isOpen && store.queue.length > 0" class="upload-queue">
      <div class="upload-queue__header">
        <span class="upload-queue__title">
          {{ activeCount > 0 ? __t('transfer.activeUploads', { count: activeCount }) : allDone ? __t('transfer.allDone') : __t('transfer.uploadQueue') }}
        </span>
        <div style="display:flex;gap:4px">
          <OButton v-if="allDone" variant="subtle" size="sm" @click="store.clearDone">{{ __t('transferUi.transfer.clear') }}</OButton>
          <OButton variant="subtle" size="sm" :icon="true" @click="store.isOpen = false">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </OButton>
        </div>
      </div>
      <div class="upload-queue__list">
        <div v-for="item in store.queue" :key="item.id" class="upload-queue__item">
          <div class="upload-queue__name truncate">{{ item.displayName || item.fileName }}</div>
          <div class="upload-queue__info">
            <span class="upload-queue__status" :class="`upload-queue__status--${item.status}`">
              {{ statusLabel[item.status] }}
              <span v-if="item.chunkProgress" class="font-mono" style="margin-left:4px">{{ item.chunkProgress }}</span>
            </span>
            <span v-if="item.status === 'uploading' || item.status === 'hashing'" class="upload-queue__pct">{{ formatProgress(item.progress) }}%</span>
          </div>
          <div v-if="item.status === 'uploading' || item.status === 'hashing'" class="upload-queue__bar">
            <div class="upload-queue__bar-fill" :style="{ width: `${item.progress}%` }" />
          </div>
          <div v-if="item.status === 'uploading' || item.status === 'resume_required' || (item.status === 'error' && item.resumable)" class="upload-queue__actions">
            <OButton v-if="item.uploadId" variant="subtle" size="sm" @click="store.refreshUploadStatus(item.id)">{{ __t('transferUi.upload.refreshStatus') }}</OButton>
            <OButton v-if="item.status === 'resume_required' || (item.status === 'error' && item.resumable)" variant="subtle" size="sm" @click="selectResumeFile(item)">{{ __t('transferUi.upload.selectFileToContinue') }}</OButton>
            <OButton v-if="item.status === 'error' && item.file" variant="subtle" size="sm" @click="store.retryUpload(item.id)">{{ __t('team.upload.tryAgain') }}</OButton>
            <OButton variant="danger" size="sm" @click="store.cancelUpload(item.id)">{{ __t('commonUi.oconfirmdialog.cancel') }}</OButton>
          </div>
          <p v-if="item.error" class="upload-queue__error">{{ displayMessage(item.error) }}</p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.upload-queue {
  position: fixed; bottom: 20px; right: 20px; z-index: 150;
  width: min(300px, calc(100vw - 24px));
  background: var(--bg-overlay);
  border: 1px solid var(--border-hover);
  border-radius: 12px;
  box-shadow: var(--shadow-panel);
  overflow: hidden;
}
.upload-queue__header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-elevated);
}
.upload-queue__title { font-size: 13px; font-weight: 500; }
.upload-queue__list { max-height: 260px; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 4px; }
.upload-queue__item { padding: 8px 10px; border-radius: 7px; background: var(--bg-elevated); }
.upload-queue__name { font-size: 12px; color: var(--text-primary); margin-bottom: 4px; }
.upload-queue__info { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.upload-queue__status { font-size: 11px; color: var(--text-secondary); }
.upload-queue__status--done,
.upload-queue__status--instant { color: var(--success); }
.upload-queue__status--canceled,
.upload-queue__status--error { color: var(--danger); }
.upload-queue__status--uploading,
.upload-queue__status--hashing { color: var(--accent); }
.upload-queue__pct { font-size: 11px; font-family: var(--font-mono); color: var(--text-secondary); }
.upload-queue__bar {
  height: 3px; background: var(--border); border-radius: 2px; overflow: hidden;
}
.upload-queue__bar-fill {
  height: 100%; background: var(--accent);
  border-radius: 2px;
  transition: width 200ms;
}
.upload-queue__error { font-size: 11px; color: var(--danger); margin-top: 3px; }
.upload-queue__actions { display: flex; gap: 6px; justify-content: flex-end; margin-top: 6px; }

.slide-up-queue-enter-active { transition: all 220ms var(--ease-out); }
.slide-up-queue-leave-active { transition: all 150ms; }
.slide-up-queue-enter-from { opacity: 0; transform: translateY(12px) scale(0.98); }
.slide-up-queue-leave-to   { opacity: 0; transform: translateY(6px); }
</style>
