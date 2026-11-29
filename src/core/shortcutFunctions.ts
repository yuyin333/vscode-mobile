import * as vscode from 'vscode'
import { IonButton, toastController } from '@ionic/vue';
import { checkDocument } from './app'
import { rootPath } from './appConfigs'
import { loadPlugin } from './native/autox'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'

import { Modal } from 'ant-design-vue';

export async function execCommand(command: string) {
    await vscode.commands.executeCommand(command);
}
export async function save() {
    await vscode.window.activeTextEditor?.document.save()
    // const toast = await toastController.create({
    //     message: '保存成功！',
    //     duration: 1500,
    // });
    // await toast.present();
}
export async function undo() {
    await vscode.commands.executeCommand('undo');
}
export async function redo() {
    await vscode.commands.executeCommand('redo');
}
export async function gotoline() {
    await vscode.commands.executeCommand('workbench.action.gotoLine');
}
export async function find() {
    await vscode.commands.executeCommand('editor.action.nextMatchFindAction');
}
export async function gotoline2() {
    await vscode.commands.executeCommand('workbench.action.gotoLine');
}
export async function commentLine() {
    await vscode.commands.executeCommand('workbench.action.showCommands');
}
export async function formatDocument() {
    await vscode.commands.executeCommand('editor.action.formatDocument');
}
export async function openSearch() {
    await vscode.commands.executeCommand('workbench.view.search');
}
export async function openExplorer() {
    await vscode.commands.executeCommand('workbench.view.explorer');
}

export async function insertText(text: string) {
    const editor = vscode.window.activeTextEditor;
    await editor?.insertSnippet(new vscode.SnippetString(text));
    // vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', vscode.window.activeTextEditor.uri);
}
export async function insertText2(text: string) {
    const active = vscode.window.activeTextEditor
    if (!active) return
    for (const editor of monaco.editor.getEditors()) {
        if (editor.getValue() === active.document.getText()) {
            editor.trigger("keyboard", "type", { text })
            return
        }
    }
}

export async function moveCursorByOffset(lineOffset: number = 0, characterOffset: number = 0) {
    const editor = vscode.window.activeTextEditor;
    if (editor) {
        // 获取当前光标位置
        const currentPosition = editor.selection.active;
        // 计算新的位置
        const newPosition = currentPosition.translate(lineOffset, characterOffset);
        // 移动光标到新的位置
        editor.selection = new vscode.Selection(newPosition, newPosition);
    }
}

export async function selection() {
    await vscode.commands.executeCommand('editor.action.smartSelect.expand');
}
export async function copySelection() {
    await vscode.commands.executeCommand('editor.action.clipboardCopyAction');
    const toast = await toastController.create({
        message: '复制成功！',
        duration: 1500,
    });
    await toast.present();
}

/** 全选当前文档（符号栏「全选」按钮） */
export async function selectAllText() {
    await vscode.commands.executeCommand('editor.action.selectAll')
}

interface ClipboardPlugin {
    getClipboard(data?: string): Promise<string | undefined>
}

/**
 * 粘贴。
 *
 * 不用 navigator.clipboard.readText()：Android WebView 里它要求用户激活 +
 * 可能直接抛 NotAllowedError；也不可靠。改为走原生 ClipboardManager
 * （AppController.getClipboard），拿不到再退浏览器 API。
 */
export async function pasteFromClipboard() {
    let text: string | undefined
    try {
        const plugin = await loadPlugin<ClipboardPlugin>('AppController')
        if (typeof plugin.getClipboard === 'function') {
            text = await plugin.getClipboard()
        }
    } catch (e) {
        console.warn('getClipboard 不可用:', e)
    }
    if (!text) {
        try {
            text = await navigator.clipboard?.readText()
        } catch (e) {
            console.warn('navigator.clipboard 不可用:', e)
        }
    }
    if (!text) {
        const toast = await toastController.create({ message: '剪贴板为空', duration: 1500 })
        await toast.present()
        return
    }
    await insertText2(text)
}
export async function openSettings() {
    await vscode.commands.executeCommand('workbench.action.openSettings');
}
export async function openNewFolder(uri: string | vscode.Uri) {
    await checkDocument("存在未保存文件，是否继续")
    await vscode.commands.executeCommand('workbench.action.closeAllEditors')
    vscode.workspace.updateWorkspaceFolders(0, vscode.workspace.workspaceFolders?.length, {
        uri: vscode.Uri.parse(uri.toString()),
    })
    rootPath.value = uri.toString();
}
export async function openNewFile(uri: string | vscode.Uri) {
    vscode.window.showTextDocument(vscode.Uri.parse(uri.toString()))
}