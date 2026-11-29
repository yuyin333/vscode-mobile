<template >
    <div ref="rootEl" @touchstart="updateInputBox" @click="resetFocus" v-show="show" class="main">
        <div style="height: 100%;width: 140px;">
            <Space.Compact class="warp" size="middle" wrap>
                <Button class="button" type="text" @click="test('0')" :icon="h(IonIcon, { icon: logoNodejs })"></Button>
                <Button class="button" type="text" @click="selection" :icon="h(IonIcon, { icon: crop })"></Button>
                <Button class="button" type="text" @click="moveCursorByOffset(-1, 0)"
                    :icon="h(IonIcon, { icon: chevronUp })"></Button>
                <Button class="button" type="text" @click="copySelection" :icon="h(IonIcon, { icon: copy })"></Button>
                <Button class="button" type="text" @click="inputText('\t')"
                    :icon="h(IonIcon, { icon: swapHorizontal })"></Button>
                <Button class="button" type="text" @click="moveCursorByOffset(0, -1)"
                    :icon="h(IonIcon, { icon: chevronBack })"></Button>
                <Button class="button" type="text" @click="moveCursorByOffset(1, 0)"
                    :icon="h(IonIcon, { icon: chevronDown })"></Button>
                <Button class="button" type="text" @click="moveCursorByOffset(0, 1)"
                    :icon="h(IonIcon, { icon: chevronForward })"></Button>
            </Space.Compact>
        </div>
        <div style="height: 100%;overflow: auto;flex: 1;">
            <Space.Compact class="warp" size="middle" wrap>
                <!-- 高频操作放在最前面：不用横向滚动就能点到（真机最窄屏也够） -->
                <Button class="button wide" type="text" @click="selectAll">全选</Button>
                <Button class="button wide" type="text" @click="copySelection">复制</Button>
                <Button class="button wide" type="text" @click="pasteFromClipboard">粘贴</Button>
                <Button class="button" type="text" @click="selectLine">行</Button>
                <Button class="button" type="text" @click="selectWord">词</Button>
                <Button @click="inputText(symbol.insertText)" class="button" v-for="(symbol, i) in symbols" :key="i"
                    type="text">{{ symbol.hint }}</Button>
            </Space.Compact>
        </div>
    </div>
</template>
<script setup lang="ts">
import { ref, computed, h, onMounted, onUnmounted, watch, nextTick } from "vue"
import { Button, Space, } from 'ant-design-vue'
import { crop, chevronBack, chevronForward, chevronDown, newspaper, chevronUp, copy, logoNodejs, swapHorizontal } from 'ionicons/icons';
import { IonIcon } from '@ionic/vue';
import * as vscode from 'vscode'
import { enableBottomShortcuts, symbols } from '../core/appConfigs'
import { moveCursorByOffset, selection, copySelection, insertText2, execCommand, selectAllText as selectAll, pasteFromClipboard } from '../core/shortcutFunctions'
import { isEditorActive } from '../core/app'

const currentInputBox = ref<HTMLElement>()
const rootEl = ref<HTMLElement>()

// isEditorActive() 读的是 document.activeElement，本身不是响应式的；
// 直接放进 computed 只在挂载时算一次，之后永远为 false（符号条不显示）。
// 这里同时用 vscode 的 activeTextEditor 事件作为权威信号。
const editorActive = ref(isEditorActive())
const hasActiveEditor = ref(!!vscode.window.activeTextEditor)
function refreshEditorActive() {
    editorActive.value = isEditorActive()
}
vscode.window.onDidChangeActiveTextEditor((e) => {
    hasActiveEditor.value = !!e
    refreshEditorActive()
})
onMounted(() => {
    document.addEventListener('focusin', refreshEditorActive, true)
    document.addEventListener('focusout', () => setTimeout(refreshEditorActive, 0), true)
    refreshEditorActive()
})
onUnmounted(() => {
    document.removeEventListener('focusin', refreshEditorActive, true)
    // 离开页面时清掉，避免下次进编辑器时工作区莫名其妙少了 80px
    document.documentElement.style.setProperty('--autox-symbols-height', '0px')
})

const show = computed<boolean>(() => {
    if (import.meta.env.DEV) {
        return enableBottomShortcuts.value
    }
    // 原先只在软键盘弹出时显示：外接/蓝牙键盘或键盘未弹出时符号与光标按钮完全用不了。
    // 改为「有活动编辑器」即显示，仍受 enableBottomShortcuts 开关控制。
    return enableBottomShortcuts.value && hasActiveEditor.value
})

// 符号栏是 absolute 覆盖层，不占布局高度 —— 编辑器最后 80px 会被它盖住且点不到。
// 把实际高度写进 --autox-symbols-height，由 HomePage 的 #container 减掉。
watch(show, async (v) => {
    await nextTick()
    const h = v && rootEl.value ? rootEl.value.offsetHeight : 0
    document.documentElement.style.setProperty('--autox-symbols-height', `${h}px`)
}, { immediate: true })

function updateInputBox() {
    currentInputBox.value = document.activeElement as HTMLElement
}
function resetFocus() {
    currentInputBox.value?.focus?.();
}
function inputText(str: string) {
    return insertText2(str)
    /*
    const inputEvent = new Event('input', {
        bubbles: true,
        cancelable: true,
    });
    (currentInputBox.value as HTMLIonTextareaElement).value += str
    currentInputBox.value?.dispatchEvent(inputEvent)
    */
}
function test(t: string) {
    console.log(t);
}
// 触摸选区在 Monaco 上很难精确点到，提供整行/整词两种兜底选择；
// 全文选择直接用 shortcutFunctions.selectAllText（已作为 selectAll 导入）
function selectLine() {
    return execCommand('expandLineSelection')
}
function selectWord() {
    return execCommand('editor.action.smartSelect.expand')
}
</script>
<style scoped>
.main {
    position: absolute;
    background-color: #ffffff;
    display: flex;
    bottom: 0;
    width: 100%;
    height: 80px;
}

.warp {
    flex-wrap: wrap;
}

.button {
    width: 35px;
    height: 40px;
    /* font-size: small; */
}

/* 全选/复制/粘贴是中文两字，35px 放不下会换行 */
.button.wide {
    width: auto;
    min-width: 46px;
    padding: 0 6px;
}
</style>../core/use_status/native_status../core/native/native_status