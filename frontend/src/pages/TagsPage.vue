<script setup lang="ts">
import { message as uiMessage } from '@/platform/messages'

import { i18n as __i18n } from '@/i18n'
const __t = __i18n.global.t

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import OEmptyState from '@/components/base/OEmptyState.vue'
import OSpinner from '@/components/base/OSpinner.vue'
import OButton from '@/components/base/OButton.vue'
import OModal from '@/components/base/OModal.vue'
import OInput from '@/components/base/OInput.vue'
import FileIcon from '@/components/file/FileIcon.vue'
import { useConfirm } from '@/composables/useConfirm'
import { useFormatters } from '@/composables/useFormatters'
import * as tagsApi from '@/api/tags'
import { useSearchContextStore } from '@/stores/searchContext'
import { toast } from 'vue-sonner'
import type { TagEntity } from '@/types/tag'
import type { FileEntity } from '@/types/file'

const { confirm } = useConfirm()
const { formatSize } = useFormatters()
const searchContext = useSearchContextStore()
const route = useRoute()
const tags = ref<TagEntity[]>([])
const loading = ref(false)
const activeTag = ref<TagEntity | null>(null)
const tagFiles = ref<FileEntity[]>([])
const showCreate = ref(false)
const newTagName = ref('')
const newTagColor = ref('#00d4aa')
const showEdit = ref(false)
const editTarget = ref<TagEntity | null>(null)
const editTagName = ref('')
const editTagColor = ref('#00d4aa')

const PRESET_COLORS = ['#00d4aa', '#60a5fa', '#a78bfa', '#f87171', '#fb923c', '#4ade80', '#f472b6']

async function load() {
  loading.value = true
  try {
    const { data } = await tagsApi.listTags()
    tags.value = data.data
    await selectTagFromQuery()
  } finally { loading.value = false }
}

async function selectTagFromQuery() {
  const tagId = Number(route.query.tagId)
  if (!Number.isInteger(tagId) || tagId <= 0 || activeTag.value?.id === tagId) return
  const tag = tags.value.find(item => item.id === tagId)
  if (tag) await selectTag(tag)
}

async function createTag() {
  if (!newTagName.value.trim()) return
  await tagsApi.createTag(newTagName.value.trim(), newTagColor.value)
  toast.success(__t('tag.tags.labelCreated'))
  newTagName.value = ''
  showCreate.value = false
  load()
}

function openEditTag(tag: TagEntity) {
  editTarget.value = tag
  editTagName.value = tag.tagName
  editTagColor.value = tag.color || '#00d4aa'
  showEdit.value = true
}

async function updateTag() {
  if (!editTarget.value || !editTagName.value.trim()) return
  const { data } = await tagsApi.updateTag(editTarget.value.id, editTagName.value.trim(), editTagColor.value)
  toast.success(__t('commonUi.filebrowser.labelUpdated'))
  showEdit.value = false
  if (activeTag.value?.id === editTarget.value.id) {
    activeTag.value = data.data
    searchContext.setActiveTag(data.data)
  }
  await load()
}

async function deleteTag(tag: TagEntity) {
  const ok = await confirm(uiMessage('tag.tags.deleteTag'), uiMessage('tag.tags.deletingTheTagWillNotDeleteTheFile', { p0: tag.tagName }))
  if (!ok) return
  await tagsApi.deleteTag(tag.id)
  toast.success(__t('tag.tags.tagDeleted'))
  if (activeTag.value?.id === tag.id) {
    activeTag.value = null
    searchContext.setActiveTag(null)
  }
  load()
}

async function selectTag(tag: TagEntity) {
  activeTag.value = tag
  searchContext.setActiveTag(tag)
  const { data } = await tagsApi.listFilesByTag(tag.id, 1, 50)
  tagFiles.value = data.data.records
}

async function removeFromTag(file: FileEntity) {
  if (!activeTag.value) return
  await tagsApi.removeFileTag(file.id, activeTag.value.id)
  toast.success(__t('tag.tags.thisLabelHasBeenRemoved'))
  await selectTag(activeTag.value)
  await load()
}

onMounted(load)
watch(() => route.query.tagId, () => selectTagFromQuery())
onBeforeUnmount(() => searchContext.setActiveTag(null))
</script>

