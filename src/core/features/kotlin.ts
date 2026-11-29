/**
 * Kotlin 的语法高亮扩展。
 *
 * codingame 没有发布 kotlin 的 default-extension（`monaco-vscode-kotlin-default-extension`
 * 在 npm 上是 404），所以这里照 `*-default-extension` 的做法自建一个最小扩展：
 * manifest 声明 languages + grammars，grammar 文件用 `?url` 交给 vite 当静态资源发出去，
 * 再用 `registerFileUrl` 把 manifest 里的相对路径映射到实际 URL。
 *
 * 为什么不用 monaco 的 basic-languages：workbench 的着色由 TextMate 服务负责，
 * monarch tokenizer 只对 standalone editor 生效，注册到 workbench 上是无声无效的。
 */
import { registerExtension } from 'vscode/extensions'
import grammarUrl from '../../assets/kotlin/kotlin.tmLanguage.json?url'
import configurationUrl from '../../assets/kotlin/kotlin.language-configuration.json?url'

const manifest = {
    name: 'kotlin-basics',
    displayName: 'Kotlin',
    description: 'Kotlin 语法高亮',
    version: '1.0.0',
    publisher: 'autox',
    license: 'MIT',
    engines: { vscode: '*' },
    contributes: {
        languages: [
            {
                id: 'kotlin',
                aliases: ['Kotlin', 'kotlin'],
                extensions: ['.kt', '.kts'],
                configuration: './language-configuration.json',
            },
        ],
        grammars: [
            {
                language: 'kotlin',
                scopeName: 'source.kotlin',
                path: './syntaxes/kotlin.tmLanguage.json',
            },
        ],
    },
}

const absolute = (url: string) => new URL(url, import.meta.url).toString()

// 不传 extHostKind：与官方 `*-default-extension` 包（如 monaco-vscode-css-default-extension）
// 的调用方式保持一致，避免猜错扩展宿主类型导致注册到错误的宿主上。
// 代价是 TS 只知道基类返回值，这里断言出 registerFileUrl。
const extension = registerExtension(manifest) as unknown as {
    registerFileUrl: (path: string, url: string, mime?: string) => unknown
    whenReady: () => Promise<void>
}
extension.registerFileUrl('./syntaxes/kotlin.tmLanguage.json', absolute(grammarUrl), 'application/json')
extension.registerFileUrl('./language-configuration.json', absolute(configurationUrl), 'application/json')
