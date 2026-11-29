import { FileSystemProvider, Uri, commands, workspace } from "vscode";
import PluginManager from "./PluginManager";
import getAutoxBridge, { } from "./bridge.d";
import AutoxFileSystemProvider, { IAutoxFileSystem } from "./filesystem";
import { IBaseApp } from "../native_interface";
import { ref } from "vue";
import AppController from "./AppController";
import { applyImeHeight } from "../../features/imeInsets";
import { applyAppTheme } from "../../features/appAppearance";

getAutoxBridge().then(async (autox) => {
    autox.registerHandler('app.openFile', (data) => {
        commands.executeCommand('vscode.open', Uri.parse(`autox://${data}`));
    })
    // 原生没有指定要打开的文件（用户点「编辑」新建）：起一个 Untitled。
    // 否则 VS Code 停在欢迎页 —— 没有编辑区可聚焦，点哪里都不会弹软键盘。
    autox.registerHandler('app.newFile', () => {
        void commands.executeCommand('workbench.action.files.newUntitledFile');
    })
    // 返回前先问「有没有未保存内容」，原生据此弹三态对话框（保存/不保存/取消）
    autox.registerHandler('app.checkDirty', (_data, callback) => {
        try {
            const dirty = workspace.textDocuments.filter(d => d.isDirty)
            const payload = JSON.stringify({
                count: dirty.length,
                names: dirty.map(d => d.fileName.split('/').pop() || d.fileName),
                untitled: dirty.some(d => d.uri.scheme === 'untitled'),
            })
            callback && callback(payload)
        } catch (e) {
            console.warn('checkDirty failed:', e)
            callback && callback(JSON.stringify({ count: 0, names: [], untitled: false }))
        }
    })
    // 原生「保存并退出」：保存所有脏文档，回调里报结果
    autox.registerHandler('app.saveAll', async (_data, callback) => {
        const failed: string[] = []
        for (const doc of workspace.textDocuments.filter(d => d.isDirty)) {
            try {
                // untitled 没有磁盘路径，save() 会弹另存对话框；这里先跳过并报告
                if (doc.uri.scheme !== 'autox') { failed.push(doc.fileName); continue }
                const ok = await doc.save()
                if (!ok) failed.push(doc.fileName)
            } catch (e) {
                failed.push(doc.fileName)
            }
        }
        callback && callback(failed.length ? 'fail:' + failed.join(',') : 'ok')
    })
    // 键盘遮挡高度（设备 px）：让工作区让位并把光标滚回可视区
    autox.registerHandler('app.onImeHeight', (data) => {
        applyImeHeight(Number(data) || 0)
    })
    // 主题随 App 夜间模式变化（运行时可切）
    autox.registerHandler('app.onTheme', (data) => {
        void applyAppTheme(String(data))
    })
    setTimeout(() => {
        autox.callHandler('app.init')
    }, 500)
    // console.log('Autox桥存在');
    // autox.callHandler('test', 'wwww', (data) => {
    //     console.log('auto回调：', data);
    // });
    // const fileSystem = new AutoxFileSystemProvider(await loadPlugin<IAutoxFileSystem>('FileSystem'))
    // const t = await fileSystem.readDirectory(Uri.file('/'))
    // console.log('readdir:');
    // console.log('size:', t.length);
    // console.log('0ss:', t[0][0]);

}).catch((err) => {
    // console.log('Autox桥不存在:', err);
})


export async function isSupported(): Promise<boolean> {
    try {
        await getAutoxBridge()
        return true
    } catch (e) {
        return false
    }
}
let pluginManager: PluginManager | null = null;
export async function loadPlugin<T>(pluginId: string): Promise<T> {
    if (pluginManager) {
        return await pluginManager.loadPlugin<T>(pluginId)
    } else {
        const bridge = await getAutoxBridge();
        pluginManager = new PluginManager(bridge)
        return await pluginManager.loadPlugin<T>(pluginId)
    }
}
export async function getAutoxApp() {
    const bridge = await getAutoxBridge()
    const fileSystenPlugin = await loadPlugin<IAutoxFileSystem>("FileSystem")
    const appController: AppController = await loadPlugin<AppController>('AppController')

    const autoxApp: IBaseApp = {
        exitApp: async function () {
            await appController.back();
        },
        keyboardStatus: ref<boolean>(false),
        getFileSystem: async function (): Promise<{ scheme: string; fileSystem: FileSystemProvider; }> {
            return {
                scheme: 'autox',
                fileSystem: new AutoxFileSystemProvider(fileSystenPlugin)
            }
        },
        onBackButton: function (priority: number, handler: (processNextHandler: () => void) => void): void {
            bridge.registerHandler("app.onBackButton", () => {
                console.log("onBackButton");
                handler(() => { })
            })
        },
        runCode: async function (doc) {
            await appController.runScript(doc.uri.path)
        }
    }
    bridge.registerHandler("app.onKeyboardDidShow", () => {
        console.log("app.onKeyboardDidShow");
        autoxApp.keyboardStatus.value = true
    })
    bridge.registerHandler("app.onKeyboardDidHide", () => {
        console.log("app.onKeyboardDidHide");
        autoxApp.keyboardStatus.value = false
    })

    return autoxApp
}