<template>
  <div class="tags-page page-enter">
    <div class="tags-page__sidebar">
      <div class="tags-page__sidebar-head">
        <h3>{{ __t('commonUi.searchoverlay.label') }}</h3>
        <OButton variant="ghost" size="sm" @click="showCreate = true">{{ __t('tag.tags.new') }}</OButton>
      </div>

      <div v-if="loading" class="page-loading"><OSpinner size="sm" /></div>
      <OEmptyState v-else-if="tags.length === 0" :title="__t('tag.tags.noTagsYet')" />
      <div v-else class="tags-list">
        <div
          v-for="tag in tags"
          :key="tag.id"
          class="tag-item"
          :class="{ 'tag-item--active': activeTag?.id === tag.id }"
          @click="selectTag(tag)"
        >
          <span class="tag-dot" :style="{ background: tag.color || '#00d4aa' }" />
          <span class="tag-item__name truncate">{{ tag.tagName }}</span>
          <span class="tag-item__count">{{ tag.fileCount }}</span>
          <button class="tag-item__edit" @click.stop="openEditTag(tag)">{{ __t('commonUi.shares.edit') }}</button>
          <button class="tag-item__del" @click.stop="deleteTag(tag)">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div class="tags-page__main">
      <template v-if="activeTag">
        <h3 style="margin-bottom:16px">
          <span class="tag-dot" :style="{ background: activeTag.color || '#00d4aa' }" />
          {{ activeTag.tagName }} ({{ tagFiles.length }})
        </h3>
        <OEmptyState v-if="tagFiles.length === 0" :title="__t('tag.tags.thereAreNoFilesUnderThisTagYet')" />
        <div v-else class="tag-files">
          <div v-for="f in tagFiles" :key="f.id" class="tag-file-row">
            <FileIcon :mime-type="f.mimeType" :file-type="f.fileType" :size="15" />
            <span class="truncate" style="flex:1;font-size:13px">{{ f.fileName }}</span>
            <span class="font-mono" style="font-size:11px;color:var(--text-secondary)">{{ f.fileType === 'folder' ? __t('commonUi.desktopfolderupload.folder') : formatSize(f.fileSize) }}</span>
            <OButton variant="subtle" size="sm" @click="removeFromTag(f)">{{ __t('commonUi.tags.remove') }}</OButton>
          </div>
        </div>
      </template>
      <OEmptyState v-else :title="__t('tag.tags.selectTheTabOnTheLeftToViewTheFile')" />
    </div>

    <OModal :title="__t('tag.tags.newLabel')" :open="showCreate" @close="showCreate = false">
      <div style="display:flex;flex-direction:column;gap:14px">
        <OInput v-model="newTagName" :label="__t('team.tags.tagName')" :placeholder="__t('tag.tags.enterTagName')" @keyup.enter="createTag" />
        <div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px">{{ __t('tag.tags.color') }}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button
              v-for="c in PRESET_COLORS" :key="c"
              class="color-btn"
              :style="{ background: c, outline: newTagColor === c ? '2px solid white' : 'none' }"
              @click="newTagColor = c"
            />
          </div>
        </div>
      </div>
      <template #footer>
        <OButton variant="ghost" @click="showCreate = false">{{ __t('commonUi.oconfirmdialog.cancel') }}</OButton>
        <OButton variant="primary" @click="createTag">{{ __t('commonUi.adminuserfiles.create') }}</OButton>
      </template>
    </OModal>

    <OModal :title="__t('tag.tags.editTag')" :open="showEdit" @close="showEdit = false">
      <div style="display:flex;flex-direction:column;gap:14px">
        <OInput v-model="editTagName" :label="__t('team.tags.tagName')" :placeholder="__t('tag.tags.enterTagName')" @keyup.enter="updateTag" />
        <div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px">{{ __t('tag.tags.color') }}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button
              v-for="c in PRESET_COLORS" :key="c"
              class="color-btn"
              :style="{ background: c, outline: editTagColor === c ? '2px solid white' : 'none' }"
              @click="editTagColor = c"
            />
          </div>
        </div>
      </div>
      <template #footer>
        <OButton variant="ghost" @click="showEdit = false">{{ __t('commonUi.oconfirmdialog.cancel') }}</OButton>
        <OButton variant="primary" @click="updateTag">{{ __t('commonUi.desktopsettings.save') }}</OButton>
      </template>
    </OModal>
  </div>
</template>

<style scoped>
.tags-page { display: flex; gap: 20px; height: 100%; }
.tags-page__sidebar { width: 220px; flex-shrink: 0; }
.tags-page__sidebar-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.tags-page__main { flex: 1; min-width: 0; }

.tags-list { display: flex; flex-direction: column; gap: 2px; }
.tag-item {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 10px; border-radius: 7px; cursor: pointer;
  transition: background var(--fast);
}
.tag-item:hover { background: var(--bg-elevated); }
.tag-item--active { background: var(--accent-dim); }
.tag-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.tag-item__name { flex: 1; font-size: 13px; }
.tag-item__count { font-size: 11px; color: var(--text-muted); font-family: var(--font-mono); }
.tag-item__edit,
.tag-item__del {
  background: none; border: none; cursor: pointer; color: var(--text-muted);
  opacity: 0; display: flex; align-items: center; transition: opacity var(--fast);
  font-family: var(--font-sans); font-size: 11px;
}
.tag-item:hover .tag-item__edit,
.tag-item:hover .tag-item__del { opacity: 1; }
.tag-item__edit:hover { color: var(--accent); }
.tag-item__del:hover { color: var(--danger); }

.tag-files { display: flex; flex-direction: column; gap: 4px; }
.tag-file-row {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 12px; border-radius: 7px; border: 1px solid var(--border);
  background: var(--bg-elevated);
}

.page-loading { display: flex; justify-content: center; padding: 20px; }
.color-btn {
  width: 24px; height: 24px; border-radius: 50%; border: none; cursor: pointer;
  transition: transform var(--fast);
}
.color-btn:hover { transform: scale(1.15); }
</style>
