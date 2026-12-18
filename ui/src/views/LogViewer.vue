<script lang="ts" setup>
import { useMonaco } from '@/composables/use-monaco'
import { axiosInstance } from '@halo-dev/api-client'
import { VButton, VPageHeader, VStatusDot } from '@halo-dev/components'
import { useQuery } from '@tanstack/vue-query'
import { useLocalStorage } from '@vueuse/core'
import { saveAs } from 'file-saver'
import { computed, watch } from 'vue'
import MingcuteDownload3Line from '~icons/mingcute/download-3-line'
import MingcuteFileCodeLine from '~icons/mingcute/file-code-line'

const enableRefetch = useLocalStorage('plugin:log-viewer:enableRefetch', true)
const enableAutoScroll = useLocalStorage('plugin:log-viewer:enableAutoScroll', true)

const { data, isFetching } = useQuery({
  queryKey: ['plugin:log-viewer:data'],
  queryFn: async () => {
    const { data } = await axiosInstance.get<string>('/actuator/logfile')
    return data
  },
  refetchInterval: computed(() => (enableRefetch.value ? 2000 : undefined)),
})

const { container, editor } = useMonaco(data)

watch(
  () => data.value,
  (value) => {
    if (!editor.value) {
      return
    }
    if (editor.value.getValue() !== value) {
      editor.value.setValue(value ?? '')
      if (enableAutoScroll.value) {
        editor.value.revealLine(editor.value.getModel()?.getLineCount() ?? 0)
      }
    }
  },
  {
    immediate: true,
  },
)

function handleDownload() {
  const blob = new Blob([data.value ?? ''], { type: 'text/plain;charset=utf-8' })
  saveAs(blob, `halo-log-${Date.now()}.log`)
}

const enableRefetchLabel = computed(() =>
  ['自动刷新', `（已${enableRefetch.value ? '开启' : '关闭'}）`].join(''),
)
const enableAutoScrollLabel = computed(() =>
  ['自动滚动', `（已${enableAutoScroll.value ? '开启' : '关闭'}）`].join(''),
)
</script>
<template>
  <VPageHeader title="日志">
    <template #icon>
      <MingcuteFileCodeLine />
    </template>
    <template #actions>
      <Transition name="fade">
        <VStatusDot v-show="isFetching" color="warning" />
      </Transition>
      <VButton size="sm" variant="ghost" @click="enableRefetch = !enableRefetch">
        {{ enableRefetchLabel }}
      </VButton>
      <VButton size="sm" variant="ghost" @click="enableAutoScroll = !enableAutoScroll">
        {{ enableAutoScrollLabel }}
      </VButton>
      <VButton @click="handleDownload">
        <template #icon>
          <MingcuteDownload3Line />
        </template>
        下载
      </VButton>
    </template>
  </VPageHeader>
  <div id="container" class="log-viewer-container" ref="container"></div>
</template>

<style scoped>
@layer halo-plugins.log-viewer {
  .log-viewer-container {
    box-sizing: border-box;
    height: 100%;
    border-top: 1px solid var(--ui-color-border);
    background-color: var(--ui-color-surface);
  }
}
</style>
