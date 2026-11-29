/**
 * 额外语言的「纯词法高亮」注册。
 *
 * 只引 monaco 的 basic-languages contribution：它只做两件事 —— 把
 * id/扩展名/别名交给（已被 monaco-vscode-api patch 的）`languages.register`，
 * 以及登记一个 lazy tokenizer 工厂。真正的 tokenizer 在首次遇到该语言时
 * 才动态 import，因此加这几种语言不会拖慢编辑器冷启动。
 *
 * 刻意不引任何 language-features：补全/诊断/跳转需要 Web Worker 版 LSP，
 * Java/Python 这类体积和启动成本远超现有的 tsserver(4.8MB)，手机上不划算。
 * 这里只解决「能看清代码结构」——着色、括号配对与注释符号。
 *
 * 顺序要求：必须在 `./setup`（monaco-vscode-api initialize）之后 import，
 * 否则 `languages.register` 还没被桥接到 vscode 的 languages 服务，
 * 注册会落进 monaco 的本地 map，workbench 看不到。
 */
import 'monaco-editor/esm/vs/basic-languages/css/css.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/html/html.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/xml/xml.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/kotlin/kotlin.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/sql/sql.contribution.js'
